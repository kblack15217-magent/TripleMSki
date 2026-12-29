import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { GoogleSignInButton, SignOutButton } from "@/components/auth/ParentAuthButtons";
import { BadgeGrid, SeasonTotals } from "@/components/kids/SeasonStatsView";
import { query } from "@/lib/db";
import { AVATARS, getParent, listKids, todayEastern, type Kid } from "@/lib/family";
import { computeStats, listDays, seasonFor } from "@/lib/stats";
import { addKid, createFamily, joinFamily, newKidCode, removeKid, resetKidPin } from "./actions";

export const metadata: Metadata = { title: "Grown-ups" };

const DONE_MESSAGES: Record<string, string> = {
  pin: "PIN updated. That kid will need the new PIN to log in.",
  removed: "Kid removed.",
  code: "New family code made. Kids' devices will need the new code.",
};

export default function ParentPage({ searchParams }: PageProps<"/parent">) {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <h1 className="text-3xl font-black">👨‍👩‍👧 Grown-ups</h1>
      <Suspense fallback={<p className="text-slate-500">Loading…</p>}>
        <ParentArea searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ParentArea({ searchParams }: { searchParams: PageProps<"/parent">["searchParams"] }) {
  const params = await searchParams;
  const error = typeof params.error === "string" ? params.error : null;
  const done = typeof params.done === "string" ? DONE_MESSAGES[params.done] : null;
  const parent = await getParent();

  if (!parent) {
    return (
      <Panel>
        <p className="mb-4 text-lg">
          Sign in to set up your kids&apos; profiles and see their ski stats. This area is invite-only.
        </p>
        {error && (
          <p className="mb-4 rounded-xl bg-rose-50 p-3 font-bold text-rose-700">
            {error === "not-allowed"
              ? "Sorry, that Google account isn't on the invite list."
              : "Something went wrong signing in. Please try again."}
          </p>
        )}
        <GoogleSignInButton />
      </Panel>
    );
  }

  const banner = (
    <>
      {error && <p className="rounded-xl bg-rose-50 p-3 font-bold text-rose-700">{error}</p>}
      {done && <p className="rounded-xl bg-emerald-50 p-3 font-bold text-emerald-700">{done}</p>}
    </>
  );

  if (!parent.family) {
    return (
      <>
        {banner}
        <div className="flex items-center justify-between">
          <p>Signed in as {parent.user.email}</p>
          <SignOutButton />
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <Panel title="Start a family">
            <form action={createFamily} className="space-y-3">
              <input name="name" required maxLength={60} placeholder="e.g. The Ski Squad" className={inputClass} />
              <button className={buttonClass}>Create family</button>
            </form>
          </Panel>
          <Panel title="Join your family">
            <p className="mb-3 text-sm text-slate-600">Already set up by your partner? Enter their invite code.</p>
            <form action={joinFamily} className="space-y-3">
              <input name="invite" required placeholder="Invite code" className={`${inputClass} uppercase`} />
              <button className={buttonClass}>Join family</button>
            </form>
          </Panel>
        </div>
      </>
    );
  }

  const { family } = parent;
  const kids = await listKids(family.id);
  const season = seasonFor(todayEastern());
  const grownUps = await query<{ id: string; nickname: string; avatar: string }>(
    "SELECT id, nickname, avatar FROM kids WHERE family_id = $1 AND parent_user_id IS NOT NULL ORDER BY created_at",
    [family.id],
  );

  return (
    <>
      {banner}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-lg">
          <span className="font-black">{family.name}</span>{" "}
          <span className="text-slate-500">· signed in as {parent.user.email}</span>
        </p>
        <SignOutButton />
      </div>

      <Link
        href="/parent/ski"
        className="flex items-center justify-between rounded-3xl bg-gradient-to-r from-indigo-500 to-violet-500 p-5 text-white shadow-lg hover:opacity-95"
      >
        <span>
          <span className="block text-2xl font-black">🎿 My ski days</span>
          <span className="opacity-90">Log your own runs and earn badges too</span>
        </span>
        <span className="text-3xl">→</span>
      </Link>

      <div className="grid gap-6 md:grid-cols-2">
        <Panel title="🔑 Family code for kids">
          <p className="text-4xl font-black tracking-[0.3em]">{family.kid_code}</p>
          <p className="mt-2 text-sm text-slate-600">
            On each kid&apos;s phone or tablet, open <strong>My Stats</strong> and type this code once. Then
            they pick their avatar and enter their PIN.
          </p>
          <form action={newKidCode} className="mt-3">
            <button className="text-sm font-bold text-sky-700 underline">Make a new code</button>
          </form>
        </Panel>
        <Panel title="💌 Invite your partner">
          <p className="font-mono text-lg font-bold">{family.invite_code}</p>
          <p className="mt-2 text-sm text-slate-600">
            They sign in with Google (their email must be on the invite list) and enter this code under
            &ldquo;Join your family&rdquo;.
          </p>
        </Panel>
      </div>

      {grownUps.map((g) => (
        <GrownUpPanel key={g.id} skier={g} season={season} />
      ))}

      {kids.map((kid) => (
        <KidPanel key={kid.id} kid={kid} season={season} />
      ))}

      <Panel title="➕ Add a kid">
        <form action={addKid} className="space-y-4">
          <label className="block">
            <span className="font-bold">Nickname</span>
            <input name="nickname" required maxLength={24} placeholder="e.g. Speedy" className={inputClass} />
            <span className="text-xs text-slate-500">A nickname is best; no need for real names.</span>
          </label>
          <fieldset>
            <legend className="font-bold">Avatar</legend>
            <div className="mt-2 grid grid-cols-8 gap-2">
              {AVATARS.map((a, i) => (
                <label key={a} className="cursor-pointer">
                  <input type="radio" name="avatar" value={a} defaultChecked={i === 0} className="peer sr-only" />
                  <span className="block rounded-xl bg-slate-50 p-2 text-center text-3xl ring-2 ring-transparent peer-checked:bg-sky-50 peer-checked:ring-sky-400">
                    {a}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <label className="block">
            <span className="font-bold">4-number PIN</span>
            <input
              name="pin"
              required
              inputMode="numeric"
              pattern="\d{4}"
              maxLength={4}
              autoComplete="off"
              className={`${inputClass} w-32 tracking-[0.5em]`}
            />
          </label>
          <button className={buttonClass}>Add kid</button>
        </form>
      </Panel>
    </>
  );
}

async function GrownUpPanel({
  skier,
  season,
}: {
  skier: { id: string; nickname: string; avatar: string };
  season: ReturnType<typeof seasonFor>;
}) {
  const days = await listDays(skier.id, season.start, season.end);
  const stats = computeStats(days, season.label);
  return (
    <Panel>
      <div className="mb-4 flex items-center gap-3">
        <span className="text-5xl">{skier.avatar}</span>
        <div>
          <h2 className="text-2xl font-black">{skier.nickname}</h2>
          <p className="text-sm text-slate-500">Grown-up · Season {stats.season}</p>
        </div>
      </div>
      <SeasonTotals stats={stats} />
    </Panel>
  );
}

async function KidPanel({ kid, season }: { kid: Kid; season: ReturnType<typeof seasonFor> }) {
  const days = await listDays(kid.id, season.start, season.end);
  const stats = computeStats(days, season.label);

  return (
    <Panel>
      <div className="mb-4 flex items-center gap-3">
        <span className="text-5xl">{kid.avatar}</span>
        <div>
          <h2 className="text-2xl font-black">{kid.nickname}</h2>
          <p className="text-sm text-slate-500">
            Season {stats.season}
            {kid.locked && " · 🔒 locked for a few minutes after wrong PINs"}
          </p>
        </div>
      </div>
      <SeasonTotals stats={stats} />
      <div className="mt-4">
        <BadgeGrid stats={stats} />
      </div>
      {days.length > 0 && (
        <p className="mt-3 text-sm text-slate-600">
          Last day: {days[0].day} at {stats.byResort.find((r) => r.slug === days[0].resort_slug)?.name},{" "}
          {days[0].runs} runs
        </p>
      )}

      <details className="mt-4 text-sm">
        <summary className="cursor-pointer font-bold text-slate-600">Manage {kid.nickname}</summary>
        <div className="mt-3 flex flex-wrap gap-6">
          <form action={resetKidPin} className="flex items-end gap-2">
            <input type="hidden" name="kidId" value={kid.id} />
            <label>
              <span className="block font-bold">New PIN</span>
              <input
                name="pin"
                required
                inputMode="numeric"
                pattern="\d{4}"
                maxLength={4}
                autoComplete="off"
                className={`${inputClass} w-28`}
              />
            </label>
            <button className="rounded-xl bg-slate-100 px-3 py-2 font-bold hover:bg-slate-200">Change PIN</button>
          </form>
          <form action={removeKid} className="flex items-end gap-2">
            <input type="hidden" name="kidId" value={kid.id} />
            <label className="flex items-center gap-2">
              <input type="checkbox" name="confirm" value="yes" required />
              Delete {kid.nickname} and all their ski days (can&apos;t be undone)
            </label>
            <button className="rounded-xl bg-rose-50 px-3 py-2 font-bold text-rose-700 hover:bg-rose-100">
              Remove
            </button>
          </form>
        </div>
      </details>
    </Panel>
  );
}

const inputClass =
  "mt-1 w-full rounded-xl border-2 border-slate-200 px-3 py-2 text-lg focus:border-sky-500 focus:outline-none";
const buttonClass = "rounded-xl bg-sky-500 px-5 py-2 font-bold text-white hover:bg-sky-600";

function Panel({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl bg-white p-5 shadow-md ring-1 ring-slate-200">
      {title && <h2 className="mb-3 text-lg font-black">{title}</h2>}
      {children}
    </section>
  );
}
