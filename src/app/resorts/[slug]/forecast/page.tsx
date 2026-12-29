import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BestDays, Factors, MEDALS, WeekSummaries } from "@/components/OutlookBits";
import { getResort, resorts } from "@/data/resorts";
import {
  dayName,
  describeWeather,
  forecastConfidence,
  shortDate,
  summarizeOutlook,
} from "@/lib/conditions";
import { buildOutlook } from "@/lib/outlook";
import { getResortWeather } from "@/lib/weather";

export function generateStaticParams() {
  return resorts.map((r) => ({ slug: r.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/resorts/[slug]/forecast">): Promise<Metadata> {
  const { slug } = await params;
  const resort = getResort(slug);
  return { title: resort ? `${resort.shortName} 2-week forecast` : "Resort not found" };
}

export default async function ForecastPage({ params }: PageProps<"/resorts/[slug]/forecast">) {
  const { slug } = await params;
  const resort = getResort(slug);
  if (!resort) notFound();

  const weather = await getResortWeather(resort.latitude, resort.longitude);
  const outlook = summarizeOutlook(weather.forecast);
  const { days, weeks, best } = buildOutlook(weather);
  const maxSnow = Math.max(1, ...weather.forecast.map((d) => d.snowIn));

  return (
    <article className="space-y-6">
      <Link href={`/resorts/${resort.slug}`} className="font-bold text-sky-700">
        ← Back to {resort.shortName}
      </Link>

      <header className={`${resort.accent.bg} rounded-3xl p-6 text-white shadow-lg`}>
        <h1 className="text-3xl font-black sm:text-4xl">📅 {resort.shortName}: next 2 weeks</h1>
        <p className="mt-2 text-xl font-bold">{outlook.summary}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Pill>❄️ About {outlook.totalSnowIn}″ of snow total</Pill>
          <Pill>
            🌨️ {outlook.snowyDays} snowy day{outlook.snowyDays === 1 ? "" : "s"}
          </Pill>
          {outlook.bestDay && (
            <Pill>
              ☃️ Snowiest: {dayName(outlook.bestDay.date, "long")} {shortDate(outlook.bestDay.date)}
            </Pill>
          )}
        </div>
      </header>

      <BestDays best={best} />
      <WeekSummaries weeks={weeks} />

      <h2 className="text-2xl font-black">🔍 Every day, scored</h2>
      <ol className="space-y-2">
        {days.map((d, i) => {
          const w = describeWeather(d.weatherCode);
          const confidence = forecastConfidence(i + 1);
          const powder = d.snowIn >= 4;
          return (
            <li
              key={d.date}
              className={`rounded-2xl bg-white p-3 shadow-sm ${
                powder || d.rank ? "ring-2 ring-sky-400" : "ring-1 ring-slate-200"
              }`}
            >
              <div className="grid grid-cols-[5.5rem_3rem_1fr_auto] items-center gap-3 sm:grid-cols-[7rem_3rem_1fr_7rem_auto]">
                <div>
                  <p className="font-black">{i === 0 ? "Tomorrow" : dayName(d.date)}</p>
                  <p className="text-xs text-slate-500">{shortDate(d.date)}</p>
                </div>
                <p className="text-3xl" title={w.label}>
                  {w.icon}
                </p>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-100" aria-hidden>
                      <div
                        className="h-full rounded-full bg-sky-400"
                        style={{ width: `${Math.round((d.snowIn / maxSnow) * 100)}%` }}
                      />
                    </div>
                    <span className="w-12 text-right font-bold text-sky-700">
                      {d.snowIn >= 0.1 ? `${d.snowIn}″` : "—"}
                    </span>
                  </div>
                  <p className="truncate text-xs text-slate-500">
                    {w.label}
                    {d.precipChance !== null && d.precipChance > 0 && ` · ${d.precipChance}% chance`}
                    {powder && " · 🎉 Powder alert!"}
                  </p>
                </div>
                <p className="hidden text-sm sm:block">
                  <span className="font-bold">{d.highF}°</span> /{" "}
                  <span className="text-slate-500">{d.lowF}°</span>
                </p>
                <span className={`rounded-full px-2 py-1 text-xs font-bold ${confidence.className}`}>
                  {confidence.label}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-slate-100 pt-2">
                <p className="font-black">
                  {d.rank && (
                    <span role="img" aria-label={`Best day number ${d.rank}`}>
                      {MEDALS[d.rank - 1]}{" "}
                    </span>
                  )}
                  {d.worstRank && (
                    <span role="img" aria-label="One of the 3 worst days">
                      👎{" "}
                    </span>
                  )}
                  Ski score {d.score}
                  <span className="ml-2 text-sm font-bold text-slate-600">{d.verdict}</span>
                </p>
                <Factors day={d} />
              </div>
            </li>
          );
        })}
      </ol>

      <section className="rounded-3xl bg-white p-5 text-slate-700 shadow-md ring-1 ring-slate-200">
        <h2 className="mb-2 text-lg font-black">🧮 How do we pick the best and worst days?</h2>
        <p>
          Every day starts with 45 points. Fresh snow, sun, and nice cold air add points. Rain, melting, strong wind,
          and super cold air take points away. Days far away lose a few points because we&apos;re less sure. The 3
          highest scores win!
        </p>
        <p className="mt-2">
          The 3 worst days 👎 have the worst weather. We don&apos;t count being far away, because that isn&apos;t the
          day&apos;s fault!
        </p>
        <p className="mt-2">
          We only look at the weather. We don&apos;t know if the mountain is open or busy, so check with the resort
          before you go.
        </p>
      </section>

      <section className="rounded-3xl bg-white p-5 text-slate-700 shadow-md ring-1 ring-slate-200">
        <h2 className="mb-2 text-lg font-black">🤔 Why does it say &ldquo;maybe&rdquo;?</h2>
        <p>
          Weather computers are really good at guessing the next few days, but the further ahead
          they look, the harder it gets. It&apos;s like guessing what you&apos;ll eat for lunch
          tomorrow versus two weeks from now! Check back each day as the forecast gets clearer.
        </p>
      </section>
    </article>
  );
}

function Pill({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-full bg-white/20 px-3 py-1 text-sm font-bold backdrop-blur">
      {children}
    </span>
  );
}
