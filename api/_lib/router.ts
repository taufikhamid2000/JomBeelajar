import { NextResponse, withRequest } from './http.js';
import * as achievements from '../_routes/achievements.js';
import * as dashboard from '../_routes/dashboard.js';
import * as leaderboard from '../_routes/leaderboard.js';
import * as me from '../_routes/me.js';
import * as profile from '../_routes/profile.js';
import * as quiz from '../_routes/quiz.js';
import * as quizzes_list from '../_routes/quizzes-list.js';
import * as schools from '../_routes/schools.js';
import * as subjects from '../_routes/subjects.js';
import * as user from '../_routes/user.js';
import * as user_stats from '../_routes/user-stats.js';
import * as admin_audit_summary from '../_routes/admin.audit-summary.js';
import * as admin_chapters from '../_routes/admin.chapters.js';
import * as admin_content_tree from '../_routes/admin.content-tree.js';
import * as admin_make_admin from '../_routes/admin.make-admin.js';
import * as admin_migrations from '../_routes/admin.migrations.js';
import * as admin_subjects from '../_routes/admin.subjects.js';
import * as admin_topics from '../_routes/admin.topics.js';
import * as admin_users from '../_routes/admin.users.js';
import * as auth_logout from '../_routes/auth.logout.js';
import * as auth_refresh_session from '../_routes/auth.refresh-session.js';
import * as leaderboard_schools from '../_routes/leaderboard.schools.js';
import * as me_progress from '../_routes/me.progress.js';
import * as quizzes_random from '../_routes/quizzes.random.js';
import * as topics_random from '../_routes/topics.random.js';
import * as achievements_by_achievementId from '../_routes/achievements.[achievementId].js';
import * as answers_by_answerId from '../_routes/answers.[answerId].js';
import * as profile_by_userId from '../_routes/profile.[userId].js';
import * as questions_by_questionId from '../_routes/questions.[questionId].js';
import * as quiz_by_quizId from '../_routes/quiz.[quizId].js';
import * as schools_by_id from '../_routes/schools.[id].js';
import * as subjects_by_slug from '../_routes/subjects.[slug].js';
import * as topics_by_topicId from '../_routes/topics.[topicId].js';
import * as admin_quizzes_verify from '../_routes/admin.quizzes.verify.js';
import * as me_progress_summary from '../_routes/me.progress.summary.js';
import * as admin_chapters_by_id from '../_routes/admin.chapters.[id].js';
import * as admin_subjects_by_id from '../_routes/admin.subjects.[id].js';
import * as admin_topics_by_id from '../_routes/admin.topics.[id].js';
import * as answers_by_answerId_comments from '../_routes/answers.[answerId].comments.js';
import * as profile_by_userId_achievements from '../_routes/profile.[userId].achievements.js';
import * as profile_by_userId_quizzes from '../_routes/profile.[userId].quizzes.js';
import * as questions_by_questionId_answers from '../_routes/questions.[questionId].answers.js';
import * as questions_by_questionId_comments from '../_routes/questions.[questionId].comments.js';
import * as quiz_by_quizId_author from '../_routes/quiz.[quizId].author.js';
import * as quiz_by_quizId_check from '../_routes/quiz.[quizId].check.js';
import * as quiz_by_quizId_comments from '../_routes/quiz.[quizId].comments.js';
import * as quiz_by_quizId_questions from '../_routes/quiz.[quizId].questions.js';
import * as quiz_by_quizId_submit from '../_routes/quiz.[quizId].submit.js';
import * as quiz_by_quizId_verification_log from '../_routes/quiz.[quizId].verification-log.js';
import * as quiz_by_quizId_verify from '../_routes/quiz.[quizId].verify.js';
import * as subjects_by_slug_chapters from '../_routes/subjects.[slug].chapters.js';
import * as subjects_by_slug_chapters_with_topics from '../_routes/subjects.[slug].chapters-with-topics.js';
import * as admin_users_by_userId_achievements from '../_routes/admin.users.[userId].achievements.js';
import * as answers_by_answerId_comments_by_commentId from '../_routes/answers.[answerId].comments.[commentId].js';
import * as questions_by_questionId_comments_by_commentId from '../_routes/questions.[questionId].comments.[commentId].js';
import * as quiz_by_quizId_comments_by_commentId from '../_routes/quiz.[quizId].comments.[commentId].js';

type Handler = (request: Request, context: { params: Promise<any> }) => Promise<Response>;

