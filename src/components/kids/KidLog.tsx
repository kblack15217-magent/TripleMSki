"use client";

import { useRef, useState, useTransition } from "react";
import { trailsByResort } from "@/data/trails";
import type { Ski } from "@/lib/gear";
import { groupByDay } from "@/lib/daygroups";
import { LABEL_MAX, NOTE_MAX } from "@/lib/limits";
import type { FormState } from "@/lib/skidays";

export type SkiDayActions = {
  log: (formData: FormData) => Promise<FormState>;
  update: (id: string, formData: FormData) => Promise<FormState>;
  updateNote: (id: string, text: string) => Promise<FormState>;
  remove: (id: string) => Promise<FormState>;
};

type ResortOption = { slug: string; shortName: string; emoji: string };
type MoodOption = { value: string; emoji: string; label: string };

export type DayRow = {
  id: string;
  day: string;
  dayLabel: string;
  resort_slug: string;
  resortName: string;
  resortEmoji: string;
  label: string | null;
  runs: number;
  favorite_trail: string | null;
  mood: string | null;
  moodEmoji: string;
  first_chair: boolean;
  notes: string | null;
  ski_id: string | null;
  ski_name: string | null;
};

type Props = {
  resorts: ResortOption[];
  moods: readonly MoodOption[];
  today: string;
  days: DayRow[];
  skis: Ski[];
  /** Server-rendered season totals, shown first. */
  stats: React.ReactNode;
  /** Server-rendered badges, shown under the log button. */
  badges: React.ReactNode;
  /** Server actions for whoever is signed in (kid or parent). */
  actions: SkiDayActions;
  /** Wording for grown-ups vs kids. */
  emptyText?: string;
};

