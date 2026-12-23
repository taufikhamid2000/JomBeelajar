# JomBeelajar — Implementation Plan (IPD)

> A living roadmap. Update it when work ships or priorities change. Status is inferred from the repo; `TODO: confirm` priorities with the owner.

## Status: live on Vercel (https://jombeelajar.taufikhamid.com), API on Render free tier

## Done
- [x] Subject, chapter, topic, quiz browsing and quiz player with per-question feedback
- [x] Server-side scoring, XP, levels, streaks, topic progress, achievements
- [x] Quiz authoring, moderator verification, audit comments
- [x] Leaderboards (students, schools), school pages, profiles
- [x] Career guidance and education pathway pages
- [x] Rewards page (claims closed)
- [x] Moved from Next.js to the shared Jom Expo stack and design, in English and Bahasa Melayu (2026-12-24)
- [x] Admin panel (content, quizzes, users, achievements, schools, logs)
- [x] Jom ID shared session (`.taufikhamid.com`) and `jomid_joined_jombeelajar()`
- [x] CI: type check, Jest, web export, Playwright smoke; keepalive cron for the API
- [x] 8s fail-fast API timeout ("Fail fast when the API is cold-starting")
- [x] Docs (PRD, TRD, AFD, DBD, BSD, IPD)

## Next (suggested order) `TODO: confirm`
1. **Limit what people can change on their own `user_profiles` row** (today `xp` and `school_role` too), and let admins moderate comments, quizzes and accounts. Needs a migration.
2. **Make the API reliably awake:** consider a second pinger (e.g. an external uptime monitor) or a paid Render plan; the GitHub cron alone is unreliable.
3. **Capture the `edubridge` schema** (and columns such as quizzes difficulty/is_public, rewards tables) in migrations or a baseline so a fresh database can be rebuilt.
4. **Signed-in E2E:** set `E2E_TEST_EMAIL` / `E2E_TEST_PASSWORD` in CI so the dashboard and profile specs run.
5. **Decide on rewards and contributions:** both need tables before claims and suggestions can be saved.
6. **Reconcile docs:** stale material under `docs/archive/`; `docs/archive/nextjs/` describes the old app; check `docs/database/` against the live schema.
7. **Accessibility review.**

## Backlog / ideas
`TODO: confirm`

## Definition of done
- `npx tsc --noEmit`, `npx jest` and `npx expo export -p web` pass.
- Schema changes: idempotent migration in `supabase/migrations`, RLS policy, and the API repo updated if endpoints change.
- Docs updated when a change makes them wrong.
- Commit straight to `main`.
