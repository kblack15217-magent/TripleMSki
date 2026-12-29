import type { DailyWeather } from "./weather";

// What to wear for one ski day, picked from that day's forecast.

export type WearItem = { icon: string; text: string };

export type Outfit = {
  headline: string;
  /** About how cold it feels on the slopes, counting wind. */
  feelsLikeF: number;
  items: WearItem[];
  /** Staying safe and comfy, only when the weather calls for it. */
  tips: WearItem[];
};

/** Official US wind chill formula. It only applies at 50° and below with some wind. */
function windChill(tempF: number, windMph: number): number {
  if (tempF > 50 || windMph <= 3) return tempF;
  const v = windMph ** 0.16;
  return 35.74 + 0.6215 * tempF - 35.75 * v + 0.4275 * tempF * v;
}

/** Rain, drizzle, freezing rain, or thunderstorms. */
const isWetCode = (code: number) => (code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95;

export function whatToWear(day: DailyWeather): Outfit {
  // The low is usually overnight and the high mid-afternoon, so halfway is close to a ski morning.
  // The wind number is the day's strongest, so most of the day is calmer.
  const feelsLikeF = Math.round(windChill((day.highF + day.lowF) / 2, day.windMaxMph * 0.6));
  const wet = day.rainIn >= 0.05 || isWetCode(day.weatherCode);
  const sunny = day.weatherCode <= 2;

  const items: WearItem[] = [];
  const tips: WearItem[] = [];
  let headline: string;

  if (feelsLikeF <= 5) {
    headline = "Bundle up big time!";
    items.push(
      { icon: "👕", text: "Thick long underwear, top and bottom" },
      { icon: "🧥", text: "Fleece and a puffy layer under your ski jacket" },
      { icon: "🧤", text: "Your warmest mittens, with hand warmers" },
      { icon: "🥷", text: "Face mask, so no skin shows" },
    );
    tips.push({ icon: "☕", text: "Go inside to warm up often" });
  } else if (feelsLikeF <= 20) {
    headline = "Dress extra warm!";
    items.push(
      { icon: "👕", text: "Long underwear, top and bottom" },
      { icon: "🧥", text: "Warm fleece under your ski jacket" },
      { icon: "🧤", text: "Warm mittens, with hand warmers" },
      { icon: "🧣", text: "Neck warmer you can pull up" },
    );
  } else if (feelsLikeF <= 38) {
    headline = "Dress warm!";
    items.push(
      { icon: "👕", text: "Long underwear, top and bottom" },
      { icon: "🧥", text: "Light fleece under your ski jacket" },
      { icon: "🧤", text: "Ski gloves or mittens" },
      { icon: "🧣", text: "Neck warmer" },
    );
  } else {
    headline = "Not too many layers!";
    items.push(
      { icon: "👕", text: "One thin long-sleeve shirt" },
      { icon: "🧥", text: "Ski jacket you can unzip" },
      { icon: "🧤", text: "Light ski gloves" },
    );
  }

  items.push(
    { icon: "👖", text: wet || day.highF > 38 ? "Waterproof snow pants" : "Snow pants" },
    { icon: "🧦", text: "One pair of tall ski socks" },
    { icon: "🥽", text: "Helmet and goggles" },
  );

  if (wet) tips.push({ icon: "☔", text: "It might be wet: wear a waterproof jacket and pack dry gloves" });
  if (day.snowIn >= 2) tips.push({ icon: "❄️", text: "Snowy day: tuck your gloves and pants in tight" });
  if (day.windMaxMph > 20) tips.push({ icon: "💨", text: "Windy: zip your jacket all the way up" });
  if (feelsLikeF <= 38 && day.highF >= 40) tips.push({ icon: "🌡️", text: "It warms up later, so you can take a layer off" });
  if (sunny) tips.push({ icon: "🧴", text: "Sunny: put sunscreen on your face" });

  return { headline, feelsLikeF, items, tips };
}
