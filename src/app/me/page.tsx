import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { DateLabel } from "@/components/ConditionsBits";
import { LogDayForm } from "@/components/kids/LogDayForm";
import { BadgeGrid, SeasonTotals } from "@/components/kids/SeasonStatsView";
import { getResort, resorts } from "@/data/resorts";
import { getKid, todayEastern } from "@/lib/family";
import { MOODS, computeStats, listDays, moodEmoji, seasonFor } from "@/lib/stats";
import { deleteSkiDay, kidLogout } from "../kids/actions";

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

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-3xl bg-white p-5 shadow-md ring-1 ring-slate-200">
          <h2 className="mb-4 text-2xl font-black">📝 Log a ski day</h2>
          <LogDayForm
            resorts={resorts.map(({ slug, shortName, emoji }) => ({ slug, shortName, emoji }))}
            moods={MOODS}
            today={today}
          />
        </section>

        <div className="space-y-6">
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
        </div>
      </div>

      <section className="rounded-3xl bg-white p-5 shadow-md ring-1 ring-slate-200">
        <h2 className="mb-4 text-2xl font-black">🗓️ My ski days</h2>
        {days.length === 0 ? (
          <p className="text-slate-600">No ski days yet this season. Go make some tracks! ⛷️</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {days.map((d) => {
              const r = getResort(d.resort_slug);
              return (
                <li key={d.id} className="flex items-center gap-3 py-3">
                  <span className="text-3xl">{r?.emoji}</span>
                  <div className="flex-1">
                    <p className="font-black">
                      {r?.shortName} · {d.runs} run{d.runs === 1 ? "" : "s"} {moodEmoji(d.mood)}
                    </p>
                    <p className="text-sm text-slate-500">
                      <DateLabel date={d.day} />
                      {d.favorite_trail && ` · ⭐ ${d.favorite_trail}`}
                    </p>
                  </div>
                  <form action={deleteSkiDay}>
                    <input type="hidden" name="id" value={d.id} />
                    <button className="rounded-lg px-2 py-1 text-sm text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label="Delete this day">
                      🗑️
                    </button>
                  </form>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
