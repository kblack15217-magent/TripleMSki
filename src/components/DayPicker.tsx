"use client";

import { useId, useState, type ReactNode } from "react";

export type PickableDay = { id: string; face: ReactNode; details: ReactNode };

/** A row of day buttons. Tapping one opens its details underneath; tapping it again closes them. */
export function DayPicker({ days }: { days: PickableDay[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const panelId = useId();
  const open = days.find((d) => d.id === openId);

  return (
    <>
      <ol className="grid grid-cols-3 gap-2 text-center">
        {days.map((d) => {
          const isOpen = d.id === open?.id;
          return (
            <li key={d.id}>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={isOpen ? panelId : undefined}
                onClick={() => setOpenId(isOpen ? null : d.id)}
                className={`flex h-full w-full cursor-pointer flex-col items-center rounded-2xl px-1 py-2 hover:bg-sky-100 ${
                  isOpen ? "bg-sky-100 ring-4 ring-sky-500" : "bg-sky-50 ring-2 ring-sky-200"
                }`}
              >
                {d.face}
              </button>
            </li>
          );
        })}
      </ol>
      {open && (
        <div id={panelId} className="mt-3 rounded-2xl bg-sky-50 p-4 ring-2 ring-sky-200">
          {open.details}
        </div>
      )}
    </>
  );
}
