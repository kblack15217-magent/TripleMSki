@AGENTS.md

# TripleMSki

A kid-friendly web app showing current conditions at favorite ski resorts and a ~2-week snow/weather outlook built from weather-model data.

## Stack
- Next.js (App Router, `src/app/`), React, TypeScript, Tailwind CSS
- Hosting: Vercel, auto-deploys from `main`; every PR gets a preview deployment
- Weather data: Open-Meteo API (no key; free tier is non-commercial). Fetch server-side and cache (~30–60 min); never call it from the browser on every render.

## Commands
- `npm run dev` — local dev server at http://localhost:3000
- `npm run lint` — ESLint
- `npm run build` — production build (also type-checks)

Run `npm run lint` and `npm run build` before declaring work done; CI runs the same checks on every PR.

## Workflow rules
- For now, commit straight to `main` with no PRs and no branch protection; the owner reviews commits. Every push to `main` deploys to production, so run lint and build first and keep each commit small, focused, and clearly described.
- Use a branch and a PR only when the owner asks (e.g. for a risky change they want to preview first).
- Never commit secrets. Use `.env.local` locally and Vercel environment variables in production.

## Data sources
- Weather, 5-day history, and the 16-day forecast come from Open-Meteo, via `src/lib/weather.ts` (cached with `"use cache"`).
- Trail and lift counts are entered by hand in `src/data/trail-status.json`. Resort sites block automated requests, and OnTheSnow's terms forbid scraping (the licensed route is the Mountain News API). Never scrape resort or OnTheSnow pages.
- Trail names for the ski log dropdown come from OpenStreetMap (ODbL, credited in the footer) and live in `src/data/trails.ts`.
- Vertical feet = runs × the average drop of a mountain's 3 biggest runs (`topRuns` in `src/data/resorts.ts`), from OpenStreetMap trail lines and USGS elevations. It is worked out from logged runs, never stored.
- Each mountain's opening day (`openingDays` in `src/data/resorts.ts`) is entered by hand every winter; the Opening Day badge needs it.
- Resort facts and official links live in `src/data/resorts.ts`.

## Product rules
- The audience is kids: use big touch targets, simple words, icons and color for meaning, and minimal text.
- Kids' privacy (COPPA): kids never have their own accounts, emails, or real names. Parents sign in with Google (Better Auth, `src/lib/auth.ts`), and only emails in `ALLOWED_PARENT_EMAILS` can. Parents create kid profiles (nickname, avatar, 4-digit PIN). Kids log in with family code, avatar, and PIN (`src/lib/family.ts`). This is a private family tool; opening it to the public would need a privacy policy and a parental-consent flow first.
- Database: Neon Postgres. Schema changes go in a new numbered file in `db/migrations/`; `npm run vercel-build` applies them before every deploy. Never edit a migration that has already been applied.
- Forecasts beyond ~7 days are uncertain. Show that in a simple, honest way (e.g. "maybe" / confidence), never as certainty.
