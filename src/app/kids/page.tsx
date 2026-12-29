import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { FamilyCodeForm } from "@/components/kids/FamilyCodeForm";
import { KidPicker } from "@/components/kids/KidPicker";
import { queryOne } from "@/lib/db";
import { FAMILY_DEVICE_COOKIE, getKid, listKids } from "@/lib/family";
import { forgetFamily } from "./actions";

export const metadata: Metadata = { title: "Kids sign in" };

export default function KidsPage() {
  return (
    <div className="mx-auto max-w-2xl py-6">
      <Suspense fallback={<p className="text-center text-slate-500">Loading…</p>}>
        <KidsSignIn />
      </Suspense>
    </div>
  );
}

async function KidsSignIn() {
  if (await getKid()) redirect("/me");

  const familyId = (await cookies()).get(FAMILY_DEVICE_COOKIE)?.value;
  const family = familyId
    ? await queryOne<{ id: string; name: string }>("SELECT id, name FROM families WHERE id = $1", [familyId])
    : null;

  if (!family) {
    return (
      <div className="rounded-3xl bg-white p-8 shadow-lg ring-1 ring-slate-200">
        <p className="mb-4 text-center text-6xl">🎿</p>
        <h1 className="mb-6 text-center text-3xl font-black">Track your ski days!</h1>
        <FamilyCodeForm />
        <p className="mt-6 text-center text-sm text-slate-500">
          You only need to do this once on each phone or tablet.
        </p>
      </div>
    );
  }

  const kids = await listKids(family.id);
  return (
    <div className="space-y-6">
      <p className="text-center text-lg font-bold text-slate-600">{family.name}</p>
      {kids.length > 0 ? (
        <KidPicker kids={kids.map(({ id, nickname, avatar }) => ({ id, nickname, avatar }))} />
      ) : (
        <p className="rounded-3xl bg-white p-6 text-center text-lg shadow">
          No kids yet! Ask a grown-up to add you on the Grown-ups page.
        </p>
      )}
      <form action={forgetFamily} className="text-center">
        <button className="text-sm text-slate-500 underline">Not your family? Use a different code</button>
      </form>
    </div>
  );
}
