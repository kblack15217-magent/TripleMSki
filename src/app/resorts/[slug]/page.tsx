import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DateLabel, HistoryStrip, Stars, TrailCount } from "@/components/ConditionsBits";
import { feetPerRun, getResort, resorts } from "@/data/resorts";
import {
  assessConditions,
  dayName,
  describeWeather,
  getTrailStatus,
  timeOfDay,
} from "@/lib/conditions";
import { getResortWeather } from "@/lib/weather";

export function generateStaticParams() {
  return resorts.map((r) => ({ slug: r.slug }));
}

export async function generateMetadata({ params }: PageProps<"/resorts/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const resort = getResort(slug);
  return { title: resort ? `${resort.shortName} conditions` : "Resort not found" };
}

export default async function ResortPage({ params }: PageProps<"/resorts/[slug]">) {
  const { slug } = await params;
  const resort = getResort(slug);
  if (!resort) notFound();

  const weather = await getResortWeather(resort.latitude, resort.longitude);
  const trails = getTrailStatus(resort.slug, weather.today);
  const assessment = assessConditions(weather, trails);
  const now = describeWeather(weather.current.weatherCode, weather.current.isDay);

  return (
    <article className="space-y-6">
      <Link href="/" className="font-bold text-sky-700">
        ← All mountains
      </Link>

      <header className={`${resort.accent.bg} rounded-3xl p-6 text-white shadow-lg`}>
        <h1 className="text-3xl font-black sm:text-4xl">
          {resort.emoji} {resort.name}
        </h1>
        <p className="opacity-90">{resort.location}</p>
        <p className="mt-3 text-lg font-semibold">{resort.kidFact}</p>
        <p className="mt-2 text-sm opacity-90">
          Top of the mountain: {resort.summitFt.toLocaleString()} ft · Drop from top to bottom:{" "}
          {resort.verticalFt} ft
        </p>
      </header>

      <div className="grid gap-6 md:grid-cols-2">
        <Card title="Right now">
          <div className="flex items-center gap-4">
            <span className="text-6xl" title={now.label}>
              {now.icon}
            </span>
            <div>
              <p className="text-4xl font-black">{weather.current.tempF}°F</p>
              <p className="text-slate-600">
                {now.label} · feels like {weather.current.feelsLikeF}°
              </p>
              <p className="text-slate-600">💨 Wind {weather.current.windMph} mph</p>
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-500">Updated {timeOfDay(weather.observedAt)}</p>
        </Card>

        <Card title="Trails">
          <TrailCount trails={trails} reportUrl={resort.links.terrainStatus} large />
          {trails?.updatedOn && !trails.isCurrent && (
            <p className="mt-2 text-xs text-slate-500">Last entered: {trails.updatedOn}</p>
          )}
        </Card>
      </div>

      <Card title="How's the snow?">
        <p className="text-3xl font-black">
          {assessment.emoji} {assessment.headline}
        </p>
        <Stars count={assessment.stars} size="text-3xl" />
        <p className="mt-2 text-lg text-slate-700">{assessment.message}</p>
        {assessment.tips.length > 0 && (
          <ul className="mt-3 space-y-1 text-slate-700">
            {assessment.tips.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
        )}
        <p className="mt-4 text-xs text-slate-500">
          Our guess from weather models. The resort makes its own snow too, so check the{" "}
          <a href={resort.links.snowReport} target="_blank" rel="noopener noreferrer" className="underline">
            official snow report
          </a>
          .
        </p>
      </Card>

      <Card title="The last 5 days">
        <HistoryStrip days={weather.past} />
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <Stat label="New snow" value={`${assessment.history.snow5DaysIn}″`} icon="❄️" />
          <Stat label="Rain" value={`${assessment.history.rain5DaysIn}″`} icon="💧" />
          <Stat label="Warm days (40°+)" value={String(assessment.history.warmDays)} icon="☀️" />
        </div>
      </Card>

      <Card title="Coming up">
        <ul className="grid grid-cols-3 gap-2 text-center">
          {weather.forecast.slice(0, 3).map((d) => {
            const w = describeWeather(d.weatherCode);
            return (
              <li key={d.date} className="rounded-2xl bg-slate-50 p-3">
                <p className="font-bold">{dayName(d.date, "long")}</p>
                <p className="text-4xl">{w.icon}</p>
                <p className="text-sm">
                  {d.highF}° / <span className="text-slate-500">{d.lowF}°</span>
                </p>
                {d.snowIn >= 0.1 && <p className="font-bold text-sky-700">❄️ {d.snowIn}″</p>}
              </li>
            );
          })}
        </ul>
        <Link
          href={`/resorts/${resort.slug}/forecast`}
          className="mt-4 block rounded-2xl bg-sky-500 px-4 py-3 text-center text-lg font-bold text-white hover:bg-sky-600"
        >
          📅 See the 2-week snow forecast
        </Link>
      </Card>

      <Card title="Vertical feet">
        <p className="text-3xl font-black">📏 {feetPerRun(resort)} ft a run</p>
        <p className="mt-2 text-slate-700">That&apos;s the average drop of the 3 biggest runs:</p>
        <ol className="mt-2 space-y-1 font-bold">
          {resort.topRuns.map((run) => (
            <li key={run.name} className="flex justify-between gap-3 rounded-2xl bg-slate-50 px-3 py-2">
              <span>{run.name}</span>
              <span className="shrink-0">{run.dropFt} ft</span>
            </li>
          ))}
        </ol>
        <p className="mt-3 text-sm text-slate-600">
          We count this much for every run you log here. It&apos;s our best guess from maps, so shorter runs count a bit
          extra.
        </p>
      </Card>

      <Card title="From the resort">
        <ul className="grid gap-2 sm:grid-cols-2">
          <OfficialLink href={resort.links.cams} icon="🎥" label="Ski cams" />
          <OfficialLink href={resort.links.terrainStatus} icon="🚦" label="Lift & trail status" />
          <OfficialLink href={resort.links.snowReport} icon="❄️" label="Snow report" />
          <OfficialLink href={resort.links.trailMap} icon="🗺️" label="Trail map" />
        </ul>
      </Card>

      <p className="text-xs text-slate-500">
        Weather for <DateLabel date={weather.today} />.
      </p>
    </article>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl bg-white p-5 shadow-md ring-1 ring-slate-200">
      <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-slate-500">{title}</h2>
      {children}
    </section>
  );
}

function Stat({ label, value, icon }: { label: string; value: string; icon: string }) {
  return (
    <div className="rounded-2xl bg-slate-50 p-3">
      <p className="text-2xl">{icon}</p>
      <p className="text-xl font-black">{value}</p>
      <p className="text-xs text-slate-500">{label}</p>
    </div>
  );
}

function OfficialLink({ href, icon, label }: { href: string; icon: string; label: string }) {
  return (
    <li>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-3 rounded-2xl bg-slate-100 px-4 py-3 font-bold hover:bg-slate-200"
      >
        <span className="text-2xl">{icon}</span>
        {label} ↗
      </a>
    </li>
  );
}
