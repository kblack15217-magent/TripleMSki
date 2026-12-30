import Link from "next/link";
import type { Kid } from "@/lib/family";

/** Lets a parent switch between their own page and each kid's. */
export function SkierPicker({
  page,
  me,
  kids,
  selectedId,
}: {
  /** The page to stay on. It shows the parent, or a kid with ?kid=id. */
  page: "/parent/ski" | "/badges";
  me: { id: string; avatar: string };
  kids: Kid[];
  selectedId: string;
}) {
  const choices = [
    { id: me.id, avatar: me.avatar, label: "Me", href: page },
    ...kids.map((k) => ({ id: k.id, avatar: k.avatar, label: k.nickname, href: `${page}?kid=${k.id}` })),
  ];
  return (
    <div className="space-y-2">
      <nav aria-label="Who to show" className="flex flex-wrap gap-2">
        {choices.map((c) => (
          <Link
            key={c.id}
            href={c.href}
            aria-current={c.id === selectedId ? "true" : undefined}
            className={`flex min-h-14 items-center gap-2 rounded-2xl px-4 py-2 text-lg font-bold shadow-sm ring-2 ${
              c.id === selectedId ? "bg-indigo-600 text-white ring-indigo-600" : "bg-white ring-slate-200 hover:bg-sky-50"
            }`}
          >
            <span className="text-3xl">{c.avatar}</span>
            <span className="break-words">{c.label}</span>
          </Link>
        ))}
      </nav>
      <p className="text-sm">
        <Link href="/kids" className="inline-block py-2 font-bold text-sky-700 underline underline-offset-4">
          Are you a kid? Log in with your PIN
        </Link>
      </p>
    </div>
  );
}