export function KidLog({ resorts, moods, today, days, skis, stats, badges, actions, emptyText }: Props) {
  /** The day a new log starts on, or null when we aren't adding one. */
  const [newDay, setNewDay] = useState<string | null>(null);
  const [editing, setEditing] = useState<DayRow | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const formRef = useRef<HTMLDivElement>(null);
  const formOpen = newDay !== null || editing !== null;

  function openForm(target: { edit: DayRow } | { addTo: string }) {
    setSaved(null);
    setFlash(null);
    setEditing("edit" in target ? target.edit : null);
    setNewDay("addTo" in target ? target.addTo : null);
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function closeForm() {
    setEditing(null);
    setNewDay(null);
  }

  return (
    <>
      {stats}

      <div ref={formRef} className="scroll-mt-4 space-y-3">
        {saved && (
          <p role="status" className="rounded-2xl bg-emerald-50 p-4 text-center text-lg font-bold text-emerald-700">
            {saved}
          </p>
        )}
        {formOpen ? (
          <section
            className={`rounded-3xl bg-white p-5 shadow-md ${editing ? "ring-4 ring-amber-300" : "ring-1 ring-slate-200"}`}
          >
            <h2 className="mb-4 text-2xl font-black">{editing ? "✏️ Edit ski log" : "📝 Log your skiing"}</h2>
            <DayForm
              // A new key resets the form whenever we switch between new and editing.
              key={editing?.id ?? `new-${newDay}`}
              resorts={resorts}
              moods={moods}
              today={today}
              startDay={newDay ?? today}
              skis={skis}
              editing={editing}
              actions={actions}
              onCancel={closeForm}
              onDone={(message) => {
                closeForm();
                setSaved(message);
                formRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
              }}
            />
          </section>
        ) : (
          <button
            type="button"
            onClick={() => openForm({ addTo: today })}
            className="w-full rounded-3xl bg-emerald-500 py-6 text-2xl font-black text-white shadow-md hover:bg-emerald-600"
          >
            ➕ Log a new day
          </button>
        )}
      </div>

      {badges}

      <section className="rounded-3xl bg-white p-5 shadow-md ring-1 ring-slate-200">
        <h2 className="mb-4 text-2xl font-black">🗓️ My ski days</h2>
        {flash && <p className="mb-3 font-bold text-emerald-600">{flash}</p>}
        {days.length === 0 ? (
          <p className="text-slate-600">{emptyText ?? "No ski days yet this season. Go make some tracks! ⛷️"}</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {groupByDay(days).map((group) => {
              const dayLabel = group.logs[0].dayLabel;
              return (
                <li key={group.day} className="py-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-slate-600">
                      {dayLabel}
                      {group.logs.length > 1 && ` · ${group.runs} runs in all`}
                      {` · 📏 ${group.verticalFt.toLocaleString("en-US")} ft`}
                    </p>
                    <button
                      type="button"
                      onClick={() => openForm({ addTo: group.day })}
                      aria-label={`Add more skiing on ${dayLabel}`}
                      className="min-h-12 shrink-0 rounded-xl px-3 py-2 font-bold text-sky-700 hover:bg-sky-50"
                    >
                      ➕ Add more
                    </button>
                  </div>
                  <ul>
                    {group.logs.map((d) => (
                      <DayItem
                        key={d.id}
                        day={d}
                        remove={actions.remove}
                        updateNote={actions.updateNote}
                        isEditing={editing?.id === d.id}
                        onEdit={() => openForm({ edit: d })}
                        onDeleted={(message) => {
                          if (editing?.id === d.id) closeForm();
                          setSaved(null);
                          setFlash(message);
                        }}
                      />
                    ))}
                  </ul>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}

/** What a skier named one log, like "Morning". */
export function LogLabel({ text }: { text: string }) {
  return (
    <p className="inline-block max-w-full break-words rounded-full bg-indigo-100 px-3 py-0.5 text-sm font-bold text-indigo-800">
      🏷️ {text}
    </p>
  );
}

/** Names one log for screen readers, so two logs on one day don't sound the same. */
function describeLog(day: DayRow): string {
  return `${day.label ? `${day.label}, ` : ""}${day.resortName} on ${day.dayLabel}`;
}

function DayItem({
  day,
  remove,
  updateNote,
  isEditing,
  onEdit,
  onDeleted,
}: {
  day: DayRow;
  remove: SkiDayActions["remove"];
  updateNote: SkiDayActions["updateNote"];
  isEditing: boolean;
  onEdit: () => void;
  onDeleted: (message: string) => void;
}) {
  const extras = [day.first_chair && "🚡 First chair", day.favorite_trail && `⭐ ${day.favorite_trail}`, day.ski_name && `🎿 ${day.ski_name}`].filter(Boolean);
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();

  return (
    <li className={`py-3 ${isEditing ? "rounded-2xl bg-amber-50 px-2" : ""}`}>
      <div className="flex items-center gap-3">
        <span className="text-3xl">{day.resortEmoji}</span>
        <div className="min-w-0 flex-1">
          {day.label && <LogLabel text={day.label} />}
          <p className="font-black">
            {day.resortName} · {day.runs} run{day.runs === 1 ? "" : "s"} {day.moodEmoji}
          </p>
          {extras.length > 0 && <p className="truncate text-sm text-slate-500">{extras.join(" · ")}</p>}
        </div>
        {!confirming && (
          <div className="flex gap-1">
            <button
              type="button"
              onClick={onEdit}
              className="rounded-xl px-3 py-2 text-lg hover:bg-sky-50"
              aria-label={`Edit ${describeLog(day)}`}
            >
              ✏️
            </button>
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="rounded-xl px-3 py-2 text-lg hover:bg-rose-50"
              aria-label={`Delete ${describeLog(day)}`}
            >
              🗑️
            </button>
          </div>
        )}
      </div>

      <DayNote day={day} updateNote={updateNote} />

      {confirming && (
        <div className="mt-2 flex flex-wrap items-center justify-end gap-2 rounded-2xl bg-rose-50 p-3">
          <p className="mr-auto font-bold text-rose-700">Delete this ski log? You can&apos;t undo it.</p>
          <button
            type="button"
            disabled={pending}
            onClick={() => setConfirming(false)}
            className="rounded-xl bg-white px-4 py-2 font-bold ring-1 ring-slate-300"
          >
            No, keep it
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const result = await remove(day.id);
                onDeleted(result?.ok ?? "Deleted.");
              })
            }
            className="rounded-xl bg-rose-600 px-4 py-2 font-bold text-white disabled:opacity-60"
          >
            {pending ? "Deleting…" : "Yes, delete"}
          </button>
        </div>
      )}
    </li>
  );
}

/** The note on a ski day. Saves by itself, without touching the rest of the day. */
function DayNote({ day, updateNote }: { day: DayRow; updateNote: SkiDayActions["updateNote"] }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [state, setState] = useState<FormState>(undefined);
  const [pending, startTransition] = useTransition();
  const where = describeLog(day);

  function save() {
    startTransition(async () => {
      const result = await updateNote(day.id, text);
      setState(result);
      if (result?.ok) setOpen(false);
    });
  }

  if (!open) {
    return (
      <div className="mt-2 sm:ml-12">
        <button
          type="button"
          onClick={() => {
            setText(day.notes ?? "");
            setState(undefined);
            setOpen(true);
          }}
          aria-label={`${day.notes ? "Edit" : "Add"} note for ${where}${day.notes ? `: ${day.notes}` : ""}`}
          className={`min-h-12 rounded-2xl px-4 py-3 text-left ${
            day.notes
              ? "w-full whitespace-pre-wrap break-words bg-amber-50 hover:bg-amber-100"
              : "bg-sky-50 font-bold text-sky-700 hover:bg-sky-100"
          }`}
        >
          {/* Long notes are cut short here. Tapping opens the whole note. */}
          <span className="line-clamp-6">📒 {day.notes ?? "Add a note"}</span>
        </button>
        {state?.ok && (
          <p role="status" className="mt-1 text-sm font-bold text-emerald-600">
            {state.ok}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="mt-2 space-y-2 rounded-2xl bg-amber-50 p-3 sm:ml-12">
      <textarea
        autoFocus
        rows={text.length > 200 ? 10 : 3}
        maxLength={NOTE_MAX}
        value={text}
        disabled={pending}
        onChange={(e) => setText(e.target.value)}
        aria-label={`Note for ${where}`}
        placeholder="What was fun today?"
        className="w-full rounded-2xl border-2 border-slate-200 bg-white px-4 py-3 text-lg focus:border-sky-500 focus:outline-none"
      />
      {state?.error && (
        <p role="alert" className="font-bold text-rose-600">
          {state.error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() => setOpen(false)}
          className="min-h-12 rounded-xl bg-white px-4 py-2 font-bold ring-1 ring-slate-300"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={save}
          className="min-h-12 rounded-xl bg-emerald-500 px-5 py-2 font-black text-white hover:bg-emerald-600 disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save note"}
        </button>
      </div>
    </div>
  );
}

/** What's wrong with the typed number of runs, or null if it's fine. The server checks the same range. */
function checkRuns(text: string): string | null {
  const value = text.trim();
  if (value === "") return "How many runs did you do?";
  if (!/^\d+$/.test(value)) return "Use just a number, like 8.";
  const n = Number(value);
  if (n < 1) return "It has to be at least 1 run.";
  if (n > 300) return "Whoa, that's a lot! 300 is the most.";
  return null;
}

/** One-tap labels. Skiers can also type their own. */
const QUICK_LABELS = [
  { icon: "🌅", text: "Morning" },
  { icon: "☀️", text: "Afternoon" },
  { icon: "🌙", text: "Night" },
];

/** Dropdown value that switches to typing a trail name. */
const OTHER_TRAIL = "__other";

function DayForm({
  resorts,
  moods,
  today,
  startDay,
  skis,
  editing,
  actions,
  onCancel,
  onDone,
}: {
  resorts: ResortOption[];
  moods: readonly MoodOption[];
  today: string;
  /** The day a new log starts on. */
  startDay: string;
  skis: Ski[];
  editing: DayRow | null;
  actions: SkiDayActions;
  onCancel: () => void;
  onDone: (message: string) => void;
}) {
  const [resort, setResort] = useState(editing?.resort_slug ?? resorts[0]?.slug ?? "");
  const [runs, setRuns] = useState(editing ? String(editing.runs) : "");
  const [runsError, setRunsError] = useState<string | null>(null);
  const runsRef = useRef<HTMLInputElement>(null);
  const [mood, setMood] = useState(editing?.mood ?? "");
  const [trail, setTrail] = useState(editing?.favorite_trail ?? "");
  const [skiId, setSkiId] = useState(editing ? (editing.ski_id ?? "") : (skis.find((s) => s.isDefault)?.id ?? ""));
  // Skis removed since that day can still be kept on it.
  const skiChoices: { id: string; name: string }[] =
    editing?.ski_id && editing.ski_name && !skis.some((s) => s.id === editing.ski_id)
      ? [...skis, { id: editing.ski_id, name: editing.ski_name }]
      : skis;
  const trails = trailsByResort[resort] ?? [];
  // Names that aren't on our list (typed in, or saved before the list existed) use the text box.
  const [typing, setTyping] = useState(trail !== "" && !trails.includes(trail));
  const [day, setDay] = useState(editing?.day ?? startDay);
  const [firstChair, setFirstChair] = useState(editing?.first_chair ?? false);
  const [label, setLabel] = useState(editing?.label ?? "");
  const [state, setState] = useState<FormState>(undefined);
  const [pending, startTransition] = useTransition();

  // onSubmit, not a form action: React resets the form after an action, which would
  // blank the trail dropdown when saving fails.
  function submit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const problem = checkRuns(runs);
    setRunsError(problem);
    if (problem) {
      runsRef.current?.focus();
      return;
    }
    const formData = new FormData(event.currentTarget);
    startTransition(async () => {
      const result = editing ? await actions.update(editing.id, formData) : await actions.log(formData);
      if (result?.ok) onDone(result.ok);
      else setState(result);
    });
  }

  function pickResort(slug: string) {
    if (slug === resort) return;
    setResort(slug);
    // The old trail belongs to the other mountain.
    setTrail("");
    setTyping(false);
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <input type="hidden" name="resort" value={resort} />
      <input type="hidden" name="firstChair" value={firstChair ? "yes" : ""} />
      <input type="hidden" name="mood" value={mood} />
      <input type="hidden" name="trail" value={trail} />
      <input type="hidden" name="ski" value={skiId} />

      <label className="block">
        <span className="mb-2 block font-black">Which day?</span>
        <input
          type="date"
          name="day"
          value={day}
          max={today}
          onChange={(e) => setDay(e.target.value)}
          className="rounded-2xl border-2 border-slate-200 px-4 py-3 text-lg"
        />
      </label>

      <fieldset>
        <legend className="mb-2 font-black">Where did you ski?</legend>
        <div className="grid grid-cols-3 gap-2">
          {resorts.map((r) => (
            <button
              key={r.slug}
              type="button"
              onClick={() => pickResort(r.slug)}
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
        <legend className="mb-2 font-black">Give it a label? (optional)</legend>
        <div className="grid grid-cols-3 gap-2">
          {QUICK_LABELS.map((q) => (
            <button
              key={q.text}
              type="button"
              onClick={() => setLabel(label === q.text ? "" : q.text)}
              aria-pressed={label === q.text}
              className={`rounded-2xl px-1 py-3 text-sm font-bold ring-2 ${
                label === q.text ? "bg-indigo-600 text-white ring-indigo-600" : "bg-white ring-slate-200"
              }`}
            >
              <span className="block text-2xl">{q.icon}</span>
              {q.text}
            </button>
          ))}
        </div>
        <input
          name="label"
          aria-label="Label"
          autoComplete="off"
          maxLength={LABEL_MAX}
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="Or type your own"
          className="mt-3 w-full rounded-2xl border-2 border-slate-200 px-4 py-3 text-lg focus:border-sky-500 focus:outline-none"
        />
      </fieldset>

      <button
        type="button"
        onClick={() => setFirstChair(!firstChair)}
        aria-pressed={firstChair}
        className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left ring-2 ${
          firstChair ? "bg-amber-100 ring-amber-400" : "bg-white ring-slate-200"
        }`}
      >
        <span className="text-3xl">🚡</span>
        <span className="flex-1">
          <span className="block font-black">I got first chair!</span>
          <span className="block text-sm text-slate-600">I rode the very first lift of the day</span>
        </span>
        <span className="text-2xl" aria-hidden>
          {firstChair ? "✅" : "⬜"}
        </span>
      </button>

      <div>
        <label className="block">
          <span className="mb-2 block font-black">How many runs?</span>
          {/* A text box, not type="number": number boxes hide what was typed when it isn't a number. */}
          <input
            ref={runsRef}
            name="runs"
            inputMode="numeric"
            autoComplete="off"
            maxLength={10}
            value={runs}
            onChange={(e) => {
              setRuns(e.target.value);
              // Check as they type, but don't nag about an empty box until they save.
              setRunsError(e.target.value.trim() ? checkRuns(e.target.value) : null);
            }}
            aria-invalid={runsError !== null}
            aria-describedby={runsError ? "runs-error" : undefined}
            placeholder="Type a number"
            className={`w-full rounded-2xl border-2 px-4 py-3 text-2xl font-black placeholder:text-lg placeholder:font-normal focus:outline-none ${
              runsError ? "border-rose-500" : "border-slate-200 focus:border-sky-500"
            }`}
          />
        </label>
        {runsError && (
          <p id="runs-error" role="alert" className="mt-2 font-bold text-rose-600">
            {runsError}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <label className="block">
          <span className="mb-2 block font-black">Favorite trail? (optional)</span>
          <select
            value={typing ? OTHER_TRAIL : trail}
            onChange={(e) => {
              const other = e.target.value === OTHER_TRAIL;
              setTyping(other);
              setTrail(other ? "" : e.target.value);
            }}
            className="w-full rounded-2xl border-2 border-slate-200 bg-white px-4 py-3 text-lg focus:border-sky-500 focus:outline-none"
          >
            <option value="">Pick a trail</option>
            {trails.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
            <option value={OTHER_TRAIL}>Something else…</option>
          </select>
        </label>
        {typing && (
          <input
            aria-label="Trail name"
            maxLength={60}
            value={trail}
            onChange={(e) => setTrail(e.target.value)}
            placeholder="Type the trail name"
            className="w-full rounded-2xl border-2 border-slate-200 px-4 py-3 text-lg focus:border-sky-500 focus:outline-none"
          />
        )}
      </div>

      {skiChoices.length > 0 ? (
        <fieldset>
          <legend className="mb-2 font-black">Which skis?</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {[...skiChoices, { id: "", name: "Other or rented" }].map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSkiId(s.id)}
                aria-pressed={skiId === s.id}
                className={`min-w-0 break-words rounded-2xl px-2 py-3 font-bold ring-2 ${
                  skiId === s.id ? "bg-sky-600 text-white ring-sky-600" : "bg-white ring-slate-200"
                }`}
              >
                {s.id ? "🎿 " : ""}
                {s.name}
              </button>
            ))}
          </div>
        </fieldset>
      ) : (
        <p>
          <a href="#my-skis" className="inline-block py-2 font-bold text-sky-700 underline underline-offset-4">
            🎿 Add your skis to pick them here
          </a>
        </p>
      )}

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

      {state?.error && <p className="font-bold text-rose-600">{state.error}</p>}

      <div className="flex gap-3">
        <button
          type="button"
          onClick={onCancel}
          disabled={pending}
          className="rounded-2xl bg-slate-100 px-5 py-4 text-lg font-bold hover:bg-slate-200"
        >
          Cancel
        </button>
        <button
          disabled={pending}
          className="flex-1 rounded-2xl bg-emerald-500 py-4 text-xl font-black text-white hover:bg-emerald-600 disabled:opacity-60"
        >
          {pending ? "Saving…" : editing ? "Save changes ✏️" : "Save my skiing ✅"}
        </button>
      </div>
    </form>
  );
}
