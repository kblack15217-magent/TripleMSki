"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { query } from "@/lib/db";
import { AVATARS, getParentSkier } from "@/lib/family";
import { deleteDay, logDay, updateDay, updateNote, type FormState } from "@/lib/skidays";

// Ski-day actions for the signed-in parent's own profile.

async function requireParentSkier() {
  const skier = await getParentSkier();
  if (!skier) redirect("/parent");
  return skier;
}

function refresh() {
  revalidatePath("/parent/ski");
  revalidatePath("/parent");
}

export async function logParentDay(formData: FormData): Promise<FormState> {
  const skier = await requireParentSkier();
  const result = await logDay(skier, formData);
  refresh();
  return result;
}

export async function updateParentDay(id: string, formData: FormData): Promise<FormState> {
  const skier = await requireParentSkier();
  const result = await updateDay(skier.id, id, formData);
  refresh();
  return result;
}

export async function updateParentDayNote(id: string, text: string): Promise<FormState> {
  const skier = await requireParentSkier();
  const result = await updateNote(skier.id, id, text);
  refresh();
  return result;
}

export async function deleteParentDay(id: string): Promise<FormState> {
  const skier = await requireParentSkier();
  const result = await deleteDay(skier.id, id);
  refresh();
  return result;
}

export async function updateParentProfile(formData: FormData) {
  const skier = await requireParentSkier();
  const nickname = String(formData.get("nickname") ?? "").trim().slice(0, 24);
  const avatar = String(formData.get("avatar") ?? "");
  if (!nickname || !(AVATARS.includes(avatar) || avatar === "🏔️")) redirect("/parent/ski?error=profile");
  try {
    await query("UPDATE kids SET nickname = $2, avatar = $3 WHERE id = $1", [skier.id, nickname, avatar]);
  } catch (err) {
    if ((err as { code?: string }).code === "23505") redirect("/parent/ski?error=taken");
    throw err;
  }
  refresh();
  redirect("/parent/ski");
}
