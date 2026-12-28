# JomBeelajar: Product Requirements (PRD)

## Summary
A gamified learning web app for Malaysian SPM students: browse subjects, chapters and topics, take quizzes, earn XP and achievements, and climb student and school leaderboards. Live at https://jombeelajar.taufikhamid.com. One of the Jom apps, with shared sign-in through Jom ID.

## Problem
SPM revision material is scattered and unengaging. Short quizzes with XP, streaks and leaderboards make practice a habit. (Inferred; the owner has not confirmed the wording.)

## Target users
- Form 4 and Form 5 students, and students retaking SPM.
- Quiz authors, and the teachers, moderators and admins who check content.
- Guests, who can browse and play without an account.

## Goals
1. Quick practice: pick a subject, chapter and topic, or a random quiz, and play.
2. Students come back: XP, levels, streaks, achievements, leaderboards.
3. Trustworthy content: only verified quizzes give XP.
4. Help with next steps: career guidance and education pathways.

## Non-goals
- Alignment with any examination board.
- App store builds from this repo; the Android app is separate.

## Features
| Area | Description | Route |
|---|---|---|
| Landing, sign-in | Public landing with a question to try; Jom ID, email or demo sign-in | `/`, `/auth` |
| Learn | Courses, progress, weekly goal, badges, recent activity, random quiz or topic | `/dashboard` |
| Quizzes | Chapters, topics, quiz list, player with feedback, results | `/quiz/[subject]/chapters`, `/quiz/[subject]/[topic]`, `.../play/[quizId]` |
| Authoring | Create a quiz and its questions (single or multiple choice) | `.../[topic]/create`, `.../[quizId]/questions` |
| Profile | Own and public profiles, achievements, created quizzes | `/profile`, `/profile/[userId]` |
| Leaderboards | Students and schools, with school pages | `/leaderboard`, `/leaderboard/schools`, `/schools/[id]` |
| Career guidance | Careers by SPM subject, comments. The suggestion form is a preview that saves nothing | `/career-guidance`, `/career-guidance/contribute` |
| Education pathway | Routes after SPM, comments. The suggestion form is a preview that saves nothing | `/education-pathway` |
| Rewards | Reward tiers and who qualifies. Claims are closed: nothing stores them, so no bank details are collected | `/rewards` |
| Staff area | Review queue, quizzes, content, achievements, users, schools, comments, analytics, logs, settings | `/admin/*` |
| Settings, info | Theme, language, install; about, API, privacy, terms, research PDF | `/settings`, `/about`, `/api-docs`, `/privacy`, `/terms` |

## Key requirements
- **Answers stay hidden:** correct answers never reach a player before they check or submit.
- **Scores can be trusted:** only the database's own functions write attempts, progress, XP and achievements.
- **Verified content:** unverified quizzes give no XP. Moderators verify, audit and comment.
- **Roles:** user, moderator, admin, and teachers for their own school.
- **Languages:** English and Bahasa Melayu for students; the staff area is English only.
- **One identity:** a Jom ID session works across `*.taufikhamid.com`.

## Success metrics
None agreed. Suggested: weekly active students, attempts per active student, verified quizzes per subject.

## Open questions
- Rewards: when do claims open, what is paid, to whom, and under what rules?
- Should career and pathway suggestions be saved, and who reviews them?
- Is the Android app at feature parity?
