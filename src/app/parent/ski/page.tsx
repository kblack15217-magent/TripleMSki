import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { KidLog, LogLabel, type DayRow } from "@/components/kids/KidLog";
import { SkiGear } from "@/components/kids/SkiGear";
import { BadgeCard, SeasonCard } from "@/components/kids/SeasonStatsView";
import { getResort, resorts } from "@/data/resorts";
import { dayName, shortDate } from "@/lib/conditions";
import { groupByDay } from "@/lib/daygroups";
import { AVATARS, getParentSkier, listKids, todayEastern, type Kid } from "@/lib/family";
import { listSkis } from "@/lib/gear";
import { MOODS, computeStats, listDays, moodEmoji, seasonFor } from "@/lib/stats";
import {
  addParentSki,
  deleteParentDay,
  logParentDay,
  removeParentSki,
  renameParentSki,
  setParentDefaultSki,
  updateParentDay,
  updateParentDayNote,
  updateParentProfile,
} from "../ski-actions";

export const metadata: Metadata = { title: "My stats" };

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
  const { error, kid: kidId } = await searchParams;

  // Only this family's kids can be picked, so an unknown id just shows the parent's own stats.
  const kids = await listKids(skier.family_id);
  const kid = kids.find((k) => k.id === kidId);
  const picker = <SkierPicker me={skier} kids={kids} selectedId={kid?.id ?? skier.id} />;
  if (kid) {
    return (
      <div className="space-y-6">
        {picker}
        <KidStats kid={kid} />
      </div>
    );
  }

  const today = todayEastern();
  const season = seasonFor(today);
  const [days, skis] = await Promise.all([
    listDays(skier.id, season.start, season.end),
    listSkis(skier.id),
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
  const avatarChoices = ["🏔️", ...AVATARS];

  return (
    <div className="space-y-6">
      {picker}

      <header className="rounded-3xl bg-gradient-to-r from-indigo-500 to-violet-500 p-5 text-white shadow-lg">
        <div className="flex items-center gap-4">
          <span className="text-6xl">{skier.avatar}</span>
          <div>
            <h1 className="text-3xl font-black">Hi, {skier.nickname}!</h1>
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
        skis={skis}
        actions={{ log: logParentDay, update: updateParentDay, updateNote: updateParentDayNote, remove: deleteParentDay }}
        emptyText="No ski days yet this season. Time to keep up with the kids! ⛷️"
        stats={<SeasonCard stats={stats} />}
        badges={<BadgeCard stats={stats} />}
      />

      <SkiGear
        skis={skis}
        actions={{ add: addParentSki, rename: renameParentSki, setDefault: setParentDefaultSki, remove: removeParentSki }}
      />
    </div>
  );
}

function SkierPicker({
  me,
  kids,
  selectedId,
}: {
  me: { id: string; avatar: string };
  kids: Kid[];
  selectedId: string;
}) {
  const choices = [
    { id: me.id, avatar: me.avatar, label: "Me", href: "/parent/ski" },
    ...kids.map((k) => ({ id: k.id, avatar: k.avatar, label: k.nickname, href: `/parent/ski?kid=${k.id}` })),
  ];
  return (
    <div className="space-y-2">
      <nav aria-label="Whose stats" className="flex flex-wrap gap-2">
        {choices.map((c) => (
          <Link
            key={c.id}
            href={c.href}
            aria-current={c.id === selectedId ? "true" : undefined}
            className={`flex min-h-14 items-center gap-2 rounded-2xl px-4 py-2 text-lg font-bold shadow-sm ring-2 ${
              c.id === selectedId ? "bg-indigo-600 text-white ring-indigo-600" : "bg-white ring-slate-200 hover:bg-sky-50"
            }`}
          >
            <span className="text-3xl">{c.avatar}</span>
            <span className="break-words">{c.label}</span>
          </Link>
        ))}
      </nav>
      <p className="text-sm">
        <Link href="/kids" className="inline-block py-2 font-bold text-sky-700 underline underline-offset-4">
          Are you a kid? Log in with your PIN
        </Link>
      </p>
    </div>
  );
}

/** A kid's stats as seen by their parent. View only: kids log their own days, and their notes aren't shown. */
async function KidStats({ kid }: { kid: Kid }) {
  const season = seasonFor(todayEastern());
  const days = await listDays(kid.id, season.start, season.end);
  const stats = computeStats(days, season.label);

  return (
    <>
      <header className="flex items-center gap-4 rounded-3xl bg-gradient-to-r from-sky-500 to-indigo-500 p-5 text-white shadow-lg">
        <span className="text-6xl">{kid.avatar}</span>
        <div className="min-w-0">
          <h1 className="break-words text-3xl font-black">{kid.nickname}</h1>
          <p className="opacity-90">Season {stats.season}</p>
        </div>
      </header>
      <SeasonCard stats={stats} title="Season" />
      <BadgeCard stats={stats} title="Badges" />
      <section className="rounded-3xl bg-white p-5 shadow-md ring-1 ring-slate-200">
        <h2 className="mb-4 text-2xl font-black">🗓️ Ski days</h2>
        {days.length === 0 ? (
          <p className="text-slate-600">No ski days yet this season.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {groupByDay(days).map((group) => (
              <li key={group.day} className="py-3">
                <p className="font-bold text-slate-600">
                  {dayName(group.day)} {shortDate(group.day)}
                  {group.logs.length > 1 && ` · ${group.runs} runs in all`}
                </p>
                <ul>
                  {group.logs.map((d) => {
                    const r = getResort(d.resort_slug);
                    const extras = [d.first_chair && "🚡 First chair", d.favorite_trail && `⭐ ${d.favorite_trail}`, d.ski_name && `🎿 ${d.ski_name}`].filter(Boolean);
                    return (
                      <li key={d.id} className="flex items-center gap-3 py-2">
                        <span className="text-3xl">{r?.emoji ?? "⛷️"}</span>
                        <div className="min-w-0">
                          {d.label && <LogLabel text={d.label} />}
                          <p className="font-black">
                            {r?.shortName ?? d.resort_slug} · {d.runs} run{d.runs === 1 ? "" : "s"} {moodEmoji(d.mood)}
                          </p>
                          {extras.length > 0 && <p className="text-sm text-slate-600">{extras.join(" · ")}</p>}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
