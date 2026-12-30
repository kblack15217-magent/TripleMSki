import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SkierPicker } from "@/components/kids/SkierPicker";
import { getKid, getParentSkier, listKids, todayEastern } from "@/lib/family";
import { computeStats, listDays, seasonFor, type Badge } from "@/lib/stats";

export const metadata: Metadata = { title: "My badges" };

export default function BadgesPage({ searchParams }: PageProps<"/badges">) {
  return (
    <Suspense fallback={<p className="py-10 text-center text-slate-500">Loading badges…</p>}>
      <Badges searchParams={searchParams} />
    </Suspense>
  );
}

async function Badges({ searchParams }: { searchParams: PageProps<"/badges">["searchParams"] }) {
  // A signed-in kid only ever sees their own badges. Parents can switch to each of their kids.
  const kid = await getKid();
  if (kid) return <BadgeWall skier={kid} title="My badges" />;

  const parent = await getParentSkier();
  // My Stats sends everyone else to the right place to log in or start a family.
  if (!parent) redirect("/me");

  const { kid: kidId } = await searchParams;
  const kids = await listKids(parent.family_id);
  const picked = kids.find((k) => k.id === kidId);
  return (
    <div className="space-y-6">
      <SkierPicker page="/badges" me={parent} kids={kids} selectedId={picked?.id ?? parent.id} />
      <BadgeWall skier={picked ?? parent} title={picked ? `${picked.nickname}: badges` : "My badges"} />
    </div>
  );
}

async function BadgeWall({ skier, title }: { skier: { id: string; avatar: string }; title: string }) {
  const season = seasonFor(todayEastern());
  const { badges } = computeStats(await listDays(skier.id, season.start, season.end), season.label);
  const earned = badges.filter((b) => b.earned);
  const locked = badges.filter((b) => !b.earned);

  return (
    <div className="space-y-6">
      <header className="flex items-center gap-4 rounded-3xl bg-gradient-to-r from-orange-700 to-rose-700 p-5 text-white shadow-lg">
        <span className="text-6xl">{skier.avatar}</span>
        <div className="min-w-0">
          <h1 className="break-words text-3xl font-black">{title}</h1>
          <p className="text-lg font-bold">
            {earned.length} of {badges.length} unlocked · Season {season.label}
          </p>
        </div>
      </header>

      {earned.length > 0 && <BadgeSection heading="🎉 Unlocked" badges={earned} />}
      {locked.length > 0 && <BadgeSection heading="🔒 Still to get" badges={locked} />}
    </div>
  );
}

function BadgeSection({ heading, badges }: { heading: string; badges: Badge[] }) {
  return (
    <section>
      <h2 className="mb-3 text-2xl font-black">{heading}</h2>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {badges.map((b) => (
          <li
            key={b.id}
            className={`rounded-3xl p-4 text-center shadow-md ${
              b.earned ? "bg-amber-50 ring-4 ring-amber-300" : "bg-white ring-1 ring-slate-200"
            }`}
          >
            <p className={`text-6xl ${b.earned ? "" : "opacity-40 grayscale"}`} aria-hidden>
              {b.emoji}
            </p>
            <p className="mt-2 text-lg font-black">{b.name}</p>
            <p className="text-sm font-semibold text-slate-600">{b.description}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
