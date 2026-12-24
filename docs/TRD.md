# JomBeelajar — Technical Requirements (TRD)

> Drafted from the codebase. `TODO: confirm` marks inferred items.

## Stack
| Layer | Choice |
|---|---|
| Framework | Expo SDK 58, Expo Router, React Native Web (static export, web only) |
| Language | TypeScript 6 |
| UI | Shared Jom components and tokens (`src/components`, `src/theme`), Ionicons |
| Client data | `useQuery`/`useApi` (`src/lib/query.ts`, `src/lib/api.ts`), a small cache of our own |
| Auth / DB | Supabase (`@supabase/ssr`, `supabase-js`), schema `edubridge` |
| Server routes | One Vercel function, `api/index.ts`, with handlers in `api/_routes` |
| Business logic | JomBeelajar-API (ASP.NET Core .NET 10 on Render); see BSD |
| Tests | Jest (`src/lib/__tests__`, `api/__tests__`), Playwright smoke (`e2e/`) |
| Hosting | Vercel, region `sin1` (`vercel.json`) |

## Architecture
```
Browser ──► static pages on Vercel, plus /api/* (one function)
              ├─► Supabase (session, a few direct reads: dashboard, profile, user stats)
              └─► JomBeelajar-API on Render (Bearer = Supabase access token) ──► Supabase Postgres
```
- The browser calls same-origin `/api/*` and Supabase (under RLS), never the backend API.
- `vercel.json` rewrites `/api/<path>` to `/api?__path=<path>`; `api/_lib/router.ts` picks the handler. One function because the plan limits functions per deployment.
- All backend calls go through `api/_lib/backend.ts` (typed functions over one `apiFetch`). Handlers get the token from `api/_lib/serverSession.ts`.
- Pages are exported in light theme and English, and take on the visitor's own settings before the first paint. Dynamic routes are served by rewrites.
- The browser client refreshes the session; there is no middleware.
- **Jom ID:** `src/lib/jomId.ts` (browser) and `api/_lib/cookie-options.ts` (server) put the session cookie on `.taufikhamid.com`, and host-only elsewhere.

## Auth and access
- Sign-in via shared Jom ID; guests may browse and play, submitting an attempt needs a session (401 otherwise).
- Roles `user` / `moderator` / `admin` enforced by the API (`Moderator`, `Admin` policies). `usePermissions()` only decides what to show; teachers may moderate their own school.
- The API validates Supabase-issued JWTs.

## Environment variables
| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase client. The build copies them to `EXPO_PUBLIC_*`, which also works |
| `SUPABASE_URL` | Server-only fallback for the URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only; privileged/admin calls |
| `SUPABASE_DB_URL` | `scripts/apply-migrations.mjs` only |
| `JOMBEELAJAR_API_URL` | Base URL of the API (`https://jombeelajar-api.taufikhamid.com`) |
| `E2E_TEST_EMAIL`, `E2E_TEST_PASSWORD` | Signed-in Playwright specs (optional) |

## Build, test, deploy
- `npx tsc --noEmit`, `npx jest`, `npx expo export -p web`; `npm run test:e2e` after an export.
- CI (GitHub Actions): `ci.yml` (the three checks above), `e2e.yml` (Playwright on push to `main`; uses repo secrets), `keepalive.yml` (see risks).
- Deploy: Vercel Git integration from `main`.

## Constraints and risks
- **Render cold starts.** The API runs on Render's free tier and sleeps after ~15 min idle. A cold start can take far longer than a Vercel function limit.
- **8s fail-fast timeout.** `api/_lib/backend.ts` sets `API_TIMEOUT_MS = 8000` via `AbortSignal.timeout`, kept under Vercel Hobby's 10s limit. Added because Vercel functions were timing out while the API was asleep; a timeout now surfaces as a handled `TimeoutError` instead of a platform error. Reads retry twice, and screens explain a slow first load.
- **Keepalive is unreliable.** `.github/workflows/keepalive.yml` pings `/health` every 10 min (cron `*/10`), but GitHub scheduled runs are delayed or skipped, so the API can still sleep. It only emits a warning on a non-200.
- Vercel Hobby's 10s limit may still affect other slow routes. `TODO: confirm` current plan and limits.
- Schema source of truth is `supabase/migrations`, but the app reads schema `edubridge` while the migrations create `public.*` tables; see BSD.
- **Row-level security is narrower than the staff area.** Admins can't disable accounts, delete other people's comments or delete quizzes they didn't create.
- The trigger `lock_user_profile_columns` stops people changing their own XP, level, streak, account status or school role on `user_profiles`. Only the quiz server (connected as `postgres`) and the service role write topic progress, achievements and the system log; admins can also change `quiz_attempts`.
- Some reads go straight to Supabase and others via the API; two data paths to keep consistent.
- `TODO: confirm` performance/availability targets.
