import "server-only";
import { resorts } from "@/data/resorts";
import { query } from "./db";
import { todayEastern } from "./family";
import { isUuid } from "./gear";
import { NOTE_MAX } from "./limits";
import { MOODS } from "./stats";

// Shared ski-day logic for any skier (kid or parent). Callers must have already
// checked who is signed in and pass only that person's skier id.

export type FormState = { error?: string; ok?: string } | undefined;

type DayInput = { day: string; resort: string; runs: number; trail: string | null; mood: string | null; skiId: string | null };

function parseDayForm(formData: FormData): { error: string } | DayInput {
  const today = todayEastern();
  const day = String(formData.get("day") ?? today);
  const resort = String(formData.get("resort") ?? "");
  const runs = Number(formData.get("runs"));
  const trail = String(formData.get("trail") ?? "").trim().slice(0, 60) || null;
  const moodValue = String(formData.get("mood") ?? "");
  const mood = MOODS.some((m) => m.value === moodValue) ? moodValue : null;
  const skiValue = String(formData.get("ski") ?? "");
  const skiId = isUuid(skiValue) ? skiValue : null;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day > today) return { error: "Pick a day that isn't in the future." };
  if (!resorts.some((r) => r.slug === resort)) return { error: "Pick which mountain you skied!" };
  if (!Number.isInteger(runs) || runs < 1 || runs > 300) return { error: "How many runs? Pick a number from 1 to 300." };
  return { day, resort, runs, trail, mood, skiId };
}

/** Log a ski day. Logging the same mountain again on the same day adds the runs. */
export async function logDay(skier: { id: string; nickname: string }, formData: FormData): Promise<FormState> {
  const input = parseDayForm(formData);
  if ("error" in input) return input;

  const rows = await query<{ runs: number; added: boolean }>(
    `INSERT INTO ski_days (kid_id, day, resort_slug, runs, favorite_trail, mood, ski_id)
     VALUES ($1, $2, $3, $4, $5, $6, (SELECT id FROM gear WHERE id = $7 AND kid_id = $1 AND kind = 'ski'))
     ON CONFLICT (kid_id, day, resort_slug)
     DO UPDATE SET runs = LEAST(ski_days.runs + EXCLUDED.runs, 300),
                   favorite_trail = COALESCE(EXCLUDED.favorite_trail, ski_days.favorite_trail),
                   mood = COALESCE(EXCLUDED.mood, ski_days.mood),
                   ski_id = COALESCE(EXCLUDED.ski_id, ski_days.ski_id),
                   updated_at = now()
     RETURNING runs, (xmax::text <> '0') AS added`,
    [skier.id, input.day, input.resort, input.runs, input.trail, input.mood, input.skiId],
  );
  const { runs, added } = rows[0];
  return added
    ? { ok: `Added ${input.runs} more! That's ${runs} runs that day. 🎉` }
    : { ok: `Saved! ${runs} run${runs === 1 ? "" : "s"}. Nice skiing, ${skier.nickname}! 🎉` };
}

export async function updateDay(skierId: string, dayId: string, formData: FormData): Promise<FormState> {
  const input = parseDayForm(formData);
  if ("error" in input) return input;

  try {
    const rows = await query(
      `UPDATE ski_days
          SET day = $3, resort_slug = $4, runs = $5, favorite_trail = $6, mood = $7,
              ski_id = (SELECT id FROM gear WHERE id = $8 AND kid_id = $2 AND kind = 'ski'), updated_at = now()
        WHERE id = $1 AND kid_id = $2
      RETURNING id`,
      [dayId, skierId, input.day, input.resort, input.runs, input.trail, input.mood, input.skiId],
    );
    if (rows.length === 0) return { error: "Couldn't find that ski day. It may have been deleted." };
  } catch (err) {
    if ((err as { code?: string }).code === "23505") {
      return { error: "You already have that mountain logged on that day. Edit that one instead!" };
    }
    throw err;
  }
  return { ok: "Updated! ✏️" };
}

/** Change only the note on a ski day. An empty note clears it. */
export async function updateNote(skierId: string, dayId: string, text: string): Promise<FormState> {
  const notes = String(text ?? "").trim();
  if (notes.length > NOTE_MAX) return { error: `That note is too long. Keep it under ${NOTE_MAX} letters.` };

  const rows = await query(
    "UPDATE ski_days SET notes = $3, updated_at = now() WHERE id = $1 AND kid_id = $2 RETURNING id",
    [dayId, skierId, notes || null],
  );
  if (rows.length === 0) return { error: "Couldn't find that ski day. It may have been deleted." };
  return { ok: notes ? "Note saved! 📒" : "Note cleared." };
}

export async function deleteDay(skierId: string, dayId: string): Promise<FormState> {
  await query("DELETE FROM ski_days WHERE id = $1 AND kid_id = $2", [dayId, skierId]);
  return { ok: "Deleted! 🗑️" };
}
