import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getResort, resorts } from "@/data/resorts";
import { getFamilyStats, getViewer, type FamilyMember } from "@/lib/leaderboard";

export const metadata: Metadata = { title: "Family leaderboard" };

const earned = (m: FamilyMember) => m.stats.badges.filter((b) => b.earned);

const SORTS = [
  { key: "runs", icon: "⛷️", label: "Runs", one: "run", many: "runs", value: (m: FamilyMember) => m.stats.totalRuns },
  { key: "vertical", icon: "📏", label: "Vertical feet", one: "foot", many: "feet", value: (m: FamilyMember) => m.stats.verticalFt },
  { key: "days", icon: "📅", label: "Ski days", one: "day", many: "days", value: (m: FamilyMember) => m.stats.skiDays },
  { key: "best", icon: "💪", label: "Best day", one: "run", many: "runs", value: (m: FamilyMember) => m.stats.biggestDay },
  { key: "badges", icon: "🏅", label: "Badges", one: "badge", many: "badges", value: (m: FamilyMember) => earned(m).length },
];

/** Ranking by runs also shows vertical feet, and the other way around. */
function otherStat(key: string, m: FamilyMember): string | null {
  if (key === "runs") return `📏 ${m.stats.verticalFt.toLocaleString("en-US")} ft`;
  if (key === "vertical") return `${m.stats.totalRuns} ${m.stats.totalRuns === 1 ? "run" : "runs"}`;
  return null;
}

/** Badges are earned across the whole season, so they can't be ranked at a single mountain. */
const MOUNTAIN_SORTS = SORTS.filter((s) => s.key !== "badges");

function boardUrl(mountain: string | null, by: string) {
  return `/family?${new URLSearchParams({ ...(mountain && { mountain }), by })}`;
}

const MEDALS = ["🥇", "🥈", "🥉"];

export default function FamilyPage({ searchParams }: PageProps<"/family">) {
  return (
    <Suspense fallback={<p className="py-10 text-center text-slate-500">Loading your family…</p>}>
      <FamilyBoard searchParams={searchParams} />
    </Suspense>
  );
}

