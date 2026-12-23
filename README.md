# JomBeelajar

[![CI](https://github.com/taufikhamid2000/JomBeelajar/actions/workflows/ci.yml/badge.svg)](https://github.com/taufikhamid2000/JomBeelajar/actions/workflows/ci.yml)
[![E2E](https://github.com/taufikhamid2000/JomBeelajar/actions/workflows/e2e.yml/badge.svg)](https://github.com/taufikhamid2000/JomBeelajar/actions/workflows/e2e.yml)

A gamified learning platform for Malaysian SPM students: browse subjects, chapters and topics, take quizzes, earn XP and achievements, and climb the leaderboards.

**Live site:** https://jombeelajar.taufikhamid.com

Sign-in uses the shared Jom ID account. Anyone can browse and play; saving scores, creating quizzes and your profile need a session. The app is in English and Bahasa Melayu.

## Try the demo

The sign-in page has a **Try the demo, no account needed** button. It starts a Supabase anonymous session and opens your courses with no email or password. It is the quickest way to look around the signed-in app. Guest sessions are not tied to a Jom ID account.

## Tech stack

- Expo SDK 58 with Expo Router and React Native Web, TypeScript, sharing its design with the other Jom apps
- Supabase (auth + Postgres) with a shared cross-app session cookie
- ASP.NET Core API (JomBeelajar-API, hosted on Render) for quiz and content logic
- One Vercel function for every `/api/*` route
- Jest and Playwright smoke tests; CI on GitHub Actions, plus a scheduled keepalive ping for the API

See [docs/TRD.md](docs/TRD.md) for how the pieces fit together.

## Run locally

Requires Node.js 24 and a Supabase project whose schema matches `supabase/migrations`.

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run web
```

Environment variables (see `.env.example`):

| Variable | Needed for |
| --- | --- |
| `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Everything |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only admin features |
| `SUPABASE_URL` | Optional server-side fallback for the Supabase URL |
| `JOMBEELAJAR_API_URL` | Calls to the JomBeelajar API |
| `SUPABASE_DB_URL` | `scripts/apply-migrations.mjs` only |
| `E2E_TEST_EMAIL`, `E2E_TEST_PASSWORD` | Signed-in E2E specs (optional) |

Other commands:

```bash
npx tsc --noEmit
npx jest
npx expo export -p web   # static build in dist/
npm run test:e2e         # Playwright, after an export
```

## Documentation

See [docs/README.md](docs/README.md) for the index.

---
Built by [Muhammad Taufik](https://taufikhamid.com)
