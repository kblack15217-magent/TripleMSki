import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { KidLog, type DayRow } from "@/components/kids/KidLog";
import { SkiGear } from "@/components/kids/SkiGear";
import { BadgeCard, SeasonCard } from "@/components/kids/SeasonStatsView";
import { getResort, resorts } from "@/data/resorts";
import { dayName, shortDate } from "@/lib/conditions";
import { getKid, getParent, todayEastern } from "@/lib/family";
import { listSkis } from "@/lib/gear";
import { MOODS, computeStats, listDays, moodEmoji, seasonFor } from "@/lib/stats";
import {
  addKidSki,
  deleteSkiDay,
  kidLogout,
  logSkiDay,
  removeKidSki,
  renameKidSki,
  setKidDefaultSki,
  updateSkiDay,
  updateSkiDayNote,
} from "../kids/actions";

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
  if (!kid) {
    // "My Stats" is for whoever is logged in: grown-ups go to their own stats, everyone else logs in.
    const parent = await getParent();
    redirect(parent ? (parent.family ? "/parent/ski" : "/parent") : "/kids");
  }

  const today = todayEastern();
  const season = seasonFor(today);
  const [days, skis] = await Promise.all([
    listDays(kid.id, season.start, season.end),
    listSkis(kid.id),
  ]);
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
        skis={skis}
        actions={{ log: logSkiDay, update: updateSkiDay, updateNote: updateSkiDayNote, remove: deleteSkiDay }}
        stats={<SeasonCard stats={stats} />}
        badges={<BadgeCard stats={stats} href="/badges" />}
      />

      <SkiGear
        skis={skis}
        actions={{ add: addKidSki, rename: renameKidSki, setDefault: setKidDefaultSki, remove: removeKidSki }}
      />
    </div>
  );
}
