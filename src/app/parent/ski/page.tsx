import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { KidLog, type DayRow } from "@/components/kids/KidLog";
import { BadgeGrid, SeasonTotals } from "@/components/kids/SeasonStatsView";
import { getResort, resorts } from "@/data/resorts";
import { dayName, shortDate } from "@/lib/conditions";
import { AVATARS, getParentSkier, todayEastern } from "@/lib/family";
import { MOODS, computeStats, listDays, moodEmoji, seasonFor } from "@/lib/stats";
import { deleteParentDay, logParentDay, updateParentDay, updateParentDayNote, updateParentProfile } from "../ski-actions";

export const metadata: Metadata = { title: "My ski days (grown-up)" };

export default function ParentSkiPage({ searchParams }: PageProps<"/parent/ski">) {
  return (
    <Suspense fallback={<p className="py-10 text-center text-slate-500">Loading…</p>}>
      <ParentSki searchParams={searchParams} />
    </Suspense>
  );
}

async function ParentSki({ searchParams }: { searchParams: PageProps<"/parent/ski">["searchParams"] }) {
  const skier = await getParentSkier();
  if (!skier) redirect("/parent");
  const { error } = await searchParams;

  const today = todayEastern();
  const season = seasonFor(today);
  const days = await listDays(skier.id, season.start, season.end);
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
  const avatarChoices = ["🏔️", ...AVATARS];

  return (
    <div className="space-y-6">
      <Link href="/parent" className="font-bold text-sky-700">
        ← Grown-ups
      </Link>

      <header className="rounded-3xl bg-gradient-to-r from-indigo-500 to-violet-500 p-5 text-white shadow-lg">
        <div className="flex items-center gap-4">
          <span className="text-6xl">{skier.avatar}</span>
          <div>
            <h1 className="text-3xl font-black">{skier.nickname}&apos;s ski days</h1>
            <p className="opacity-90">Season {stats.season}</p>
          </div>
        </div>
        <details className="mt-3">
          <summary className="cursor-pointer text-sm font-bold opacity-90">Change my name or avatar</summary>
          {error && (
            <p className="mt-2 rounded-xl bg-white/90 p-2 text-sm font-bold text-rose-700">
              {error === "taken" ? "Someone in your family already uses that name." : "Pick a name and an avatar."}
            </p>
          )}
          <form action={updateParentProfile} className="mt-3 space-y-3 rounded-2xl bg-white/15 p-3">
            <input
              name="nickname"
              defaultValue={skier.nickname}
              required
              maxLength={24}
              className="w-full rounded-xl px-3 py-2 text-lg text-slate-900"
            />
            <div className="grid grid-cols-9 gap-1">
              {avatarChoices.map((a) => (
                <label key={a} className="cursor-pointer">
                  <input type="radio" name="avatar" value={a} defaultChecked={a === skier.avatar} className="peer sr-only" />
                  <span className="block rounded-lg p-1 text-center text-2xl ring-2 ring-transparent peer-checked:bg-white/30 peer-checked:ring-white">
                    {a}
                  </span>
                </label>
              ))}
            </div>
            <button className="rounded-xl bg-white px-4 py-2 font-bold text-indigo-700">Save</button>
          </form>
        </details>
      </header>

      <KidLog
        resorts={resorts.map(({ slug, shortName, emoji }) => ({ slug, shortName, emoji }))}
        moods={MOODS}
        today={today}
        days={rows}
        actions={{ log: logParentDay, update: updateParentDay, updateNote: updateParentDayNote, remove: deleteParentDay }}
        emptyText="No ski days yet this season. Time to keep up with the kids! ⛷️"
        sidebar={
          <>
            <section className="rounded-3xl bg-white p-5 shadow-md ring-1 ring-slate-200">
              <h2 className="mb-4 text-2xl font-black">📊 My season</h2>
              <SeasonTotals stats={stats} />
              {stats.favoriteResort && (
                <p className="mt-3 text-center font-bold text-slate-600">❤️ Favorite mountain: {stats.favoriteResort}</p>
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
