"use client";

import { useEffect } from "react";

export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="py-16 text-center">
      <p className="text-6xl">🌨️</p>
      <h1 className="mt-4 text-3xl font-black">The weather is taking a snow day!</h1>
      <p className="mt-2 text-slate-600">We couldn&apos;t get the latest conditions. Try again in a minute.</p>
      <button
        onClick={() => retry()}
        className="mt-6 rounded-2xl bg-sky-500 px-6 py-3 font-bold text-white hover:bg-sky-600"
      >
        Try again
      </button>
    </div>
  );
}
