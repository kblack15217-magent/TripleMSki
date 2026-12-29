import type { DailyWeather, ResortWeather } from "./weather";
import trailStatusData from "@/data/trail-status.json";

// ---------- Weather codes (WMO) → kid-friendly icon + words ----------

export function describeWeather(code: number, isDay = true): { icon: string; label: string } {
  if (code === 0) return isDay ? { icon: "☀️", label: "Sunny" } : { icon: "🌙", label: "Clear" };
  if (code === 1 || code === 2) return { icon: "🌤️", label: "Partly sunny" };
  if (code === 3) return { icon: "☁️", label: "Cloudy" };
  if (code === 45 || code === 48) return { icon: "☁️", label: "Foggy" };
  if (code >= 51 && code <= 57) return { icon: "🌦️", label: "Drizzle" };
  if (code === 66 || code === 67) return { icon: "🧊", label: "Freezing rain" };
  if ((code >= 61 && code <= 65) || (code >= 80 && code <= 82)) return { icon: "🌧️", label: "Rain" };
  if (code === 71 || code === 85) return { icon: "🌨️", label: "Light snow" };
  if (code === 73) return { icon: "🌨️", label: "Snowing" };
  if (code === 75 || code === 86) return { icon: "❄️", label: "Heavy snow" };
  if (code === 77) return { icon: "🌨️", label: "Snow grains" };
  if (code >= 95) return { icon: "⛈️", label: "Thunderstorms" };
  return { icon: "🌡️", label: "Mixed weather" };
}

// ---------- Trail status (entered by hand, see src/data/trail-status.json) ----------

export type TrailStatus = {
  trailsOpen: number | null;
  trailsTotal: number;
  liftsOpen: number | null;
  liftsTotal: number;
  updatedOn: string | null;
  /** True when the numbers were entered today (resort local date). */
  isCurrent: boolean;
};

type RawTrailStatus = Omit<TrailStatus, "isCurrent">;

export function getTrailStatus(slug: string, today: string): TrailStatus | null {
  const raw = (trailStatusData as unknown as Record<string, RawTrailStatus>)[slug];
  if (!raw) return null;
  const isCurrent = raw.updatedOn === today && raw.trailsOpen !== null;
  return { ...raw, isCurrent };
}

// ---------- Kid-friendly assessment ----------

export type Assessment = {
  stars: 1 | 2 | 3 | 4 | 5;
  emoji: string;
  headline: string;
  message: string;
  tips: string[];
  history: { snow5DaysIn: number; rain5DaysIn: number; warmDays: number };
};

/**
 * Turn the last 5 days plus right now into a simple, honest rating for kids.
 * This is an estimate from weather models: resorts also make their own snow,
 * so the official snow report always wins.
 */
