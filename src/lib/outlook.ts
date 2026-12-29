import type { DailyWeather, ResortWeather } from "./weather";

// One mountain's 2-week outlook: a score for every day, and the best 3 and worst 3 days to ski.
// Everything here is an estimate from weather models, and gets less sure further out.

/** One thing that made a day's score go up or down. */
export type Factor = { icon: string; text: string; points: number };

export type ScoredDay = DailyWeather & {
  /** 1 = tomorrow. */
  daysAhead: number;
  /** 0 to 100. A normal cold, dry day on packed snow is about 50. */
  score: number;
  verdict: string;
  /** Biggest effect first. */
  factors: Factor[];
  /** 1, 2 or 3 for the best days, otherwise null. */
  rank: number | null;
  /** 1, 2 or 3 for the worst days (1 is the very worst), otherwise null. */
  worstRank: number | null;
};

export type WeekOutlook = { highF: number; snowIn: number; icon: string; summary: string };

export type ResortOutlook = { days: ScoredDay[]; weeks: WeekOutlook[]; best: ScoredDay[]; worst: ScoredDay[] };

const BEST_DAYS = 3;
const WORST_DAYS = 3;
export const FAR_AWAY = "Far away, less sure";
const START_SCORE = 45;
/** Less than this much rain is only a few drops. */
const WET_IN = 0.05;

/** Points for a day being far off: we prefer days we're surer about when it's close. */
const distancePoints = (daysAhead: number) => -0.6 * daysAhead;

/** What helps and hurts a day. `before` is the days leading up to it, oldest first. */
function factorsFor(day: DailyWeather, before: DailyWeather[], daysAhead: number): Factor[] {
  const last3 = before.slice(-3);
  const yesterdaySnow = before.at(-1)?.snowIn ?? 0;
  const dayBeforeSnow = before.at(-2)?.snowIn ?? 0;
  const thawDays = last3.filter((d) => d.highF >= 42).length;

  const factors: Factor[] = [
    // Snow is best the morning after it falls.
    { icon: "❄️", text: "Fresh snow", points: Math.min(30, 7 * yesterdaySnow + 4 * day.snowIn + 3 * dayBeforeSnow) },
    { icon: "☔", text: "Might rain", points: day.rainIn >= WET_IN ? -Math.min(40, 10 + day.rainIn * 80) : 0 },
    { icon: "🧊", text: "Rain just before", points: -Math.min(15, 40 * last3.reduce((n, d) => n + d.rainIn, 0)) },
    { icon: "🫠", text: "Melting just before", points: -5 * thawDays },
    { icon: "👍", text: "Cold keeps snow nice", points: day.highF >= 18 && day.highF <= 36 ? 5 : 0 },
    { icon: "💦", text: "Warm and slushy", points: day.highF > 38 ? -(day.highF - 38) * 1.5 : 0 },
    { icon: "🥶", text: "Very cold", points: day.highF < 18 ? -(18 - day.highF) : 0 },
    // Strong wind slows or closes lifts.
    { icon: "💨", text: "Windy", points: day.windMaxMph > 20 ? -(day.windMaxMph - 20) * 1.2 : 0 },
    { icon: "☀️", text: "Some sun", points: day.weatherCode <= 2 ? 6 : 0 },
    { icon: "🔮", text: FAR_AWAY, points: distancePoints(daysAhead) },
  ];
  return factors.filter((f) => f.points !== 0).sort((a, b) => Math.abs(b.points) - Math.abs(a.points));
}

function verdictFor(score: number): string {
  if (score >= 65) return "Could be awesome!";
  if (score >= 45) return "Looking good";
  if (score >= 30) return "Should be okay";
  return "Tough day";
}

function summarizeWeek(days: DailyWeather[]): WeekOutlook {
  const highF = Math.round(days.reduce((n, d) => n + d.highF, 0) / days.length);
  const snowIn = Math.round(days.reduce((n, d) => n + d.snowIn, 0) * 10) / 10;
  const rainyDays = days.filter((d) => d.rainIn >= WET_IN).length;

  const temp = highF < 20 ? "Very cold" : highF <= 34 ? "Cold" : highF <= 40 ? "Chilly" : "Warm";
  const snow = snowIn >= 6 ? "lots of snow" : snowIn >= 2 ? "some snow" : snowIn >= 0.5 ? "a little snow" : "";
  const rain = rainyDays >= 3 ? "rainy days" : rainyDays >= 1 ? "a bit of rain" : "";
  const extras = [snow, rain].filter(Boolean).join(" and ");
  const icon = snowIn >= 2 ? "❄️" : rainyDays >= 3 ? "🌧️" : highF > 40 ? "💦" : "🧤";
  return { highF, snowIn, icon, summary: extras ? `${temp}, with ${extras}` : `${temp} and mostly dry` };
}

/** Score the next 14 days at one mountain. There are always 3 best and 3 worst days, whatever the weather. */
export function buildOutlook(weather: ResortWeather): ResortOutlook {
  const timeline = [...weather.past, weather.todayDaily, ...weather.forecast];
  const start = weather.past.length + 1;

  // Rank on the exact totals; the rounded score is only for showing.
  const scored = weather.forecast.map((day, i) => {
    const factors = factorsFor(day, timeline.slice(0, start + i), i + 1);
    return { day, daysAhead: i + 1, factors, exact: START_SCORE + factors.reduce((n, f) => n + f.points, 0) };
  });
  const ranking = [...scored].sort((a, b) => b.exact - a.exact).slice(0, BEST_DAYS);
  // Worst days go by weather alone. Being far away isn't bad weather, and counting it would
  // nearly always pick the last few days. Ties go to the sooner day.
  const weatherOnly = (s: (typeof scored)[number]) =>
    Math.round((s.exact - distancePoints(s.daysAhead)) * 10) / 10;
  const worstRanking = scored
    .filter((s) => !ranking.includes(s))
    .sort((a, b) => weatherOnly(a) - weatherOnly(b))
    .slice(0, WORST_DAYS);

  const days: ScoredDay[] = scored.map((s) => {
    const score = Math.round(Math.max(0, Math.min(100, s.exact)));
    return {
      ...s.day,
      daysAhead: s.daysAhead,
      score,
      verdict: verdictFor(score),
      factors: s.factors,
      rank: ranking.includes(s) ? ranking.indexOf(s) + 1 : null,
      worstRank: worstRanking.includes(s) ? worstRanking.indexOf(s) + 1 : null,
    };
  });
  const best = days.filter((d) => d.rank !== null).sort((a, b) => a.rank! - b.rank!);
  const worst = days.filter((d) => d.worstRank !== null).sort((a, b) => a.worstRank! - b.worstRank!);
  const weeks = [days.slice(0, 7), days.slice(7)].filter((w) => w.length > 0).map(summarizeWeek);
  return { days, weeks, best, worst };
}
