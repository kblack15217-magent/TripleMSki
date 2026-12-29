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
- Never commit or push directly to `main`. Work on a branch (`feat/…`, `fix/…`, `chore/…`) and open a pull request.
- Never merge PRs; the owner reviews and merges.
- Keep PRs small and focused, one feature or fix each.
- Never commit secrets. Use `.env.local` locally and Vercel environment variables in production.

## Product rules
- The audience is kids: use big touch targets, simple words, icons and color for meaning, and minimal text.
- No accounts and no collection of personal data (COPPA). Store favorites in the browser (localStorage).
- Forecasts beyond ~7 days are uncertain. Show that in a simple, honest way (e.g. "maybe" / confidence), never as certainty.
