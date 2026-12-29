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

type DayInput = { day: string; resort: string; runs: number; trail: string | null; mood: string | null };

function parseDayForm(formData: FormData): { error: string } | DayInput {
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
  return { day, resort, runs, trail, mood };
}

/** Log a ski day. Logging the same mountain again on the same day adds the runs. */
export async function logSkiDay(_prev: FormState, formData: FormData): Promise<FormState> {
  const kid = await getKid();
  if (!kid) redirect("/kids");
  const input = parseDayForm(formData);
  if ("error" in input) return input;

  const rows = await query<{ runs: number; added: boolean }>(
    `INSERT INTO ski_days (kid_id, day, resort_slug, runs, favorite_trail, mood)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (kid_id, day, resort_slug)
     DO UPDATE SET runs = LEAST(ski_days.runs + EXCLUDED.runs, 300),
                   favorite_trail = COALESCE(EXCLUDED.favorite_trail, ski_days.favorite_trail),
                   mood = COALESCE(EXCLUDED.mood, ski_days.mood),
                   updated_at = now()
     RETURNING runs, (xmax::text <> '0') AS added`,
    [kid.id, input.day, input.resort, input.runs, input.trail, input.mood],
  );
  revalidatePath("/me");
  const { runs, added } = rows[0];
  return added
    ? { ok: `Added ${input.runs} more! That's ${runs} runs that day. 🎉` }
    : { ok: `Saved! ${runs} run${runs === 1 ? "" : "s"}. Nice skiing, ${kid.nickname}! 🎉` };
}

export async function updateSkiDay(id: string, formData: FormData): Promise<FormState> {
  const kid = await getKid();
  if (!kid) redirect("/kids");
  const input = parseDayForm(formData);
  if ("error" in input) return input;

  try {
    const rows = await query(
      `UPDATE ski_days
          SET day = $3, resort_slug = $4, runs = $5, favorite_trail = $6, mood = $7, updated_at = now()
        WHERE id = $1 AND kid_id = $2
      RETURNING id`,
      [id, kid.id, input.day, input.resort, input.runs, input.trail, input.mood],
    );
    if (rows.length === 0) return { error: "Couldn't find that ski day. It may have been deleted." };
  } catch (err) {
    if ((err as { code?: string }).code === "23505") {
      return { error: "You already have that mountain logged on that day. Edit that one instead!" };
    }
    throw err;
  }
  revalidatePath("/me");
  return { ok: "Updated! ✏️" };
}

export async function deleteSkiDay(id: string): Promise<FormState> {
  const kid = await getKid();
  if (!kid) redirect("/kids");
  await query("DELETE FROM ski_days WHERE id = $1 AND kid_id = $2", [id, kid.id]);
  revalidatePath("/me");
  return { ok: "Deleted! 🗑️" };
}
