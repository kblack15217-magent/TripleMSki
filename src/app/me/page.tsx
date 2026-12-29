import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { KidLog, type DayRow } from "@/components/kids/KidLog";
import { BadgeGrid, SeasonTotals } from "@/components/kids/SeasonStatsView";
import { getResort, resorts } from "@/data/resorts";
import { dayName, shortDate } from "@/lib/conditions";
import { getKid, todayEastern } from "@/lib/family";
import { MOODS, computeStats, listDays, moodEmoji, seasonFor } from "@/lib/stats";
import { deleteSkiDay, kidLogout, logSkiDay, updateSkiDay, updateSkiDayNote } from "../kids/actions";

export const metadata: Metadata = { title: "My ski days" };

export default function MePage() {
  return (
    <Suspense fallback={<p className="py-10 text-center text-slate-500">Loading your stats…</p>}>
      <KidDashboard />
    </Suspense>
  );
}

async function KidDashboard() {
  const kid = await getKid();
  if (!kid) redirect("/kids");

  const today = todayEastern();
  const season = seasonFor(today);
  const days = await listDays(kid.id, season.start, season.end);
  const stats = computeStats(days, season.label);

  const rows: DayRow[] = days.map((d) => {
    const r = getResort(d.resort_slug);
    return {
      ...d,
      dayLabel: `${dayName(d.day)} ${shortDate(d.day)}`,
      resortName: r?.shortName ?? d.resort_slug,
      resortEmoji: r?.emoji ?? "⛷️",
      moodEmoji: moodEmoji(d.mood),
    };
  });

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between rounded-3xl bg-gradient-to-r from-sky-500 to-indigo-500 p-5 text-white shadow-lg">
        <div className="flex items-center gap-4">
          <span className="text-6xl">{kid.avatar}</span>
          <div>
            <h1 className="text-3xl font-black">Hi, {kid.nickname}!</h1>
            <p className="opacity-90">Season {stats.season}</p>
          </div>
        </div>
        <form action={kidLogout}>
          <button className="rounded-xl bg-white/20 px-3 py-2 text-sm font-bold hover:bg-white/30">Log out</button>
        </form>
      </header>

      <KidLog
        resorts={resorts.map(({ slug, shortName, emoji }) => ({ slug, shortName, emoji }))}
        moods={MOODS}
        today={today}
        days={rows}
        actions={{ log: logSkiDay, update: updateSkiDay, updateNote: updateSkiDayNote, remove: deleteSkiDay }}
        sidebar={
          <>
            <section className="rounded-3xl bg-white p-5 shadow-md ring-1 ring-slate-200">
              <h2 className="mb-4 text-2xl font-black">📊 My season</h2>
              <SeasonTotals stats={stats} />
              {stats.favoriteResort && (
                <p className="mt-3 text-center font-bold text-slate-600">
                  ❤️ Favorite mountain: {stats.favoriteResort}
                </p>
              )}
            </section>
            <section className="rounded-3xl bg-white p-5 shadow-md ring-1 ring-slate-200">
              <h2 className="mb-4 text-2xl font-black">🏅 My badges</h2>
              <BadgeGrid stats={stats} />
            </section>
          </>
        }
      />
    </div>
  );
}
