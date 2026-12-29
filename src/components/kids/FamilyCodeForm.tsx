"use client";

import { useActionState } from "react";
import { rememberFamily } from "@/app/kids/actions";

export function FamilyCodeForm() {
  const [state, action, pending] = useActionState(rememberFamily, undefined);
  return (
    <form action={action} className="mx-auto max-w-sm space-y-4 text-center">
      <label htmlFor="code" className="block text-xl font-bold">
        What&apos;s your family code?
      </label>
      <input
        id="code"
        name="code"
        autoComplete="off"
        autoCapitalize="characters"
        maxLength={8}
        required
        className="w-full rounded-2xl border-2 border-slate-300 px-4 py-4 text-center text-3xl font-black uppercase tracking-[0.3em] focus:border-sky-500 focus:outline-none"
      />
      {state?.error && <p className="font-bold text-rose-600">{state.error}</p>}
      <button
        disabled={pending}
        className="w-full rounded-2xl bg-sky-500 py-4 text-xl font-black text-white hover:bg-sky-600 disabled:opacity-60"
      >
        {pending ? "Checking…" : "Let's go! ⛷️"}
      </button>
    </form>
  );
}
