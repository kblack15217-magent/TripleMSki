"use client";

import { useState, useTransition } from "react";
import type { Ski } from "@/lib/gear";
import { SKI_NAME_MAX } from "@/lib/limits";
import type { FormState } from "@/lib/skidays";

export type SkiGearActions = {
  add: (name: string) => Promise<FormState>;
  rename: (id: string, name: string) => Promise<FormState>;
  setDefault: (id: string) => Promise<FormState>;
  remove: (id: string) => Promise<FormState>;
};

/** The skier's own skis: add, rename, remove, and pick the usual pair. */
export function SkiGear({ skis, actions }: { skis: Ski[]; actions: SkiGearActions }) {
  const [name, setName] = useState("");
  const [open, setOpen] = useState<{ id: string; mode: "rename" | "remove" } | null>(null);
  const [newName, setNewName] = useState("");
  const [state, setState] = useState<FormState>(undefined);
  const [pending, startTransition] = useTransition();

  function run(action: () => Promise<FormState>, onOk?: () => void) {
    startTransition(async () => {
      const result = await action();
      setState(result);
      if (result?.ok) onOk?.();
    });
  }

  return (
    <section id="my-skis" className="scroll-mt-4 rounded-3xl bg-white p-5 shadow-md ring-1 ring-slate-200">
      <h2 className="mb-1 text-2xl font-black">🎿 My skis</h2>
      <p className="mb-4 text-slate-600">
        {skis.length === 0 ? "Add your skis, then pick them when you log a day." : "⭐ = the skis you usually use"}
      </p>

      {skis.length > 0 && (
        <ul className="mb-4 space-y-2">
          {skis.map((s) => (
            <li
              key={s.id}
              className={`rounded-2xl p-3 ${s.isDefault ? "bg-amber-50 ring-2 ring-amber-300" : "bg-slate-50"}`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <div className="min-w-0 flex-1 basis-32">
                  <p className="break-words text-lg font-black">
                    {s.isDefault && (
                      <span role="img" aria-label="Usual skis">
                        ⭐{" "}
                      </span>
                    )}
                    {s.name}
                  </p>
                  <p className="text-sm text-slate-600">
                    {s.days === 0 ? "Not used yet" : `Used on ${s.days} ${s.days === 1 ? "day" : "days"}`}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  {!s.isDefault && (
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => run(() => actions.setDefault(s.id))}
                      aria-label={`Make ${s.name} my usual skis`}
                      className="min-h-12 rounded-xl bg-white px-3 py-2 font-bold ring-1 ring-slate-300 hover:bg-amber-50 disabled:opacity-60"
                    >
                      ⭐ Make usual
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setNewName(s.name);
                      setState(undefined);
                      setOpen({ id: s.id, mode: "rename" });
                    }}
                    aria-label={`Rename ${s.name}`}
                    className="min-h-12 rounded-xl px-3 py-2 text-lg hover:bg-sky-100"
                  >
                    ✏️
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setState(undefined);
                      setOpen({ id: s.id, mode: "remove" });
                    }}
                    aria-label={`Remove ${s.name}`}
                    className="min-h-12 rounded-xl px-3 py-2 text-lg hover:bg-rose-100"
                  >
                    🗑️
                  </button>
                </div>
              </div>

              {open?.id === s.id && open.mode === "rename" && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    run(
                      () => actions.rename(s.id, newName),
                      () => setOpen(null),
                    );
                  }}
                  className="mt-2 flex flex-wrap gap-2"
                >
                  <input
                    autoFocus
                    aria-label="New name"
                    maxLength={SKI_NAME_MAX}
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className={`${inputClass} flex-1 basis-40`}
                  />
                  <button type="button" onClick={() => setOpen(null)} className={quietButton}>
                    Cancel
                  </button>
                  <button disabled={pending} className={saveButton}>
                    Save
                  </button>
                </form>
              )}

              {open?.id === s.id && open.mode === "remove" && (
                <div className="mt-2 flex flex-wrap items-center justify-end gap-2 rounded-2xl bg-rose-50 p-3">
                  <p className="mr-auto font-bold text-rose-700">Remove these skis?</p>
                  <button type="button" onClick={() => setOpen(null)} className={quietButton}>
                    No, keep them
                  </button>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() =>
                      run(
                        () => actions.remove(s.id),
                        () => setOpen(null),
                      )
                    }
                    className="min-h-12 rounded-xl bg-rose-600 px-4 py-2 font-bold text-white disabled:opacity-60"
                  >
                    Yes, remove
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(
            () => actions.add(name),
            () => setName(""),
          );
        }}
        className="flex flex-wrap gap-2"
      >
        <input
          aria-label="Name of your skis"
          maxLength={SKI_NAME_MAX}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Blue Rossignols"
          className={`${inputClass} flex-1 basis-48`}
        />
        <button disabled={pending} className={saveButton}>
          ➕ Add skis
        </button>
      </form>
      {state?.error && (
        <p role="alert" className="mt-2 font-bold text-rose-600">
          {state.error}
        </p>
      )}
      {state?.ok && (
        <p role="status" className="mt-2 font-bold text-emerald-700">
          {state.ok}
        </p>
      )}
    </section>
  );
}

const inputClass =
  "min-w-0 rounded-2xl border-2 border-slate-200 bg-white px-4 py-3 text-lg focus:border-sky-500 focus:outline-none";
const quietButton = "min-h-12 rounded-xl bg-white px-4 py-2 font-bold ring-1 ring-slate-300";
const saveButton =
  "min-h-12 rounded-xl bg-emerald-600 px-5 py-2 font-black text-white hover:bg-emerald-700 disabled:opacity-60";
