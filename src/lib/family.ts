import "server-only";
import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies, headers } from "next/headers";
import { auth, isAllowedParent } from "./auth";
import { query, queryOne } from "./db";

const scryptAsync = promisify(scrypt) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

export const KID_SESSION_COOKIE = "tms_kid";
export const FAMILY_DEVICE_COOKIE = "tms_family";
const KID_SESSION_DAYS = 60;
const MAX_PIN_ATTEMPTS = 5;
const LOCK_MINUTES = 10;

export const AVATARS = ["🦊", "🐻", "🐼", "🐧", "🦁", "🐯", "🐸", "🐙", "🦄", "🐲", "🦖", "🐨", "🐰", "🐶", "🐱", "🦉"];

export type Family = { id: string; name: string; kid_code: string; invite_code: string };
export type Kid = {
  id: string;
  family_id: string;
  nickname: string;
  avatar: string;
  locked: boolean;
};

// ---------- Codes ----------

// No 0/O/1/I/L so codes are easy for kids to read and type.
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export function makeCode(length = 6): string {
  let out = "";
  for (let i = 0; i < length; i++) out += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return out;
}

export function normalizeCode(code: string): string {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

// ---------- PINs ----------

export function isValidPin(pin: string): boolean {
  return /^\d{4}$/.test(pin);
}

export async function hashPin(pin: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scryptAsync(pin, salt, 32);
  return `${salt.toString("hex")}:${hash.toString("hex")}`;
}

async function verifyPinHash(pin: string, stored: string): Promise<boolean> {
  const [saltHex, hashHex] = stored.split(":");
  const expected = Buffer.from(hashHex, "hex");
  const actual = await scryptAsync(pin, Buffer.from(saltHex, "hex"), expected.length);
  return timingSafeEqual(actual, expected);
}

// ---------- Parents ----------

export type ParentContext = {
  user: { id: string; name: string; email: string };
  family: Family | null;
};

/** The signed-in, allowlisted parent (and their family), or null. */
export async function getParent(): Promise<ParentContext | null> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || !isAllowedParent(session.user.email)) return null;
  const family = await queryOne<Family>(
    `SELECT f.id, f.name, f.kid_code, f.invite_code
       FROM family_parents fp JOIN families f ON f.id = fp.family_id
      WHERE fp.user_id = $1`,
    [session.user.id],
  );
  return {
    user: { id: session.user.id, name: session.user.name, email: session.user.email },
    family,
  };
}

/**
 * The signed-in parent's own skier profile (for logging their ski days),
 * created on first use. Returns null if not signed in or not in a family yet.
 */
export async function getParentSkier(): Promise<{ id: string; nickname: string; avatar: string; family_id: string } | null> {
  const parent = await getParent();
  if (!parent?.family) return null;
  const existing = await queryOne<{ id: string; nickname: string; avatar: string; family_id: string }>(
    "SELECT id, nickname, avatar, family_id FROM kids WHERE parent_user_id = $1",
    [parent.user.id],
  );
  if (existing) return existing;

  // Use their first name; add a number if a kid already has that nickname.
  const base = (parent.user.name.split(" ")[0] || "Parent").slice(0, 20);
  for (let i = 0; i < 5; i++) {
    const nickname = i === 0 ? base : `${base} ${i + 1}`;
    const created = await queryOne<{ id: string; nickname: string; avatar: string; family_id: string }>(
      `INSERT INTO kids (family_id, nickname, avatar, parent_user_id)
       VALUES ($1, $2, '🏔️', $3)
       ON CONFLICT DO NOTHING
       RETURNING id, nickname, avatar, family_id`,
      [parent.family.id, nickname, parent.user.id],
    );
    if (created) return created;
    const raced = await queryOne<{ id: string; nickname: string; avatar: string; family_id: string }>(
      "SELECT id, nickname, avatar, family_id FROM kids WHERE parent_user_id = $1",
      [parent.user.id],
    );
    if (raced) return raced;
  }
  return null;
}

