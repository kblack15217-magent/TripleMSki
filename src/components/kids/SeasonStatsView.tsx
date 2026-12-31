import Link from "next/link";
import { feetPerRun, getResort } from "@/data/resorts";
import type { SeasonStats } from "@/lib/stats";

/** Season totals card, the same for kids and grown-ups. */
export function SeasonCard({ stats, title = "My season" }: { stats: SeasonStats; title?: string }) {
  return (
    <section className="rounded-3xl bg-white p-5 shadow-md ring-1 ring-slate-200">
      <h2 className="mb-4 text-2xl font-black">📊 {title}</h2>
      <SeasonTotals stats={stats} />
      <MountainTotals stats={stats} />
      {stats.favoriteResort && (
        <p className="mt-3 text-center font-bold text-slate-600">❤️ Favorite mountain: {stats.favoriteResort}</p>
      )}
    </section>
  );
}

/** Runs, days, and vertical feet at each mountain skied this season. */
function MountainTotals({ stats }: { stats: SeasonStats }) {
  if (stats.byResort.length === 0) return null;
  return (
    <div className="mt-3 space-y-2">
      <div className="rounded-2xl bg-indigo-50 p-3 text-center">
        <p className="text-3xl font-black tabular-nums">📏 {stats.verticalFt.toLocaleString("en-US")}</p>
        <p className="text-xs font-bold uppercase text-slate-600">Vertical feet</p>
        <p className="text-sm text-slate-600">About how far down you skied</p>
      </div>
      <ul className="space-y-2">
        {stats.byResort.map((at) => {
          const resort = getResort(at.slug);
          return (
            <li key={at.slug} className="flex items-center gap-3 rounded-2xl bg-slate-50 px-3 py-2">
              <span className="text-2xl">{resort?.emoji}</span>
              <div className="min-w-0 flex-1">
                <p className="font-black">{at.name}</p>
                <p className="text-sm text-slate-600">
                  {at.runs} {at.runs === 1 ? "run" : "runs"} · {at.days} {at.days === 1 ? "day" : "days"}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="font-black tabular-nums">{at.verticalFt.toLocaleString("en-US")} ft</p>
                {resort && <p className="text-sm text-slate-600">{feetPerRun(resort)} ft a run</p>}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function BadgeCard({
  stats,
  title = "My badges",
  href,
}: {
  stats: SeasonStats;
  title?: string;
  /** Where to see the badges on their own page. */
  href: string;
}) {
  return (
    <section className="rounded-3xl bg-white p-5 shadow-md ring-1 ring-slate-200">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3">
        <h2 className="text-2xl font-black">🏅 {title}</h2>
        <Link href={href} className="inline-block py-3 font-bold text-sky-700 underline underline-offset-4">
          Badges page →
        </Link>
      </div>
      <BadgeGrid stats={stats} />
    </section>
  );
}

export function SeasonTotals({ stats }: { stats: SeasonStats }) {
  return (
    <div className="grid grid-cols-3 gap-3 text-center">
      <Total icon="⛷️" value={stats.totalRuns} label="Runs" />
      <Total icon="📅" value={stats.skiDays} label="Ski days" />
      <Total icon="💪" value={stats.biggestDay} label="Best day" />
    </div>
  );
}

function Total({ icon, value, label }: { icon: string; value: number; label: string }) {
  return (
    <div className="rounded-2xl bg-sky-50 p-3">
      <p className="text-2xl">{icon}</p>
      <p className="text-3xl font-black tabular-nums">{value}</p>
      <p className="text-xs font-bold uppercase text-slate-500">{label}</p>
    </div>
  );
}

export function BadgeGrid({ stats }: { stats: SeasonStats }) {
  return (
    <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5">
      {stats.badges.map((b) => (
        <li
          key={b.id}
          title={b.description}
          className={`rounded-2xl p-3 text-center ${b.earned ? "bg-amber-50 ring-2 ring-amber-300" : "bg-slate-50 opacity-50 grayscale"}`}
        >
          <p className="text-4xl">{b.earned ? b.emoji : "🔒"}</p>
          <p className="mt-1 text-xs font-black">{b.name}</p>
          <p className="text-[10px] leading-tight text-slate-500">{b.description}</p>
        </li>
      ))}
    </ul>
  );
}
