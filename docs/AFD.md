# JomBeelajar: App Flow (AFD)

## Route map
- **Anyone:** `/` (landing for guests, courses when signed in), `/auth`, `/auth/logout`, `/dashboard`, quiz browsing and play, `/leaderboard`, `/leaderboard/schools`, `/schools/[id]`, `/profile/[userId]`, `/career-guidance`, `/career-guidance/contribute`, `/education-pathway`, `/rewards`, `/settings` (a list), `/settings/general`, `/settings/account`, `/settings/app`, `/more`, `/about`, `/api-docs`, `/privacy`, `/terms`
- **Signed in:** `/profile`, `/quiz/[subject]/[topic]/create`, `.../[quizId]/questions`. Guests go to `/auth?redirect=…` and come back.
- **Teachers, moderators, admins:** `/admin`, `/admin/quizzes` (`all`, `pending`, `new`, `[quizId]/audit`, `preview`, `questions`)
- **Moderators, admins:** `/admin/content`, `/admin/content/[kind]/[id]`, `/admin/achievements`
- **Admins:** `/admin/users`, `/admin/users/[id]`, `/admin/schools`, `/admin/comments`, `/admin/analytics`, `/admin/quizzes/stats`, `/admin/logs`, `/admin/settings`, `/admin/make-admin`, `/admin/migrations`
- **Old addresses that still work:** `/login`, `/pages/quiz/…`, `/profile?userId=…`, `/rewards/success`, `/admin/content/quizzes/[id]`
- **`/api/*`:** listed in `api/_lib/router.ts`

## Flows
1. **Sign in.** `/auth` → Jom ID, email or demo → back to where you were, or `/dashboard`. A session from another Jom app works straight away. Signing out signs out of every Jom app.
2. **Play a quiz.** Subject → chapter → topic → quiz, or "Random quiz" in the sidebar or on Learn, which picks from verified public quizzes. Each answer is checked as you go. When the time runs out the quiz is submitted. Guests get feedback but no score.
3. **Score.** Submit → JomBeelajar-API scores it → results. Passing a verified quiz with 70% or more gives 50 XP and completes the topic. The profile row is created the first time someone opens their profile.
4. **Create a quiz.** Topic → name, difficulty, time limit, visibility → questions. It starts unverified.
5. **Moderate.** Review queue → audit, questions, preview → comment, then verify, unverify or reject. Every decision is logged.
6. **Leaderboards.** Students by period, schools by average score. A school page lists only students who chose to show their school.
7. **Plan ahead.** Career guidance and education pathways; anyone can comment. The suggestion forms save nothing.

## Error handling
- A failed read shows a retry; a slow first load explains that the server is waking. A failed write shows a toast.
- If a quiz can't be submitted, the answers stay on screen.
- Handlers pass on 401, 403, 404 and 409 from JomBeelajar-API and hide other details behind a general message.
- Unknown addresses get `public/404.html`.
