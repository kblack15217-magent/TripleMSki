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
- Resort facts and official links live in `src/data/resorts.ts`.

## Product rules
- The audience is kids: use big touch targets, simple words, icons and color for meaning, and minimal text.
- No accounts and no collection of personal data (COPPA). Store favorites in the browser (localStorage).
- Forecasts beyond ~7 days are uncertain. Show that in a simple, honest way (e.g. "maybe" / confidence), never as certainty.
