"use client";

import { useActionState, useState } from "react";
import { logSkiDay } from "@/app/kids/actions";

type ResortOption = { slug: string; shortName: string; emoji: string };
type MoodOption = { value: string; emoji: string; label: string };

export function LogDayForm({
  resorts,
  moods,
  today,
}: {
  resorts: ResortOption[];
  moods: readonly MoodOption[];
  today: string;
}) {
  const [state, action, pending] = useActionState(logSkiDay, undefined);
  const [resort, setResort] = useState(resorts[0]?.slug ?? "");
  const [runs, setRuns] = useState(5);
  const [mood, setMood] = useState("");

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="resort" value={resort} />
      <input type="hidden" name="runs" value={runs} />
      <input type="hidden" name="mood" value={mood} />

      <fieldset>
        <legend className="mb-2 font-black">Where did you ski?</legend>
        <div className="grid grid-cols-3 gap-2">
          {resorts.map((r) => (
            <button
              key={r.slug}
              type="button"
              onClick={() => setResort(r.slug)}
              aria-pressed={resort === r.slug}
              className={`rounded-2xl px-2 py-3 text-sm font-bold ring-2 ${
                resort === r.slug ? "bg-sky-500 text-white ring-sky-500" : "bg-white ring-slate-200"
              }`}
            >
              <span className="block text-2xl">{r.emoji}</span>
              {r.shortName}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-2 font-black">How many runs?</legend>
        <div className="flex items-center justify-center gap-4">
          <StepButton onClick={() => setRuns((n) => Math.max(1, n - 1))} label="One less run">
            −
          </StepButton>
          <span className="w-24 text-center text-6xl font-black tabular-nums">{runs}</span>
          <StepButton onClick={() => setRuns((n) => Math.min(300, n + 1))} label="One more run">
            +
          </StepButton>
        </div>
      </fieldset>

      <label className="block">
        <span className="mb-2 block font-black">Favorite trail today? (optional)</span>
        <input
          name="trail"
          maxLength={60}
          placeholder="e.g. Wagner Bowl"
          className="w-full rounded-2xl border-2 border-slate-200 px-4 py-3 text-lg focus:border-sky-500 focus:outline-none"
        />
      </label>

      <fieldset>
        <legend className="mb-2 font-black">How did it feel?</legend>
        <div className="flex justify-between gap-2">
          {moods.map((m) => (
            <button
              key={m.value}
              type="button"
              onClick={() => setMood(mood === m.value ? "" : m.value)}
              aria-pressed={mood === m.value}
              title={m.label}
              className={`flex-1 rounded-2xl py-2 text-3xl ring-2 ${
                mood === m.value ? "bg-amber-100 ring-amber-400" : "bg-white ring-slate-200"
              }`}
            >
              {m.emoji}
              <span className="block text-xs font-bold">{m.label}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <label className="block">
        <span className="mb-2 block font-black">Which day?</span>
        <input
          type="date"
          name="day"
          defaultValue={today}
          max={today}
          className="rounded-2xl border-2 border-slate-200 px-4 py-2 text-lg"
        />
      </label>

      {state?.error && <p className="font-bold text-rose-600">{state.error}</p>}
      {state?.ok && <p className="font-bold text-emerald-600">{state.ok}</p>}

      <button
        disabled={pending}
        className="w-full rounded-2xl bg-emerald-500 py-4 text-xl font-black text-white hover:bg-emerald-600 disabled:opacity-60"
      >
        {pending ? "Saving…" : "Save my ski day ✅"}
      </button>
    </form>
  );
}

function StepButton({ children, onClick, label }: { children: React.ReactNode; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="h-16 w-16 rounded-full bg-sky-100 text-4xl font-black text-sky-700 active:bg-sky-200"
    >
      {children}
    </button>
  );
}