// Fixed names come before [params] of the same length, so /topics/random is not read as a topic id.
const ROUTES: [string, object][] = [
  ['achievements', achievements],
  ['dashboard', dashboard],
  ['leaderboard', leaderboard],
  ['me', me],
  ['profile', profile],
  ['quiz', quiz],
  ['quizzes-list', quizzes_list],
  ['schools', schools],
  ['subjects', subjects],
  ['user', user],
  ['user-stats', user_stats],
  ['admin/audit-summary', admin_audit_summary],
  ['admin/chapters', admin_chapters],
  ['admin/content-tree', admin_content_tree],
  ['admin/make-admin', admin_make_admin],
  ['admin/migrations', admin_migrations],
  ['admin/subjects', admin_subjects],
  ['admin/topics', admin_topics],
  ['admin/users', admin_users],
  ['auth/logout', auth_logout],
  ['auth/refresh-session', auth_refresh_session],
  ['leaderboard/schools', leaderboard_schools],
  ['me/progress', me_progress],
  ['quizzes/random', quizzes_random],
  ['topics/random', topics_random],
  ['achievements/[achievementId]', achievements_by_achievementId],
  ['answers/[answerId]', answers_by_answerId],
  ['profile/[userId]', profile_by_userId],
  ['questions/[questionId]', questions_by_questionId],
  ['quiz/[quizId]', quiz_by_quizId],
  ['schools/[id]', schools_by_id],
  ['subjects/[slug]', subjects_by_slug],
  ['topics/[topicId]', topics_by_topicId],
  ['admin/quizzes/verify', admin_quizzes_verify],
  ['me/progress/summary', me_progress_summary],
  ['admin/chapters/[id]', admin_chapters_by_id],
  ['admin/subjects/[id]', admin_subjects_by_id],
  ['admin/topics/[id]', admin_topics_by_id],
  ['answers/[answerId]/comments', answers_by_answerId_comments],
  ['profile/[userId]/achievements', profile_by_userId_achievements],
  ['profile/[userId]/quizzes', profile_by_userId_quizzes],
  ['questions/[questionId]/answers', questions_by_questionId_answers],
  ['questions/[questionId]/comments', questions_by_questionId_comments],
  ['quiz/[quizId]/author', quiz_by_quizId_author],
  ['quiz/[quizId]/check', quiz_by_quizId_check],
  ['quiz/[quizId]/comments', quiz_by_quizId_comments],
  ['quiz/[quizId]/questions', quiz_by_quizId_questions],
  ['quiz/[quizId]/submit', quiz_by_quizId_submit],
  ['quiz/[quizId]/verification-log', quiz_by_quizId_verification_log],
  ['quiz/[quizId]/verify', quiz_by_quizId_verify],
  ['subjects/[slug]/chapters', subjects_by_slug_chapters],
  ['subjects/[slug]/chapters-with-topics', subjects_by_slug_chapters_with_topics],
  ['admin/users/[userId]/achievements', admin_users_by_userId_achievements],
  ['answers/[answerId]/comments/[commentId]', answers_by_answerId_comments_by_commentId],
  ['questions/[questionId]/comments/[commentId]', questions_by_questionId_comments_by_commentId],
  ['quiz/[quizId]/comments/[commentId]', quiz_by_quizId_comments_by_commentId],
];

/** Params when the path fits the pattern, otherwise null. */
export function matchRoute(pattern: string, got: string[]): Record<string, string> | null {
  const want = pattern.split('/');
  if (want.length !== got.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < want.length; i++) {
    const name = /^\[(\w+)\]$/.exec(want[i])?.[1];
    if (name && got[i]) params[name] = got[i];
    else if (want[i] !== got[i]) return null;
  }
  return params;
}

/** Decoded path segments, or null when one is malformed or hides a slash (params go into backend URLs). */
export function segments(path: string): string[] | null {
  try {
    const parts = path.split('/').filter(Boolean).map(decodeURIComponent);
    return parts.some((p) => /[\\/?#]/.test(p) || p === '..' || p === '.') ? null : parts;
  } catch {
    return null;
  }
}

/** vercel.json rewrites /api/<path> to /api?__path=<path>, so every route shares one function. */
export async function dispatch(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const raw = url.searchParams.get('__path') ?? url.pathname.replace(/^\/api\/?/, '');
  const path = segments(raw);
  if (!path) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  for (const [pattern, module] of ROUTES) {
    const params = matchRoute(pattern, path);
    if (!params) continue;
    const handler = (module as Record<string, Handler | undefined>)[request.method];
    if (!handler) return NextResponse.json({ error: 'Method not allowed' }, { status: 405 });
    return withRequest(request, () => handler(request, { params: Promise.resolve(params) }));
  }
  return NextResponse.json({ error: 'Not found' }, { status: 404 });
}