// ---------- Kids ----------

export async function listKids(familyId: string): Promise<Kid[]> {
  return query<Kid>(
    "SELECT id, family_id, nickname, avatar, coalesce(locked_until > now(), false) AS locked FROM kids WHERE family_id = $1 AND parent_user_id IS NULL ORDER BY created_at",
    [familyId],
  );
}

export async function findFamilyByKidCode(code: string) {
  return queryOne<{ id: string; name: string }>("SELECT id, name FROM families WHERE kid_code = $1", [
    normalizeCode(code),
  ]);
}

export type PinResult = { ok: true } | { ok: false; reason: "wrong" | "locked"; minutes?: number };

/** Check a kid's PIN with a lockout after too many wrong tries; on success start a session. */
export async function loginKid(familyId: string, kidId: string, pin: string): Promise<PinResult> {
  const kid = await queryOne<{ id: string; pin_hash: string; failed_attempts: number; locked_until: Date | null }>(
    "SELECT id, pin_hash, failed_attempts, locked_until FROM kids WHERE id = $1 AND family_id = $2 AND parent_user_id IS NULL AND pin_hash IS NOT NULL",
    [kidId, familyId],
  );
  if (!kid) return { ok: false, reason: "wrong" };

  if (kid.locked_until && kid.locked_until.getTime() > Date.now()) {
    return { ok: false, reason: "locked", minutes: Math.ceil((kid.locked_until.getTime() - Date.now()) / 60000) };
  }

  if (!isValidPin(pin) || !(await verifyPinHash(pin, kid.pin_hash))) {
    const attempts = kid.failed_attempts + 1;
    if (attempts >= MAX_PIN_ATTEMPTS) {
      await query(
        `UPDATE kids SET failed_attempts = 0, locked_until = now() + interval '${LOCK_MINUTES} minutes' WHERE id = $1`,
        [kid.id],
      );
      return { ok: false, reason: "locked", minutes: LOCK_MINUTES };
    }
    await query("UPDATE kids SET failed_attempts = $2 WHERE id = $1", [kid.id, attempts]);
    return { ok: false, reason: "wrong" };
  }

  await query("UPDATE kids SET failed_attempts = 0, locked_until = NULL WHERE id = $1", [kid.id]);

  const token = randomBytes(32).toString("base64url");
  await query(
    `INSERT INTO kid_sessions (token_hash, kid_id, expires_at)
     VALUES ($1, $2, now() + interval '${KID_SESSION_DAYS} days')`,
    [sha256(token), kid.id],
  );
  (await cookies()).set(KID_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: KID_SESSION_DAYS * 24 * 60 * 60,
  });
  return { ok: true };
}

/** The kid logged in on this device, or null. */
export async function getKid(): Promise<(Kid & { family_name: string }) | null> {
  const token = (await cookies()).get(KID_SESSION_COOKIE)?.value;
  if (!token) return null;
  return queryOne<Kid & { family_name: string }>(
    `SELECT k.id, k.family_id, k.nickname, k.avatar, coalesce(k.locked_until > now(), false) AS locked, f.name AS family_name
       FROM kid_sessions s
       JOIN kids k ON k.id = s.kid_id
       JOIN families f ON f.id = k.family_id
      WHERE s.token_hash = $1 AND s.expires_at > now()`,
    [sha256(token)],
  );
}

export async function logoutKid() {
  const jar = await cookies();
  const token = jar.get(KID_SESSION_COOKIE)?.value;
  if (token) await query("DELETE FROM kid_sessions WHERE token_hash = $1", [sha256(token)]);
  jar.delete(KID_SESSION_COOKIE);
}

function sha256(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

// ---------- Dates ----------

/** Today's date at the resorts (Eastern time), as YYYY-MM-DD. */
export function todayEastern(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());
}