async function FamilyBoard({ searchParams }: { searchParams: PageProps<"/family">["searchParams"] }) {
  const viewer = await getViewer();
  if (viewer === null || viewer === "no-family") return <SignInFirst needsFamily={viewer === "no-family"} />;

  const params = await searchParams;
  const resort = typeof params.mountain === "string" ? (getResort(params.mountain) ?? null) : null;
  const slug = resort?.slug ?? null;
  const sorts = resort ? MOUNTAIN_SORTS : SORTS;
  const sort = sorts.find((s) => s.key === params.by) ?? sorts[0];
  const { members, total } = await getFamilyStats(viewer.familyId, slug);
  const ranked = [...members].sort((a, b) => sort.value(b) - sort.value(a));
  const top = ranked.length > 0 ? sort.value(ranked[0]) : 0;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="flex items-center gap-4 rounded-3xl bg-gradient-to-r from-amber-500 to-orange-600 p-5 text-white shadow-lg">
        <span className="text-6xl">🏆</span>
        <div className="min-w-0">
          <h1 className="break-words text-3xl font-black">{viewer.familyName}</h1>
          <p className="font-bold">Season {total.season}</p>
        </div>
      </header>

      <nav aria-label="Pick a mountain" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[{ slug: null, emoji: "🏆", shortName: "All mountains" }, ...resorts].map((r) => (
          <Link
            key={r.shortName}
            href={boardUrl(r.slug, sort.key)}
            replace
            scroll={false}
            aria-current={r.slug === slug ? "true" : undefined}
            className={`rounded-2xl px-2 py-3 text-center font-bold shadow-sm ring-2 ${
              r.slug === slug ? "bg-indigo-600 text-white ring-indigo-600" : "bg-white ring-slate-200 hover:bg-sky-50"
            }`}
          >
            <span className="block text-3xl">{r.emoji}</span>
            {r.shortName}
          </Link>
        ))}
      </nav>

      <section className="rounded-3xl bg-white p-5 shadow-md ring-1 ring-slate-200">
        <h2 className="mb-4 text-2xl font-black">
          🤝 All together{resort && ` at ${resort.shortName}`}
        </h2>
        <div className="grid grid-cols-2 gap-3 text-center sm:grid-cols-4">
          <Total icon="⛷️" value={total.totalRuns} label="Runs" />
          <Total icon="📏" value={total.verticalFt} label="Vertical feet" />
          <Total icon="📅" value={total.skiDays} label="Days out" />
          {resort ? (
            <Total icon="💪" value={Math.max(0, ...members.map((m) => m.stats.biggestDay))} label="Best day" />
          ) : (
            <Total icon="🏅" value={members.reduce((n, m) => n + earned(m).length, 0)} label="Badges" />
          )}
        </div>
        {!resort && (
          <ul className="mt-4 space-y-2">
            {resorts.map((r) => {
              const at = total.byResort.find((b) => b.slug === r.slug);
              const runs = at?.runs ?? 0;
              const days = at?.days ?? 0;
              return (
                <li key={r.slug} className="flex items-center gap-3 rounded-2xl bg-slate-50 px-3 py-2 font-bold">
                  <span className="text-2xl">{r.emoji}</span>
                  <span className="min-w-0 flex-1">
                    {r.shortName}
                    {r.shortName === total.favoriteResort && (
                      <span role="img" aria-label="Favorite mountain" title="Favorite mountain">
                        {" "}
                        ❤️
                      </span>
                    )}
                  </span>
                  <span className="shrink-0 text-right text-sm text-slate-600">
                    <span className="block">
                      {runs} {runs === 1 ? "run" : "runs"} · {days} {days === 1 ? "day" : "days"}
                    </span>
                    <span className="block">📏 {(at?.verticalFt ?? 0).toLocaleString("en-US")} ft</span>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="rounded-3xl bg-white p-5 shadow-md ring-1 ring-slate-200">
        <h2 className="mb-4 text-2xl font-black">🏁 {resort ? `${resort.shortName} leaderboard` : "Leaderboard"}</h2>
        <nav aria-label="Rank by" className={`mb-4 grid gap-2 ${resort ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-3 sm:grid-cols-5"}`}>
          {sorts.map((s) => (
            <Link
              key={s.key}
              href={boardUrl(slug, s.key)}
              replace
              scroll={false}
              aria-current={s.key === sort.key ? "true" : undefined}
              className={`rounded-2xl px-1 py-3 text-center text-xs font-bold ring-2 sm:text-sm ${
                s.key === sort.key ? "bg-sky-600 text-white ring-sky-600" : "bg-white ring-slate-200 hover:bg-sky-50"
              }`}
            >
              <span className="block text-2xl">{s.icon}</span>
              {s.label}
            </Link>
          ))}
        </nav>

        {members.length === 0 && <p className="text-slate-600">No skiers yet! A grown-up can add kids.</p>}
        {members.length > 0 && top === 0 && (
          <p className="mb-3 font-bold text-slate-600">{resort ? `Nobody has skied ${resort.shortName} yet` : "Nobody is on the board yet"}. Who will be first? ⛷️</p>
        )}
        <ol className="space-y-3">
          {ranked.map((m) => {
            const value = sort.value(m);
            // Ties share a place: 1, 1, 3.
            const place = ranked.filter((o) => sort.value(o) > value).length + 1;
            const other = otherStat(sort.key, m);
            const isYou = m.id === viewer.skierId;
            return (
              <li
                key={m.id}
                className={`rounded-2xl p-3 ${isYou ? "bg-amber-50 ring-2 ring-amber-300" : "bg-slate-50"}`}
              >
                <div className="flex items-center gap-3">
                  <span className="w-9 shrink-0 text-center text-3xl font-black text-slate-500">
                    {value === 0 ? "–" : (MEDALS[place - 1] ?? place)}
                    {value > 0 && place <= 3 && <span className="sr-only">Place {place}</span>}
                  </span>
                  <span className="text-4xl">{m.avatar}</span>
                  <p className="min-w-0 flex-1 break-words text-lg font-black">
                    {m.nickname}
                    {isYou && (
                      <span className="ml-2 inline-block rounded-full bg-amber-300 px-2 py-0.5 text-xs font-black">You</span>
                    )}
                  </p>
                  <p className="shrink-0 text-right">
                    <span className="block text-2xl font-black tabular-nums sm:text-3xl">{value.toLocaleString("en-US")}</span>
                    <span className="block text-xs font-bold text-slate-500">{value === 1 ? sort.one : sort.many}</span>
                    {other && <span className="block text-sm font-bold text-slate-600">{other}</span>}
                  </p>
                </div>
                <div className="mt-2 h-3 overflow-hidden rounded-full bg-slate-200" aria-hidden>
                  <div
                    className="h-full rounded-full bg-sky-500"
                    style={{ width: top > 0 ? `${(value / top) * 100}%` : 0 }}
                  />
                </div>
                {!resort && m.stats.byResort.length > 0 && (
                  <p className="mt-2 flex flex-wrap gap-x-4 text-sm font-bold text-slate-600">
                    {m.stats.byResort.map((b) => (
                      <span key={b.slug}>
                        <span role="img" aria-label={b.name}>
                          {getResort(b.slug)?.emoji}
                        </span>{" "}
                        {sort.key === "vertical"
                          ? `${b.verticalFt.toLocaleString("en-US")} ft`
                          : `${b.runs} ${b.runs === 1 ? "run" : "runs"}`}
                      </span>
                    ))}
                  </p>
                )}
                {!resort && earned(m).length > 0 && (
                  <ul className="mt-2 flex flex-wrap gap-1 text-2xl">
                    {earned(m).map((b) => (
                      <li key={b.id} title={b.name}>
                        <span role="img" aria-label={b.name}>
                          {b.emoji}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}

function Total({ icon, value, label }: { icon: string; value: number; label: string }) {
  return (
    <div className="rounded-2xl bg-sky-50 p-3">
      <p className="text-2xl">{icon}</p>
      <p className="text-3xl font-black tabular-nums">{value.toLocaleString("en-US")}</p>
      <p className="text-xs font-bold uppercase text-slate-500">{label}</p>
    </div>
  );
}

function SignInFirst({ needsFamily }: { needsFamily: boolean }) {
  return (
    <div className="mx-auto max-w-2xl rounded-3xl bg-white p-8 text-center shadow-lg ring-1 ring-slate-200">
      <p className="mb-4 text-6xl">🏆</p>
      <h1 className="mb-2 text-3xl font-black">Family leaderboard</h1>
      <p className="mb-6 text-lg text-slate-600">
        {needsFamily ? "Start or join a family first." : "Log in to see how your family is doing!"}
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        {!needsFamily && (
          <Link href="/kids" className="rounded-2xl bg-emerald-600 px-6 py-4 text-xl font-black text-white">
            🎿 I&apos;m a kid
          </Link>
        )}
        <Link href="/parent" className="rounded-2xl bg-indigo-600 px-6 py-4 text-xl font-black text-white">
          {needsFamily ? "Set up my family" : "I'm a grown-up"}
        </Link>
      </div>
    </div>
  );
}
