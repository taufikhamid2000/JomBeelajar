# JomBeelajar: Implementation Plan (IPD)

## Status
Live at https://jombeelajar.taufikhamid.com. JomBeelajar-API runs on Render's free tier.

## Done
- [x] Browsing, quiz player with feedback, scoring on the server, XP, levels, streaks, achievements
- [x] Quiz authoring, verification and audit comments
- [x] Student and school leaderboards, school pages, profiles
- [x] Career guidance and education pathways
- [x] Staff area
- [x] Shared Jom ID session
- [x] Moved from Next.js to the shared Jom stack and design, in English and Bahasa Melayu (2026-12-24)
- [x] Scores, progress, XP and school roles can't be changed from a browser (2026-12-24)
- [x] Shared Jom sidebar, headers and docs (2026-12-24)
- [x] CI and browser tests, including signed in

## Next
1. **Keep JomBeelajar-API awake:** an outside uptime monitor, or a paid Render plan.
2. **Clean up test content:** some courses and quiz questions are placeholders.
3. **Let admins moderate** comments, quizzes and accounts. Needs a migration.
4. **Decide on rewards and suggestions.** Both need tables before anything can be saved.
5. **Capture the `edubridge` schema** in a baseline, so a fresh database can be built.
6. **Profile photo uploads.** Needs a storage bucket.

## Backlog
- Accessibility review
- Use the saved XP rules and site settings, or drop that page
- Check `docs/database/` and `docs/CONTRIBUTING.md` against the current app

## Definition of done
- `npx tsc --noEmit`, `npx jest` and `npx expo export -p web` pass, and the browser tests are green after the push.
- A schema change has its own migration with undo steps, and JomBeelajar-API is updated if it is affected.
- Docs are updated when a change makes them wrong.
- Pushed to `main`.