export function assessConditions(weather: ResortWeather, trails: TrailStatus | null): Assessment {
  const { past, todayDaily, current } = weather;
  const lastTwo = past.slice(-2);

  const newSnowIn = sum(lastTwo.map((d) => d.snowIn)) + todayDaily.snowIn;
  const snow5DaysIn = sum(past.map((d) => d.snowIn));
  const rain5DaysIn = sum(past.map((d) => d.rainIn));
  const recentRainIn = sum(lastTwo.map((d) => d.rainIn)) + todayDaily.rainIn;
  const warmDays = past.filter((d) => d.highF >= 40).length;
  const recentThaw = [...lastTwo, todayDaily].some((d) => d.highF >= 36);
  const freezingNow = current.tempF <= 32;

  let stars: Assessment["stars"];
  let emoji: string;
  let headline: string;
  let message: string;

  if (newSnowIn >= 4) {
    stars = 5;
    emoji = "🎉";
    headline = "Powder day!";
    message = `About ${fmtIn(newSnowIn)} of fresh, fluffy snow in the last couple of days. Get out there!`;
  } else if (newSnowIn >= 1) {
    stars = 4;
    emoji = "❄️";
    headline = "Fresh snow!";
    message = `A little new snow (about ${fmtIn(newSnowIn)}) on top makes turning easy and fun.`;
  } else if (recentRainIn >= 0.1 && freezingNow) {
    stars = 2;
    emoji = "🧊";
    headline = "Icy and crunchy";
    message = "It rained and then froze, so the snow is hard and slippery. Take it slow!";
  } else if (recentThaw && freezingNow) {
    stars = 3;
    emoji = "🧊";
    headline = "Might be icy";
    message = "It was warm, then it froze again. Some spots could be hard and scratchy.";
  } else if (current.tempF >= 40) {
    stars = 3;
    emoji = "💦";
    headline = "Soft and slushy";
    message = "It's warm today, so the snow is soft like a snow cone. Fun, but tiring on your legs!";
  } else if (snow5DaysIn >= 2) {
    stars = 4;
    emoji = "😀";
    headline = "Good snow";
    message = `About ${fmtIn(snow5DaysIn)} fell this week, plus the snow the resort makes. Nice skiing!`;
  } else {
    stars = 3;
    emoji = "🙂";
    headline = "Packed snow";
    message = "Not much new snow, but the resort makes its own and smooths it out every night.";
  }

  const tips: string[] = [];
  if (current.feelsLikeF <= 5) {
    tips.push("🥶 Super cold! Wear a face mask and your warmest mittens.");
  } else if (current.feelsLikeF <= 20) {
    tips.push("🧤 Chilly! Bring hand warmers.");
  }
  if (current.windMph >= 25) {
    tips.push("💨 Very windy. Lifts might be slow or closed.");
    stars = Math.max(1, stars - 1) as Assessment["stars"];
  } else if (current.windMph >= 15) {
    tips.push("🌬️ Breezy on top of the mountain.");
  }
  if (todayDaily.rainIn >= 0.1 && current.tempF > 32) {
    tips.push("☔ Rain today. Wear a waterproof jacket.");
  }

  if (trails?.isCurrent && trails.trailsOpen !== null && trails.trailsTotal > 0) {
    const share = trails.trailsOpen / trails.trailsTotal;
    if (trails.trailsOpen === 0) {
      stars = 1;
      emoji = "😴";
      headline = "Closed today";
      message = "No trails are open right now. Check back soon!";
    } else if (share < 0.25) {
      tips.push(`🚧 Only ${trails.trailsOpen} trails are open, so lines may be long.`);
      stars = Math.min(stars, 3) as Assessment["stars"];
    }
  }

  return {
    stars,
    emoji,
    headline,
    message,
    tips,
    history: { snow5DaysIn: round1(snow5DaysIn), rain5DaysIn: round1(rain5DaysIn), warmDays },
  };
}

// ---------- 2-week outlook ----------

export type Confidence = { label: string; className: string };

/** Weather models get less sure the further ahead they look. */
export function forecastConfidence(daysAhead: number): Confidence {
  if (daysAhead <= 3) return { label: "Pretty sure", className: "bg-emerald-100 text-emerald-800" };
  if (daysAhead <= 7) return { label: "Good guess", className: "bg-amber-100 text-amber-800" };
  return { label: "Just a maybe", className: "bg-slate-200 text-slate-700" };
}

export type Outlook = {
  totalSnowIn: number;
  snowyDays: number;
  bestDay: DailyWeather | null;
  summary: string;
};

export function summarizeOutlook(forecast: DailyWeather[]): Outlook {
  const totalSnowIn = round1(sum(forecast.map((d) => d.snowIn)));
  const snowyDays = forecast.filter((d) => d.snowIn >= 0.5).length;
  const bestDay = forecast.reduce<DailyWeather | null>(
    (best, d) => (d.snowIn >= 1 && (!best || d.snowIn > best.snowIn) ? d : best),
    null,
  );

  let summary: string;
  if (totalSnowIn >= 8) summary = "Lots of snow could be on the way! ❄️❄️❄️";
  else if (totalSnowIn >= 3) summary = "Some snow is likely in the next two weeks. ❄️";
  else if (totalSnowIn >= 0.5) summary = "Just a little snow in the forecast.";
  else summary = "Not much natural snow coming, so the snow guns will do the work!";

  return { totalSnowIn, snowyDays, bestDay, summary };
}

// ---------- Formatting helpers ----------

export function dayName(date: string, style: "short" | "long" = "short"): string {
  return new Date(`${date}T12:00:00`).toLocaleDateString("en-US", {
    weekday: style,
    timeZone: "America/New_York",
  });
}

export function shortDate(date: string): string {
  return new Date(`${date}T12:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "America/New_York",
  });
}

export function timeOfDay(localIso: string): string {
  const [h, m] = localIso.slice(11, 16).split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function fmtIn(inches: number): string {
  if (inches > 0 && inches < 0.5) return "a dusting";
  return `${Math.round(inches)}″`;
}

function sum(values: number[]) {
  return values.reduce((a, b) => a + b, 0);
}
function round1(n: number) {
  return Math.round(n * 10) / 10;
}
