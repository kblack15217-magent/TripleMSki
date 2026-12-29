"use server";

import { redirect } from "next/navigation";
import { query, queryOne } from "@/lib/db";
import { AVATARS, getParent, hashPin, isValidPin, makeCode, normalizeCode } from "@/lib/family";

async function requireParent() {
  const parent = await getParent();
  if (!parent) redirect("/parent");
  return parent;
}

async function requireFamily() {
  const parent = await requireParent();
  if (!parent.family) redirect("/parent");
  return { ...parent, family: parent.family };
}

function fail(message: string): never {
  redirect(`/parent?error=${encodeURIComponent(message)}`);
}

export async function createFamily(formData: FormData) {
  const parent = await requireParent();
  if (parent.family) redirect("/parent");
  const name = String(formData.get("name") ?? "").trim().slice(0, 60);
  if (!name) fail("Please give your family a name.");

  const family = await queryOne<{ id: string }>(
    "INSERT INTO families (name, kid_code, invite_code) VALUES ($1, $2, $3) RETURNING id",
    [name, makeCode(6), makeCode(10)],
  );
  await query("INSERT INTO family_parents (user_id, family_id) VALUES ($1, $2)", [parent.user.id, family!.id]);
  redirect("/parent");
}

export async function joinFamily(formData: FormData) {
  const parent = await requireParent();
  if (parent.family) redirect("/parent");
  const code = normalizeCode(String(formData.get("invite") ?? ""));
  const family = await queryOne<{ id: string }>("SELECT id FROM families WHERE invite_code = $1", [code]);
  if (!family) fail("That invite code didn't work. Check it and try again.");
  await query("INSERT INTO family_parents (user_id, family_id) VALUES ($1, $2)", [parent.user.id, family.id]);
  redirect("/parent");
}

export async function addKid(formData: FormData) {
  const { family } = await requireFamily();
  const nickname = String(formData.get("nickname") ?? "").trim().slice(0, 24);
  const avatar = String(formData.get("avatar") ?? "");
  const pin = String(formData.get("pin") ?? "");
  if (!nickname) fail("Please enter a nickname.");
  if (!AVATARS.includes(avatar)) fail("Please pick an avatar.");
  if (!isValidPin(pin)) fail("The PIN must be exactly 4 numbers.");

  const existing = await queryOne("SELECT 1 FROM kids WHERE family_id = $1 AND nickname = $2", [family.id, nickname]);
  if (existing) fail(`You already have a kid called ${nickname}.`);

  await query("INSERT INTO kids (family_id, nickname, avatar, pin_hash) VALUES ($1, $2, $3, $4)", [
    family.id,
    nickname,
    avatar,
    await hashPin(pin),
  ]);
  redirect("/parent");
}

export async function resetKidPin(formData: FormData) {
  const { family } = await requireFamily();
  const kidId = String(formData.get("kidId") ?? "");
  const pin = String(formData.get("pin") ?? "");
  if (!isValidPin(pin)) fail("The PIN must be exactly 4 numbers.");
  await query(
    "UPDATE kids SET pin_hash = $3, failed_attempts = 0, locked_until = NULL WHERE id = $1 AND family_id = $2",
    [kidId, family.id, await hashPin(pin)],
  );
  // Sign the kid out everywhere so the new PIN is needed.
  await query("DELETE FROM kid_sessions WHERE kid_id = $1", [kidId]);
  redirect("/parent?done=pin");
}

export async function removeKid(formData: FormData) {
  const { family } = await requireFamily();
  const kidId = String(formData.get("kidId") ?? "");
  if (formData.get("confirm") !== "yes") fail("Tick the box to confirm removing a kid.");
  await query("DELETE FROM kids WHERE id = $1 AND family_id = $2", [kidId, family.id]);
  redirect("/parent?done=removed");
}

export async function newKidCode() {
  const { family } = await requireFamily();
  await query("UPDATE families SET kid_code = $2 WHERE id = $1", [family.id, makeCode(6)]);
  redirect("/parent?done=code");
}
