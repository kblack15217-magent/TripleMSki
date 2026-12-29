"use client";

import { useActionState, useState } from "react";
import { kidLogin } from "@/app/kids/actions";

type KidOption = { id: string; nickname: string; avatar: string };

export function KidPicker({ kids }: { kids: KidOption[] }) {
  const [selected, setSelected] = useState<KidOption | null>(null);

  if (!selected) {
    return (
      <div>
        <h2 className="mb-4 text-center text-2xl font-black">Who&apos;s skiing? 👋</h2>
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {kids.map((kid) => (
            <li key={kid.id}>
              <button
                onClick={() => setSelected(kid)}
                className="flex w-full flex-col items-center rounded-3xl bg-white p-6 shadow-md ring-1 ring-slate-200 hover:ring-4 hover:ring-sky-300"
              >
                <span className="text-6xl">{kid.avatar}</span>
                <span className="mt-2 text-xl font-black">{kid.nickname}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return <PinPad kid={selected} onBack={() => setSelected(null)} />;
}

function PinPad({ kid, onBack }: { kid: KidOption; onBack: () => void }) {
  const [pin, setPin] = useState("");
  const [state, action, pending] = useActionState(kidLogin, undefined);

  const press = (digit: string) => setPin((p) => (p.length < 4 ? p + digit : p));

  return (
    <form
      action={(fd) => {
        action(fd);
        setPin("");
      }}
      className="mx-auto max-w-xs text-center"
    >
      <input type="hidden" name="kidId" value={kid.id} />
      <input type="hidden" name="pin" value={pin} />
      <p className="text-6xl">{kid.avatar}</p>
      <h2 className="mt-2 text-2xl font-black">Hi, {kid.nickname}!</h2>
      <p className="text-slate-600">Type your secret PIN</p>

      <div className="my-4 flex justify-center gap-3" aria-label={`${pin.length} of 4 digits entered`}>
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={`h-5 w-5 rounded-full ${i < pin.length ? "bg-sky-500" : "bg-slate-200"}`}
          />
        ))}
      </div>

      {state?.error && <p className="mb-3 font-bold text-rose-600">{state.error}</p>}

      <div className="grid grid-cols-3 gap-3">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
          <PadKey key={d} onClick={() => press(d)}>
            {d}
          </PadKey>
        ))}
        <PadKey onClick={() => setPin((p) => p.slice(0, -1))} label="Delete">
          ⌫
        </PadKey>
        <PadKey onClick={() => press("0")}>0</PadKey>
        <button
          type="submit"
          disabled={pin.length !== 4 || pending}
          className="rounded-2xl bg-emerald-500 py-4 text-2xl font-black text-white disabled:opacity-40"
          aria-label="Go"
        >
          {pending ? "…" : "✓"}
        </button>
      </div>

      <button type="button" onClick={onBack} className="mt-6 font-bold text-sky-700">
        ← That&apos;s not me
      </button>
    </form>
  );
}

function PadKey({ children, onClick, label }: { children: React.ReactNode; onClick: () => void; label?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="rounded-2xl bg-white py-4 text-2xl font-black shadow ring-1 ring-slate-200 active:bg-slate-100"
    >
      {children}
    </button>
  );
}
