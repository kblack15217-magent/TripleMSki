import "server-only";
import { resorts } from "@/data/resorts";
import { query } from "./db";
import { todayEastern } from "./family";
import { isUuid } from "./gear";
import { LABEL_MAX, NOTE_MAX } from "./limits";
import { MOODS } from "./stats";

// Shared ski-day logic for any skier (kid or parent). Callers must have already
// checked who is signed in and pass only that person's skier id.

export type FormState = { error?: string; ok?: string } | undefined;

type DayInput = {
  day: string;
  resort: string;
  runs: number;
  trail: string | null;
  mood: string | null;
  skiId: string | null;
  label: string | null;
  firstChair: boolean;
};

function parseDayForm(formData: FormData): { error: string } | DayInput {
  const today = todayEastern();
  const day = String(formData.get("day") ?? today);
  const resort = String(formData.get("resort") ?? "");
  const runs = Number(formData.get("runs"));
  const trail = String(formData.get("trail") ?? "").trim().slice(0, 60) || null;
  const label = String(formData.get("label") ?? "").trim().slice(0, LABEL_MAX).trim() || null;
  const firstChair = formData.get("firstChair") === "yes";
  const moodValue = String(formData.get("mood") ?? "");
  const mood = MOODS.some((m) => m.value === moodValue) ? moodValue : null;
  const skiValue = String(formData.get("ski") ?? "");
  const skiId = isUuid(skiValue) ? skiValue : null;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day > today) return { error: "Pick a day that isn't in the future." };
  if (!resorts.some((r) => r.slug === resort)) return { error: "Pick which mountain you skied!" };
  if (!Number.isInteger(runs) || runs < 1 || runs > 300) return { error: "How many runs? Pick a number from 1 to 300." };
  return { day, resort, runs, trail, mood, skiId, label, firstChair };
}

/** Save a new log. A day can have many: different mountains, or the same one before and after a break. */
export async function logDay(skier: { id: string; nickname: string }, formData: FormData): Promise<FormState> {
  const input = parseDayForm(formData);
  if ("error" in input) return input;

  // The sum doesn't see the row being added, so it is only what was logged earlier for that day.
  const rows = await query<{ earlier: number }>(
    `INSERT INTO ski_days (kid_id, day, resort_slug, runs, favorite_trail, mood, ski_id, label, first_chair)
     VALUES ($1, $2, $3, $4, $5, $6, (SELECT id FROM gear WHERE id = $7 AND kid_id = $1 AND kind = 'ski'), $8, $9)
     RETURNING (SELECT COALESCE(sum(runs), 0)::int FROM ski_days WHERE kid_id = $1 AND day = $2) AS earlier`,
    [skier.id, input.day, input.resort, input.runs, input.trail, input.mood, input.skiId, input.label, input.firstChair],
  );
  const runs = `${input.runs} run${input.runs === 1 ? "" : "s"}`;
  const { earlier } = rows[0];
  return earlier > 0
    ? { ok: `Saved ${runs}! That makes ${earlier + input.runs} runs that day. 🎉` }
    : { ok: `Saved! ${runs}. Nice skiing, ${skier.nickname}! 🎉` };
}

export async function updateDay(skierId: string, dayId: string, formData: FormData): Promise<FormState> {
  const input = parseDayForm(formData);
  if ("error" in input) return input;

  const rows = await query(
    `UPDATE ski_days
        SET day = $3, resort_slug = $4, runs = $5, favorite_trail = $6, mood = $7,
            ski_id = (SELECT id FROM gear WHERE id = $8 AND kid_id = $2 AND kind = 'ski'), label = $9,
            first_chair = $10, updated_at = now()
      WHERE id = $1 AND kid_id = $2
    RETURNING id`,
    [
      dayId,
      skierId,
      input.day,
      input.resort,
      input.runs,
      input.trail,
      input.mood,
      input.skiId,
      input.label,
      input.firstChair,
    ],
  );
  if (rows.length === 0) return { error: "Couldn't find that ski log. It may have been deleted." };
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
  if (rows.length === 0) return { error: "Couldn't find that ski log. It may have been deleted." };
  return { ok: notes ? "Note saved! 📒" : "Note cleared." };
}

export async function deleteDay(skierId: string, dayId: string): Promise<FormState> {
  await query("DELETE FROM ski_days WHERE id = $1 AND kid_id = $2", [dayId, skierId]);
  return { ok: "Deleted! 🗑️" };
}
