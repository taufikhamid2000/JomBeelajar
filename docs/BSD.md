# JomBeelajar: Backend Schema (BSD)

The live database is the authority. Checked against it on 2026-12-24.

## Where it lives
- **Database:** Supabase Postgres, project `master_db`, shared with the other Jom apps. This app uses schema `edubridge`.
- **Functions:** `edubridge.api_*` score quizzes and check roles, called with the caller's own token. `bj_*` are their helpers, and nobody can call those directly. They replaced JomBeelajar-API, a separate server on Render, on 2026-12-28.
- **This repo:** `supabase/migrations`, and `api/_lib/backend.ts`, which wraps those functions and the public reads.

## Tables
`subjects → chapters → topics → quizzes → questions → answers`

| Table | Key columns | Notes |
|---|---|---|
| `subjects` | name, slug, description, icon, category, order_index, is_disabled | |
| `chapters` | subject_id, form, name, description, order_index | |
| `topics` | chapter_id, name, description, difficulty_level, time_estimate_minutes, order_index | |
| `quizzes` | topic_id, name, created_by (text), verified, verified_by, verified_at, verification_feedback, time_limit, difficulty, is_public | `time_limit` in seconds, 900 by default; difficulty is `beginner`, `intermediate` or `advanced` |
| `questions` | quiz_id, text, type, order_index | `radio` or `checkbox` |
| `answers` | question_id, text, is_correct, order_index | |
| `quiz_attempts` | quiz_id, user_id, score, correct_answers, total_questions, time_taken, completed, quiz_title, subject, topic, is_verified_quiz | |
| `user_topic_progress` | user_id, topic_id, status, score, attempts, last_attempted_at | |
| `user_profiles` | id, display_name, avatar_url, xp, level, streak, daily_xp, weekly_xp, last_quiz_date, is_disabled, school_id, school_role, is_school_visible | `school_role` is `student`, `teacher`, `admin` or empty |
| `user_roles` | user_id (unique), role | `user`, `moderator` or `admin`. The service owner in Jom ID (`jomid.owners`) was made an admin by `20261229100000_owner_is_admin.sql` |
| `achievements`, `achievement_catalog` | title, description, icon, type, progress | Awards keep their own copy of the catalog text |
| `schools`, `school_stats`, `school_stats_history` | details, averages, monthly snapshots | |
| `career_comments`, `pathway_comments` | career_id or pathway_id, user_id, author_name, comment, is_anonymous | Ids refer to `src/lib/content`. Anonymous ones never keep a name |
| `career_pathways`, `career_subject_requirements` | | Not read by the app, which uses `src/lib/content` |
| `quiz_audit_comments`, `question_audit_comments`, `answer_audit_comments`, `quiz_verification_log` | | Review trail |
| `site_config` | id, config | `general` and `gamification`; saved from the staff area, not read yet |
| `admin_logs`, `system_logs`, `auth_logs`, `user_sessions`, `oauth_connections` | | |
| `mv_user_dashboard_stats` | | Materialized view behind `/me/stats` |

There is no table for reward claims or suggestions, and no storage bucket for profile photos.

## RLS
On for every table.

| Data | Read | Write from a browser |
|---|---|---|
| Content, schools, career data | Everyone | Admins |
| `answers` | Admins; other staff and authors go through the `api_*` functions | Admins |
| `quizzes` | Everyone | Admins can add; people can delete their own. Everything else goes through the `api_*` functions |
| `quiz_attempts` | Own, or admin | Admins |
| `user_topic_progress` | Own | Nobody |
| `achievements` | Everyone | Nobody |
| `user_profiles` | Everyone | Own name, photo, school and visibility |
| `user_roles` | Own | Nobody; admins use `/api/admin/users` |
| Comments | Everyone, except `user_id`, which nobody can read | Add, and change or delete your own |
| `system_logs` | Own, or admin | Admins can delete |
| `site_config` | Everyone | Admins can update |

## Functions and triggers
| Name | Purpose |
|---|---|
| `lock_user_profile_columns()` | Trigger on `user_profiles`. For browser roles, refuses changes to XP, level, streak, account status and school role, and to a teacher's school; new rows start from zero |
| `strip_anonymous_author()` | Trigger on both comment tables: saves "Anonymous" as the name of an anonymous comment |
| `my_comment_ids()` | The caller's own comments, so the app can offer Delete. Signed-in people only |
| `trigger_update_school_stats()` | After changes to `quiz_attempts`, refreshes school statistics |
| `api_*` | Playing, making and reviewing quizzes, the content tree, schools, badges, my progress. An error's HTTP status is its code: `PT403` is a 403. `api_submit_attempt` allows 30 attempts in 10 minutes |
| `get_random_topic()` | Behind `/api/topics/random` |
| `is_current_user_admin()`, `check_if_user_is_admin()` | Used by policies |
| `jomid_joined_jombeelajar()` | Tells Jom ID whether someone has a profile here |
| `jomid_waiting_jombeelajar()` | How many quizzes nobody has reviewed, for the Admin page in Jom ID. Browsers can't call it |

## Conventions
- UUID keys, `timestamptz`, snake_case, check constraints instead of enum types.
- One timestamped, repeatable SQL file per change, with undo steps. Never edit one that has been applied. Apply only with the owner's OK.
- Browser writes add `.select('id')`, because row-level security skips refused rows without an error.

## Gotchas
- The older migrations create tables in `public`, while the live ones are in `edubridge`, and some live columns are in no migration. A fresh database can't be rebuilt from this folder alone.
- No foreign keys to other apps; only `auth.users` is shared.
- `quizzes.created_by` is text, unlike other user ids.
- A quiz with attempts or questions can't be deleted until those are gone.
- Guests can only open verified public quizzes. Anything that offers a quiz has to follow that.
