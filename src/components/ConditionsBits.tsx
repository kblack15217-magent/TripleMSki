import type { TrailStatus } from "@/lib/conditions";
import { dayName, describeWeather, shortDate } from "@/lib/conditions";
import type { DailyWeather } from "@/lib/weather";

export function Stars({ count, size = "text-2xl" }: { count: number; size?: string }) {
  return (
    <span className={`${size} tracking-tight text-amber-400`} role="img" aria-label={`${count} out of 5 stars`}>
      {"★".repeat(count)}
      <span className="text-slate-300">{"★".repeat(5 - count)}</span>
    </span>
  );
}

export function TrailCount({
  trails,
  reportUrl,
  large = false,
}: {
  trails: TrailStatus | null;
  reportUrl: string;
  large?: boolean;
}) {
  if (!trails || !trails.isCurrent || trails.trailsOpen === null) {
    return (
      <div>
        <p className={large ? "text-xl font-bold" : "text-lg font-bold"}>🚦 Trails open today</p>
        <a
          href={reportUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-1 inline-block font-semibold text-sky-700 underline underline-offset-4"
        >
          Check today&apos;s trail report ↗
        </a>
      </div>
    );
  }

  const pct = trails.trailsTotal > 0 ? Math.round((trails.trailsOpen / trails.trailsTotal) * 100) : 0;
  return (
    <div>
      <p className={large ? "text-xl font-bold" : "text-lg font-bold"}>
        🚦 <span className="text-3xl">{trails.trailsOpen}</span>
        <span className="text-slate-500"> of {trails.trailsTotal} trails open</span>
      </p>
      <div className="mt-2 h-4 w-full overflow-hidden rounded-full bg-slate-200" aria-hidden>
        <div className="h-full rounded-full bg-emerald-500" style={{ width: `${pct}%` }} />
      </div>
      {trails.liftsOpen !== null && (
        <p className="mt-1 text-sm text-slate-600">
          🚡 {trails.liftsOpen} of {trails.liftsTotal} lifts running
        </p>
      )}
    </div>
  );
}

/** A row of the past 5 days: icon, snow amount, high temp. */
export function HistoryStrip({ days }: { days: DailyWeather[] }) {
  return (
    <ol className="grid grid-cols-5 gap-2 text-center">
      {days.map((d) => {
        const w = describeWeather(d.weatherCode);
        return (
          <li key={d.date} className="rounded-2xl bg-slate-50 px-1 py-2">
            <p className="text-xs font-semibold text-slate-500">{dayName(d.date)}</p>
            <p className="text-2xl" title={w.label}>
              {w.icon}
            </p>
            <p className="text-sm font-bold text-sky-700">
              {d.snowIn >= 0.1 ? `${d.snowIn}″` : "—"}
            </p>
            <p className="text-xs text-slate-500">{d.highF}°</p>
          </li>
        );
      })}
    </ol>
  );
}

export function DateLabel({ date }: { date: string }) {
  return (
    <>
      {dayName(date)} <span className="text-slate-500">{shortDate(date)}</span>
    </>
  );
}
