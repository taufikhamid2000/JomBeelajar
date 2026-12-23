# JomBeelajar — App Flow (AFD)

> Drafted from the codebase routes.

## Route map
- **Anyone:** `/` (landing for guests, courses when signed in), `/auth`, `/dashboard` (courses), quiz browsing and play, `/leaderboard`, `/leaderboard/schools`, `/schools/[id]`, `/profile/[userId]`, `/career-guidance`, `/career-guidance/contribute`, `/education-pathway`, `/rewards`, `/settings`, `/more`, `/about`, `/api-docs`, `/privacy`, `/terms`
- **Signed in:** `/profile`, `/quiz/[subject]/[topic]/create`, `.../[quizId]/questions`. Guests are sent to `/auth?redirect=…` and come back.
- **Staff** (moderators and teachers see the quiz review screens, moderators also content and achievements, admins everything): `/admin`, `/admin/content` (+ subjects, chapters, topics, quizzes by id), `/admin/quizzes` (`all`, `pending`, `stats`, `new`, `[quizId]/audit|preview|questions`), `/admin/users`, `/admin/achievements`, `/admin/schools`, `/admin/comments`, `/admin/logs`, `/admin/settings`, `/admin/migrations`, `/admin/make-admin`
- **Route handlers (`/api/*`):** achievements, admin, answers, auth, dashboard, leaderboard, me, profile, questions, quiz, quizzes, quizzes-list, schools, subjects, topics, user, user-stats

## Flow 1 — Sign-in
```
Landing (/) or protected page ──► /auth ──► Jom ID session ──► /dashboard
Already signed in on another Jom app ──► shared cookie (.taufikhamid.com) ──► signed in
/auth/logout ──► clears the session everywhere
```

## Flow 2 — Browse and play a quiz
```
Subject ──► chapters ──► topic ──► quiz list ──► play
Play: GET /api/quiz/[id] (no answer key) ──► answer a question ──► POST .../check (per-question feedback)
  ──► finish ──► POST .../submit (needs session, else 401) ──► API scores ──► result screen
```
Guests can play and get feedback; only signed-in users get a recorded attempt. Unverified quizzes award no XP or progress.

## Flow 3 — Progress and rewards
Attempt scored ──► XP, level, streak, topic progress, achievements update ──► dashboard, profile, leaderboards. The rewards page shows the tiers and which all-time ones you qualify for. Claims are closed.

## Flow 4 — Author a quiz
`.../[topic]/create` (name, difficulty, time limit, public flag) ──► add questions and answers (author view includes `isCorrect`) ──► quiz starts unverified ──► awaits a moderator.

## Flow 5 — Moderation
Admin pending list ──► preview ──► audit comments on quiz/question/answer (suggestion, issue, approved, rejected) ──► verify / unverify (logged in the verification log) ──► quiz counts for XP.

## Flow 6 — Leaderboards and schools
Leaderboard (all-time or weekly), school leaderboard, school page with stats; a profile can link a school and set visibility.

## Flow 7 — Career and pathways
Career guidance and education pathway pages list options; anyone can comment. The contribution forms are previews and save nothing.

## Error handling
Route handlers map API `404`/`403` to proper responses. An API timeout (8s) or failure surfaces as a handled error. Screens show a retry, or a toast for a failed write; if a quiz can't be submitted the answers stay on screen.
