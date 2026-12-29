"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

export function GoogleSignInButton() {
  const [pending, setPending] = useState(false);
  return (
    <button
      type="button"
      disabled={pending}
      onClick={async () => {
        setPending(true);
        await authClient.signIn.social({ provider: "google", callbackURL: "/parent" });
      }}
      className="flex items-center gap-3 rounded-2xl bg-white px-6 py-3 text-lg font-bold shadow ring-1 ring-slate-300 hover:bg-slate-50 disabled:opacity-60"
    >
      <span className="text-2xl font-black text-sky-600">G</span>
      {pending ? "Opening Google…" : "Sign in with Google"}
    </button>
  );
}

export function SignOutButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={async () => {
        await authClient.signOut();
        router.refresh();
      }}
      className="rounded-xl bg-slate-100 px-3 py-2 text-sm font-bold hover:bg-slate-200"
    >
      Sign out
    </button>
  );
}
