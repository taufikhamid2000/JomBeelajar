# JomBeelajar: Technical Requirements (TRD)

## Stack
| Layer | Choice |
|---|---|
| Framework | Expo SDK 58, Expo Router, React Native Web (static export, web only) |
| Language | TypeScript 6 |
| UI | Shared Jom components and tokens (`src/components`, `src/theme`), Ionicons |
| Client data | `useQuery` and `useApi` (`src/lib/query.ts`, `src/lib/api.ts`), a small cache of our own |
| Auth, database | Supabase (`@supabase/ssr`, `supabase-js`), schema `edubridge` |
| Server routes | One Vercel function, `api/index.ts`, with handlers in `api/_routes` |
| Business logic | JomBeelajar-API, ASP.NET Core on Render; see BSD |
| Tests | Jest (`src/lib/__tests__`, `api/__tests__`), Playwright (`e2e/`) |
| Hosting | Vercel, region `sin1` |

## Architecture
```
Browser ──► static pages on Vercel
        ├─► /api/* (one Vercel function) ──► JomBeelajar-API on Render ──► Postgres
        │                                └─► Supabase
        └─► Supabase, under row-level security
```
- The browser never calls JomBeelajar-API itself.
- `vercel.json` rewrites `/api/<path>` to `/api?__path=<path>`, and `api/_lib/router.ts` picks the handler. One function because the plan limits functions per deployment.
- Calls to JomBeelajar-API go through `api/_lib/backend.ts`, with the person's own token.
- Pages are exported in light theme and English, and take on the visitor's settings before the first paint. Rewrites serve the dynamic routes.
- `overrides` in `package.json` hold `cross-spawn`, `css-select`, `css-what` and `domutils` at patched versions. Drop them once Expo and react-native-svg catch up.

## Auth and access
- Jom ID: `src/lib/jomId.ts` (browser) and `api/_lib/cookie-options.ts` (server) put the session cookie on `.taufikhamid.com`, and host-only elsewhere. The browser client refreshes it; there is no middleware.
- Guests browse and play. Submitting an attempt needs a session.
- JomBeelajar-API enforces the user, moderator and admin roles, and teachers' limits to their own school. Handlers that use the admin key check for an admin themselves. `usePermissions()` only decides what to show.
- The database refuses score, progress, XP and role changes from a browser; see BSD.

## Environment variables
| Variable | Purpose |
|---|---|
| `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Supabase in the browser |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | The names Vercel uses for the same two; the build copies them |
| `SUPABASE_URL` | Optional URL for the admin client |
| `SUPABASE_SERVICE_ROLE_KEY` | Admin key, server only |
| `JOMBEELAJAR_API_URL` | Address of JomBeelajar-API |
| `NEXT_PUBLIC_LOG_LEVEL` | `debug` makes `api/` log more |
| `ADMIN_MIGRATIONS_ENABLED` | Turns on `/api/admin/migrations`; always off in production |
| `SUPABASE_DB_URL` | `scripts/apply-migrations.mjs` only |
| `E2E_TEST_EMAIL`, `E2E_TEST_PASSWORD`, `E2E_BASE_URL` | Browser tests |

## Build, test, deploy
- Checks: `npx tsc --noEmit`, `npx jest`, `npx expo export -p web`.
- GitHub Actions: `ci.yml` runs the checks, `e2e.yml` runs Playwright on every push to `main` against the live quiz server, `keepalive.yml` pings JomBeelajar-API.
- Vercel deploys `main`.

## Constraints and risks
- **JomBeelajar-API sleeps** after about 15 idle minutes on Render's free tier, and waking takes longer than a Vercel function may run. Calls give up after 8 seconds, reads retry twice, and screens explain a slow first load, but the first visitor may still see an error.
- **The keepalive job is unreliable.** It asks for every 10 minutes; GitHub runs it hours apart.
- The staff area can do less than its screens suggest: admins can't disable accounts, or delete other people's comments or quizzes. The database doesn't allow it yet.
- Some reads go straight to Supabase and others through JomBeelajar-API, so two paths have to agree.
- The migrations don't fully rebuild the live schema; see BSD.
- Browser tests depend on the live quiz server and its data.
