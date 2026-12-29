import "server-only";
import { query } from "./db";
import { SKI_NAME_MAX } from "./limits";
import type { FormState } from "./skidays";

// Shared equipment logic for any skier (kid or parent). Callers must have already
// checked who is signed in and pass only that person's skier id.

export type Ski = { id: string; name: string; isDefault: boolean; days: number };

const MAX_SKIS = 20;
const NOT_FOUND = { error: "Couldn't find those skis. They may have been removed." };
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID.test(value);
}

/** The skier's current skis, oldest first, with how many days each has been used. */
export async function listSkis(skierId: string): Promise<Ski[]> {
  return query<Ski>(
    `SELECT g.id, g.name, coalesce(k.default_ski_id = g.id, false) AS "isDefault",
            (SELECT count(DISTINCT d.day)::int FROM ski_days d WHERE d.ski_id = g.id) AS days
       FROM gear g JOIN kids k ON k.id = g.kid_id
      WHERE g.kid_id = $1 AND g.kind = 'ski' AND g.archived_at IS NULL
      ORDER BY g.created_at`,
    [skierId],
  );
}

function parseName(text: string): { error: string } | { name: string } {
  const name = String(text ?? "").trim().replace(/\s+/g, " ");
  if (!name) return { error: "Give your skis a name!" };
  if (name.length > SKI_NAME_MAX) return { error: `That name is too long. Keep it under ${SKI_NAME_MAX} letters.` };
  return { name };
}

function isDuplicate(err: unknown) {
  return (err as { code?: string }).code === "23505";
}

/** Add skis. The first pair becomes the default. */
export async function addSki(skierId: string, text: string): Promise<FormState> {
  const input = parseName(text);
  if ("error" in input) return input;
  try {
    const rows = await query<{ id: string }>(
      `INSERT INTO gear (kid_id, kind, name)
       SELECT $1, 'ski', $2
        WHERE (SELECT count(*) FROM gear WHERE kid_id = $1 AND kind = 'ski' AND archived_at IS NULL) < $3
       RETURNING id`,
      [skierId, input.name, MAX_SKIS],
    );
    if (rows.length === 0) return { error: `That's a lot of skis! ${MAX_SKIS} is the most.` };
    await query("UPDATE kids SET default_ski_id = $2 WHERE id = $1 AND default_ski_id IS NULL", [skierId, rows[0].id]);
  } catch (err) {
    if (isDuplicate(err)) return { error: "You already have skis with that name." };
    throw err;
  }
  return { ok: "Skis added! 🎿" };
}

export async function renameSki(skierId: string, skiId: string, text: string): Promise<FormState> {
  const input = parseName(text);
  if ("error" in input) return input;
  if (!isUuid(skiId)) return NOT_FOUND;
  try {
    const rows = await query(
      "UPDATE gear SET name = $3 WHERE id = $2 AND kid_id = $1 AND kind = 'ski' AND archived_at IS NULL RETURNING id",
      [skierId, skiId, input.name],
    );
    return rows.length ? { ok: "Name changed! ✏️" } : NOT_FOUND;
  } catch (err) {
    if (isDuplicate(err)) return { error: "You already have skis with that name." };
    throw err;
  }
}

export async function setDefaultSki(skierId: string, skiId: string): Promise<FormState> {
  if (!isUuid(skiId)) return NOT_FOUND;
  const rows = await query(
    `UPDATE kids SET default_ski_id = g.id
       FROM gear g
      WHERE kids.id = $1 AND g.id = $2 AND g.kid_id = $1 AND g.kind = 'ski' AND g.archived_at IS NULL
      RETURNING kids.id`,
    [skierId, skiId],
  );
  return rows.length ? { ok: "Got it! Those are your usual skis. ⭐" } : NOT_FOUND;
}

/** Take skis off the list. Ski days that used them keep showing them. */
export async function removeSki(skierId: string, skiId: string): Promise<FormState> {
  if (!isUuid(skiId)) return NOT_FOUND;
  const rows = await query(
    "UPDATE gear SET archived_at = now() WHERE id = $2 AND kid_id = $1 AND archived_at IS NULL RETURNING id",
    [skierId, skiId],
  );
  if (rows.length === 0) return NOT_FOUND;
  // If those were the default, the oldest pair left takes over.
  await query(
    `UPDATE kids SET default_ski_id =
            (SELECT id FROM gear WHERE kid_id = $1 AND kind = 'ski' AND archived_at IS NULL ORDER BY created_at LIMIT 1)
      WHERE id = $1 AND default_ski_id = $2`,
    [skierId, skiId],
  );
  return { ok: "Removed. Your old ski days still remember them." };
}
