"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { resorts } from "@/data/resorts";
import { query } from "@/lib/db";
import { FAMILY_DEVICE_COOKIE, findFamilyByKidCode, getKid, loginKid, logoutKid, todayEastern } from "@/lib/family";
import { MOODS } from "@/lib/stats";

export type FormState = { error?: string; ok?: string } | undefined;

export async function rememberFamily(_prev: FormState, formData: FormData): Promise<FormState> {
  const family = await findFamilyByKidCode(String(formData.get("code") ?? ""));
  if (!family) return { error: "Hmm, that code didn't work. Ask a grown-up for the family code!" };
  (await cookies()).set(FAMILY_DEVICE_COOKIE, family.id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  redirect("/kids");
}

export async function forgetFamily() {
  (await cookies()).delete(FAMILY_DEVICE_COOKIE);
  redirect("/kids");
}

export async function kidLogin(_prev: FormState, formData: FormData): Promise<FormState> {
  const familyId = (await cookies()).get(FAMILY_DEVICE_COOKIE)?.value;
  if (!familyId) redirect("/kids");
  const result = await loginKid(familyId, String(formData.get("kidId") ?? ""), String(formData.get("pin") ?? ""));
  if (!result.ok) {
    return result.reason === "locked"
      ? { error: `Too many tries! Wait ${result.minutes} minutes or ask a grown-up.` }
      : { error: "Oops, wrong PIN. Try again!" };
  }
  redirect("/me");
}

export async function kidLogout() {
  await logoutKid();
  redirect("/kids");
}

export async function logSkiDay(_prev: FormState, formData: FormData): Promise<FormState> {
  const kid = await getKid();
  if (!kid) redirect("/kids");

  const today = todayEastern();
  const day = String(formData.get("day") ?? today);
  const resort = String(formData.get("resort") ?? "");
  const runs = Number(formData.get("runs"));
  const trail = String(formData.get("trail") ?? "").trim().slice(0, 60) || null;
  const moodValue = String(formData.get("mood") ?? "");
  const mood = MOODS.some((m) => m.value === moodValue) ? moodValue : null;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day > today) return { error: "Pick a day that isn't in the future." };
  if (!resorts.some((r) => r.slug === resort)) return { error: "Pick which mountain you skied!" };
  if (!Number.isInteger(runs) || runs < 1 || runs > 300) return { error: "How many runs? Pick a number from 1 to 300." };

  await query(
    `INSERT INTO ski_days (kid_id, day, resort_slug, runs, favorite_trail, mood)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (kid_id, day, resort_slug)
     DO UPDATE SET runs = EXCLUDED.runs, favorite_trail = EXCLUDED.favorite_trail,
                   mood = EXCLUDED.mood, updated_at = now()`,
    [kid.id, day, resort, runs, trail, mood],
  );
  revalidatePath("/me");
  return { ok: `Saved! ${runs} run${runs === 1 ? "" : "s"}. Nice skiing, ${kid.nickname}! 🎉` };
}

export async function deleteSkiDay(formData: FormData) {
  const kid = await getKid();
  if (!kid) redirect("/kids");
  await query("DELETE FROM ski_days WHERE id = $1 AND kid_id = $2", [String(formData.get("id") ?? ""), kid.id]);
  revalidatePath("/me");
}
