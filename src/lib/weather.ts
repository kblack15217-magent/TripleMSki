import { cacheLife } from "next/cache";

export type DailyWeather = {
  date: string; // YYYY-MM-DD, resort local time
  weatherCode: number;
  highF: number;
  lowF: number;
  snowIn: number;
  rainIn: number;
  precipChance: number | null;
  windMaxMph: number;
};

export type ResortWeather = {
  /** Local time of the current reading, e.g. 2026-12-29T11:15 */
  observedAt: string;
  today: string;
  current: {
    tempF: number;
    feelsLikeF: number;
    weatherCode: number;
    windMph: number;
    isDay: boolean;
  };
  /** The 5 full days before today, oldest first. */
  past: DailyWeather[];
  /** Today (observed so far plus forecast for the rest of the day). */
  todayDaily: DailyWeather;
  /** The next 14 days after today. */
  forecast: DailyWeather[];
};

const PAST_DAYS = 5;
const FORECAST_DAYS = 15; // today + 14

type OpenMeteoResponse = {
  current: {
    time: string;
    temperature_2m: number;
    apparent_temperature: number;
    weather_code: number;
    wind_speed_10m: number;
    is_day: number;
  };
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    snowfall_sum: number[];
    rain_sum: number[];
    precipitation_probability_max: (number | null)[];
    wind_speed_10m_max: number[];
  };
};

/**
 * Current conditions, the last 5 days, and a 14-day forecast from Open-Meteo.
 * Cached on the server and refreshed in the background every 30 minutes, so
 * visitors never call Open-Meteo directly.
 */
export async function getResortWeather(
  latitude: number,
  longitude: number,
): Promise<ResortWeather> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 1800, expire: 86400 });

  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    timezone: "America/New_York",
    temperature_unit: "fahrenheit",
    precipitation_unit: "inch",
    wind_speed_unit: "mph",
    past_days: String(PAST_DAYS),
    forecast_days: String(FORECAST_DAYS),
    current: "temperature_2m,apparent_temperature,weather_code,wind_speed_10m,is_day",
    daily: [
      "weather_code",
      "temperature_2m_max",
      "temperature_2m_min",
      "snowfall_sum",
      "rain_sum",
      "precipitation_probability_max",
      "wind_speed_10m_max",
    ].join(","),
  });

  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
  if (!res.ok) {
    throw new Error(`Open-Meteo request failed: ${res.status}`);
  }
  const data = (await res.json()) as OpenMeteoResponse;
  const d = data.daily;

  const days: DailyWeather[] = d.time.map((date, i) => ({
    date,
    weatherCode: d.weather_code[i],
    highF: Math.round(d.temperature_2m_max[i]),
    lowF: Math.round(d.temperature_2m_min[i]),
    snowIn: round1(d.snowfall_sum[i]),
    rainIn: round2(d.rain_sum[i]),
    precipChance: d.precipitation_probability_max[i],
    windMaxMph: Math.round(d.wind_speed_10m_max[i]),
  }));

  const today = data.current.time.slice(0, 10);
  const todayIndex = days.findIndex((day) => day.date === today);
  if (todayIndex < 0) {
    throw new Error("Open-Meteo response did not include today");
  }

  return {
    observedAt: data.current.time,
    today,
    current: {
      tempF: Math.round(data.current.temperature_2m),
      feelsLikeF: Math.round(data.current.apparent_temperature),
      weatherCode: data.current.weather_code,
      windMph: Math.round(data.current.wind_speed_10m),
      isDay: data.current.is_day === 1,
    },
    past: days.slice(Math.max(0, todayIndex - PAST_DAYS), todayIndex),
    todayDaily: days[todayIndex],
    forecast: days.slice(todayIndex + 1, todayIndex + 15),
  };
}

function round1(n: number) {
  return Math.round((n ?? 0) * 10) / 10;
}
function round2(n: number) {
  return Math.round((n ?? 0) * 100) / 100;
}
