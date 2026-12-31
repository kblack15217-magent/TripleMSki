import Link from "next/link";
import { feetPerRun, type Resort } from "@/data/resorts";
import { assessConditions, describeWeather, getTrailStatus } from "@/lib/conditions";
import { buildOutlook } from "@/lib/outlook";
import { getResortWeather } from "@/lib/weather";
import { HistoryStrip, Stars, TrailCount } from "./ConditionsBits";
import { OutlookBrief } from "./OutlookBits";

export async function ResortCard({ resort }: { resort: Resort }) {
  const weather = await getResortWeather(resort.latitude, resort.longitude);
  const trails = getTrailStatus(resort.slug, weather.today);
  const assessment = assessConditions(weather, trails);
  const now = describeWeather(weather.current.weatherCode, weather.current.isDay);

  return (
    <article className="flex flex-col overflow-hidden rounded-3xl bg-white shadow-lg ring-1 ring-slate-200">
      <Link
        href={`/resorts/${resort.slug}`}
        className={`${resort.accent.bg} flex items-center justify-between px-5 py-4 text-white`}
      >
        <div>
          <h2 className="text-2xl font-extrabold">
            {resort.emoji} {resort.shortName}
          </h2>
          <p className="text-sm opacity-90">{resort.location}</p>
        </div>
        <div className="text-right">
          <p className="text-4xl" title={now.label}>
            {now.icon}
          </p>
          <p className="text-xl font-bold">{weather.current.tempF}°F</p>
        </div>
      </Link>

      <div className="flex flex-1 flex-col gap-5 p-5">
        <TrailCount trails={trails} reportUrl={resort.links.terrainStatus} />

        <section aria-label="Vertical feet per run">
          <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">Vertical feet</p>
          <p className="mt-1 text-2xl font-extrabold">📏 {feetPerRun(resort)} ft a run</p>
          <p className="text-sm text-slate-700">About how far down you go on the 3 biggest runs</p>
        </section>

        <section aria-label="How's the snow?">
          <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            How&apos;s the snow?
          </p>
          <p className="mt-1 text-2xl font-extrabold">
            {assessment.emoji} {assessment.headline}
          </p>
          <Stars count={assessment.stars} />
          <p className="mt-1 text-slate-700">{assessment.message}</p>
          {assessment.tips.length > 0 && (
            <ul className="mt-2 space-y-1 text-sm text-slate-700">
              {assessment.tips.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          )}
        </section>

        <OutlookBrief outlook={buildOutlook(weather)} slug={resort.slug} name={resort.shortName} />

        <section aria-label="Last 5 days">
          <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">
            Last 5 days
          </p>
          <HistoryStrip days={weather.past} />
        </section>

        <nav className="mt-auto grid grid-cols-2 gap-2 text-center font-bold">
          <Link
            href={`/resorts/${resort.slug}`}
            className="rounded-2xl bg-slate-100 px-2 py-3 hover:bg-slate-200"
          >
            📋
            <br />
            Details
          </Link>
          <a
            href={resort.links.cams}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-2xl bg-slate-100 px-2 py-3 hover:bg-slate-200"
          >
            🎥
            <br />
            Ski Cams ↗
          </a>
        </nav>
      </div>
    </article>
  );
}
