import "server-only";
import { getResort, resorts, verticalFeet } from "@/data/resorts";
import { query } from "./db";

export const MOODS = [
  { value: "awesome", emoji: "🤩", label: "Awesome" },
  { value: "happy", emoji: "😀", label: "Happy" },
  { value: "ok", emoji: "🙂", label: "Okay" },
  { value: "tired", emoji: "😴", label: "Tired" },
  { value: "cold", emoji: "🥶", label: "Cold" },
] as const;

export function moodEmoji(mood: string | null): string {
  return MOODS.find((m) => m.value === mood)?.emoji ?? "";
}

export type SkiDay = {
  id: string;
  day: string; // YYYY-MM-DD
  resort_slug: string;
  /** What the skier calls this log, like "Morning". */
  label: string | null;
  runs: number;
  favorite_trail: string | null;
  mood: string | null;
  /** Rode the first chairlift of the day. */
  first_chair: boolean;
  notes: string | null;
  ski_id: string | null;
  ski_name: string | null;
};

/** Ski seasons run Aug 1 – Jul 31, so Dec 2026 and Mar 2027 are both "2026–27". */
export function seasonFor(date: string): { label: string; start: string; end: string } {
  const [y, m] = date.split("-").map(Number);
  const startYear = m >= 8 ? y : y - 1;
  return {
    label: `${startYear}–${String((startYear + 1) % 100).padStart(2, "0")}`,
    start: `${startYear}-08-01`,
    end: `${startYear + 1}-07-31`,
  };
}

/** Every log in the range: newest day first, and in the order they were added within a day. */
export async function listDays(kidId: string, from: string, to: string): Promise<SkiDay[]> {
  return query<SkiDay>(
    `SELECT d.id, to_char(d.day, 'YYYY-MM-DD') AS day, d.resort_slug, d.label, d.runs, d.favorite_trail, d.mood, d.first_chair, d.notes,
            d.ski_id, g.name AS ski_name
       FROM ski_days d LEFT JOIN gear g ON g.id = d.ski_id
      WHERE d.kid_id = $1 AND d.day BETWEEN $2 AND $3
      ORDER BY d.day DESC, d.created_at`,
    [kidId, from, to],
  );
}

export type Badge = { id: string; emoji: string; name: string; description: string; earned: boolean };

export type SeasonStats = {
  season: string;
  totalRuns: number;
  /** About how many feet down they skied, from runs at each mountain. */
  verticalFt: number;
  skiDays: number;
  biggestDay: number;
  favoriteResort: string | null;
  byResort: { slug: string; name: string; runs: number; days: number; verticalFt: number }[];
  badges: Badge[];
};

export function computeStats(days: SkiDay[], season: string): SeasonStats {
  const totalRuns = days.reduce((a, d) => a + d.runs, 0);
  const skiDays = new Set(days.map((d) => d.day)).size;
  const runsPerDate = new Map<string, number>();
  for (const d of days) runsPerDate.set(d.day, (runsPerDate.get(d.day) ?? 0) + d.runs);
  const biggestDay = Math.max(0, ...runsPerDate.values());

  const byResort = resorts
    .map((r) => {
      const rd = days.filter((d) => d.resort_slug === r.slug);
      const runs = rd.reduce((a, d) => a + d.runs, 0);
      return {
        slug: r.slug,
        name: r.shortName,
        runs,
        verticalFt: verticalFeet(r.slug, runs),
        days: new Set(rd.map((d) => d.day)).size,
      };
    })
    .filter((r) => r.days > 0);

  const verticalFt = byResort.reduce((a, r) => a + r.verticalFt, 0);

  const favoriteResort = byResort.length
    ? [...byResort].sort((a, b) => b.days - a.days || b.runs - a.runs)[0].name
    : null;

  const mountainsPerDate = new Map<string, Set<string>>();
  for (const d of days) mountainsPerDate.set(d.day, (mountainsPerDate.get(d.day) ?? new Set()).add(d.resort_slug));
  const mostMountains = Math.max(0, ...[...mountainsPerDate.values()].map((m) => m.size));

  const skiedOpeningDay = days.some((d) => getResort(d.resort_slug)?.openingDays.includes(d.day));

  const visitedAll = resorts.every((r) => days.some((d) => d.resort_slug === r.slug));

  const badges: Badge[] = [
    badge("first", "🎿", "First Tracks", "Log your first ski day", skiDays >= 1),
    badge("first-chair", "🚡", "First Chair", "Ride the first chair of the day", days.some((d) => d.first_chair)),
    badge("opening-day", "🎊", "Opening Day", "Ski a mountain on the day it opens", skiedOpeningDay),
    badge("runs10", "🔟", "10 Runs", "Ski 10 runs this season", totalRuns >= 10),
    badge("big-day", "💪", "Big Day", "Ski 20 runs in one day", biggestDay >= 20),
    badge("day30", "🔥", "Super Day", "Ski 30 runs in one day", biggestDay >= 30),
    badge("day40", "⚡", "Mega Day", "Ski 40 runs in one day", biggestDay >= 40),
    badge("days5", "📅", "5 Ski Days", "Ski on 5 different days", skiDays >= 5),
    badge("runs50", "🏅", "50 Runs", "Ski 50 runs this season", totalRuns >= 50),
    badge("triple", "👑", "Triple Crown", "Ski all three mountains", visitedAll),
    badge("two-in-day", "✌️", "Double Up", "Ski 2 mountains in one day", mostMountains >= 2),
    badge("three-in-day", "🤯", "Triple Day", "Ski 3 mountains in one day", mostMountains >= 3),
    badge("days10", "🗓️", "10 Ski Days", "Ski on 10 different days", skiDays >= 10),
    badge("runs100", "🏆", "100 Runs", "Ski 100 runs this season", totalRuns >= 100),
    badge("runs250", "🚀", "250 Runs", "Ski 250 runs this season", totalRuns >= 250),
  ];

  return { season, totalRuns, verticalFt, skiDays, biggestDay, favoriteResort, byResort, badges };
}

function badge(id: string, emoji: string, name: string, description: string, earned: boolean): Badge {
  return { id, emoji, name, description, earned };
}
