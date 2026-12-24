# JomBeelajar

[![CI](https://github.com/taufikhamid2000/JomBeelajar/actions/workflows/ci.yml/badge.svg)](https://github.com/taufikhamid2000/JomBeelajar/actions/workflows/ci.yml)
[![E2E](https://github.com/taufikhamid2000/JomBeelajar/actions/workflows/e2e.yml/badge.svg)](https://github.com/taufikhamid2000/JomBeelajar/actions/workflows/e2e.yml)

## Overview
A gamified learning web app for Malaysian Form 4 and Form 5 (SPM) students, live at https://jombeelajar.taufikhamid.com. One of the Jom apps, which share a design and a Jom ID sign-in. Anyone can browse and play; saving scores, creating quizzes and having a profile need an account. "Try the demo" on the sign-in page starts one without an email.

## Features
- Quizzes by subject, chapter and topic, with feedback after each answer
- XP, levels, streaks and achievements; student and school leaderboards
- SPM career guidance and education pathways, with comments
- Quiz authoring, and a staff area to verify quizzes and manage content
- English and Bahasa Melayu, light and dark

## Tech stack
- Expo SDK 58, Expo Router and React Native Web, exported as a static site; TypeScript
- Supabase for accounts and data
- JomBeelajar-API (ASP.NET Core, on Render) for quiz scoring and content
- One Vercel function for every `/api/*` route
- Jest and Playwright

More in [docs/](docs/README.md).

## Getting started
Needs Node.js 24 and a Supabase project with the `edubridge` schema.

```bash
npm ci
cp .env.example .env.local   # then fill in the values
npm run web
```

`npm run web` serves the screens only. `/api/*` runs on Vercel, or locally through `npx tsx e2e/serve.ts` after an export.

## Checks
```bash
npx tsc --noEmit
npx jest
npx expo export -p web
npm run test:e2e         # Playwright, after an export
```

## Deployment
Vercel builds and deploys every push to `main`. GitHub Actions runs the checks and the browser tests, and a scheduled job pings the API to keep it awake.

---
Built by [Muhammad Taufik](https://taufikhamid.com)
