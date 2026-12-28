# Testing

This is an Expo app (SDK 58, Expo Router, React Native Web, web only); it replaced the Next.js app on 2026-12-24. Verify changes with `npx tsc --noEmit`, `npx jest` and `npx expo export -p web` (all three must pass; CI runs them on every push to `main`). Check that Jest reports a test count: "No tests found" also exits 0. Pure logic is tested in `src/lib/__tests__`, API routes in `api/__tests__`. Expo APIs change every SDK: check the versioned docs first, and add packages with `npx expo install <pkg>`.

`e2e/` (Playwright) renders the exported app and `api/` in CI on every push to `main`, against the live database. Update it when you change a screen it covers. It checks that screens render, not that they look right, so still ask the owner to look at visual changes.

# Git workflow

Solo-maintained repo: push commits directly to `main`, no feature branches or PRs needed. This repo is public: never commit secrets.

# Never start the dev server

Do not run `npm start`, `npx expo start` or `npm run web` yourself, including via the Browser pane's preview tools. Rely on the checks above, and ask the owner to look when a change needs eyes.

# Bad connections and unsaved text

The same in every Jom app:
- A save that adds a row goes through `once()` (`src/lib/once.ts`), so trying again after a lost reply can't add it twice. Rows saved in several steps share its id (`landed`, `partId`).
- `Sheet` asks before typed text is lost. A page with a form calls `useLeaveGuard(dirty)` (`src/components/useLeaveGuard.ts`), and its returned function after a save, before navigating away.
- Text fields people name things with have a `maxLength` (60 to 120; notes 500).

# Shared UI

The stack, theme structure and base components come from JomDuit and should keep matching it. When you fix a shared component here (`ui`, `Sheet`, `Toast`, `query`, ...), say whether the other Jom apps need the same fix. The sidebar (`SideBar`, `NavigationGroups`) is identical in every Jom app, so change it in all of them or not at all; only its main button, page list and who sees which page differ. The first browser render must match the exported HTML (light theme, English, 390px); the real state follows in `useLayoutEffect`.

The brand is yellow `#eab308`, always with black on it. Yellow text is unreadable on light backgrounds, so text and icons use `colors.primaryText`. Waiting states are blue and danger is red; statuses go through `StatusPill`. Buttons on the yellow hero use the `dark` and `plain` variants.

Use the tokens in `src/theme/tokens.ts` and the components in `src/components/ui.tsx`; no one-off styles. Dialogs and pickers are `Sheet` or `Select`, destructive actions use `useConfirm()`, feedback is `toast`.

Guests can browse and play. When you add a screen, put it under `src/app/(tabs)`, add it to `PAGES` in `(tabs)/_layout.tsx` if it is not on the bottom bar, wrap it in `Protected` if it needs an account (or `AdminPage` for staff), key it by its params if it is dynamic, and add a rewrite in `vercel.json` for each dynamic route. Top-level pages go in `src/lib/navPages.ts`.

Settings work the same in every Jom app, however few there are:
- `/settings` is only a list (`src/components/SettingsList.tsx`), one row per page, with the current value beside it where that helps.
- Each setting is its own page at `/settings/<name>`, wrapped in `src/components/SettingsPage.tsx`. No collapsible groups on the Settings screen.
- The usual pages are `general` (theme, language), `account` (Jom ID, sign in or out) and `app` (install, updates; web only). Add the app's own pages beside them, and list each new page in `PAGES` in `src/app/(tabs)/_layout.tsx`.
- Change these two components in all the apps or not at all.

# Strings and data

English and Bahasa Melayu live in `src/lib/i18n/{en,ms}/<feature>.ts`; every key goes in both. The staff area, the legal pages and the career and pathway content are English only.

Screens read through `useApi('/api/...')` (the path is the cache key; call `invalidate(path)` after a write) or `useQuery` with Supabase, schema `edubridge` in the shared project `master_db`. Wrap writes in `useAction()`. Row-level security ignores rows a person may not change instead of failing, so Supabase writes go through `write(query.select('id'), message)`.

Migrations go to `master_db` only with the owner's OK.

# Project docs

Project docs live in `docs/`: PRD.md (product), TRD.md (technical), AFD.md (app flows), DBD.md (design brief), BSD.md (backend schema), IPD.md (implementation plan / roadmap). Update them when a change makes them wrong.

# API routes

All `/api/*` URLs are served by one Vercel function, `api/index.ts`, because the plan limits functions per deployment: `vercel.json` rewrites them and `api/_lib/router.ts` picks the handler in `api/_routes/`. Add a route there by hand. Handlers check the caller themselves; most call the `edubridge.api_*` database functions with the caller's session token, and those enforce roles. The service-role key is only used in `api/`: never import `api/` from `src/`, and never give a secret an `EXPO_PUBLIC_` name. Imports inside `api/` need the `.js` ending. A response that depends on who is asking must not be `public` in `Cache-Control`.

# Scores and roles

Only the `edubridge.api_*` database functions write attempts, topic progress, XP and achievements. The database refuses those writes from a browser, and people can't change their own XP or school role, so never try to write them from `src/`. Correct answers must never reach a player before they check or submit.
