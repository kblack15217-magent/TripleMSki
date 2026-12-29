// Parent sign-in (Google) with Better Auth. Data lives in our own Neon database.
// Only emails listed in ALLOWED_PARENT_EMAILS can create an account.
// Note: no "@/..." imports here so the Better Auth CLI can load this file.
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { pool } from "./db";

export function allowedParentEmails(): string[] {
  return (process.env.ALLOWED_PARENT_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function isAllowedParent(email: string | null | undefined): boolean {
  return !!email && allowedParentEmails().includes(email.toLowerCase());
}

export const auth = betterAuth({
  database: pool,
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      prompt: "select_account",
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 days
    cookieCache: { enabled: true, maxAge: 5 * 60 },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => isAllowedParent(user.email),
      },
    },
  },
  onAPIError: { errorURL: "/parent?error=not-allowed" },
  telemetry: { enabled: false },
  plugins: [nextCookies()], // keep last
});
