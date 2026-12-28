import { supabaseAnonKey, supabaseUrl } from './http.js';

// ---- Types ----

export interface JomBeelajarApiQuiz {
  id: string;
  topicId: string;
  name: string;
  verified: boolean;
  questionCount: number;
  difficulty: string | null;
  isPublic: boolean;
}

export interface QuizDetailOption {
  id: string;
  text: string;
  orderIndex: number;
}

export interface QuizDetailQuestion {
  id: string;
  text: string;
  type: string; // "radio" | "checkbox"
  orderIndex: number;
  options: QuizDetailOption[];
}

export interface QuizDetail {
  id: string;
  topicId: string;
  name: string;
  verified: boolean;
  timeLimit: number | null; // seconds; null -> client falls back to default
  difficulty: string | null;
  isPublic: boolean;
  questions: QuizDetailQuestion[];
}

export interface CreateQuizPayload {
  /** Picked by the app and kept on a retry, so a lost reply can't save it twice. */
  id?: string;
  topicId: string;
  name: string;
  timeLimit?: number;
  difficulty?: string;
  isPublic?: boolean;
}

export interface UpdateQuizPayload {
  name?: string;
  difficulty?: string;
  timeLimit?: number;
  isPublic?: boolean;
}

// Author-only view of a quiz: same shape as QuizDetail but answer options
// carry `isCorrect` (never exposed on the public quiz-detail endpoint).
export interface QuizAuthorOption extends QuizDetailOption {
  isCorrect: boolean;
}

export interface QuizAuthorQuestion extends Omit<QuizDetailQuestion, 'options'> {
  options: QuizAuthorOption[];
}

export interface QuizAuthorDetail extends Omit<QuizDetail, 'questions'> {
  questions: QuizAuthorQuestion[];
}

export interface CreateQuestionPayload {
  /** Picked by the app and kept on a retry, so a lost reply can't save it twice. */
  id?: string;
  text: string;
  type: 'radio' | 'checkbox';
  orderIndex: number;
  answers: Array<{ text: string; isCorrect: boolean; orderIndex: number }>;
}

export interface UpdateQuestionPayload {
  text?: string;
  type?: 'radio' | 'checkbox';
  orderIndex?: number;
}

export interface CreateAnswerPayload {
  text: string;
  isCorrect: boolean;
  orderIndex: number;
}

export interface UpdateAnswerPayload {
  text?: string;
  isCorrect?: boolean;
  orderIndex?: number;
}

export interface SubmitAttemptPayload {
  /** Picked by the app and kept on a retry, so a lost reply can't save it twice. */
  id?: string;
  answers: Array<{
    questionId: string;
    selectedAnswerIds: string[];
  }>;
  timeTaken?: number;
}

export interface AttemptResult {
  attemptId: string;
  score: number;
  correctAnswers: number;
  totalQuestions: number;
  maxScore: number;
  xpAwarded: boolean;
  // Per-question correctness, ordered by question orderIndex. Returned only in
  // the attempt response (post-submission) — the answer key stays hidden on
  // the quiz-detail endpoint. correctAnswerIds lists the option ids that were
  // correct, for highlighting on the results screen.
  questions?: Array<{
    questionId: string;
    correct: boolean;
    correctAnswerIds: string[];
  }>;
}

export interface UpdateMePayload {
  displayName?: string;
  avatarUrl?: string;
}

// Audit comments: identical shape on quizzes/questions/answers, per JomBeelajar API.
export type AuditEntityType = 'quizzes' | 'questions' | 'answers';

export interface JomBeelajarApiAuditComment {
  id: string;
  commentText: string;
  commentType: 'suggestion' | 'issue' | 'approved' | 'rejected';
  isResolved: boolean;
  createdAt: string;
}

export interface CreateAuditCommentPayload {
  commentText: string;
  commentType: 'suggestion' | 'issue' | 'approved' | 'rejected';
}

export interface JomBeelajarApiVerificationLogEntry {
  id: string;
  action: 'verified' | 'unverified';
  reason: string | null;
  createdAt: string;
}

export interface TopicProgress {
  topicId: string | null;
  status: string | null;
  score: number | null;
  attempts: number | null;
  lastAttemptedAt: string | null;
}

export interface LeaderboardEntry {
  userId: string;
  displayName: string | null;
  avatarUrl: string | null;
  xp: number;
  level: number;
  weeklyXp: number;
}

// ---- Database ----

// Kept under Vercel's 10s Hobby function limit so a slow reply surfaces as a
// handled error rather than a platform timeout.
const TIMEOUT_MS = 8000;

/**
 * One request to the edubridge schema, as the caller (or as a guest without a token).
 * The rules live in the functions of supabase/migrations/20261228150000_quiz_functions.sql.
 * Routes match on the status in the message: "JomBeelajar API 403: ...".
 */
async function request<T>(name: string, path: string, token: string | null, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${supabaseUrl()}/rest/v1/${path}`, {
      method: body === undefined ? 'GET' : 'POST',
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: {
        apikey: supabaseAnonKey(),
        Authorization: `Bearer ${token ?? supabaseAnonKey()}`,
        ...(body === undefined
          ? { 'Accept-Profile': 'edubridge' }
          : { 'Content-Type': 'application/json', 'Content-Profile': 'edubridge' }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch (err) {
    if (err instanceof Error && err.name === 'TimeoutError') {
      throw new Error(`JomBeelajar API 504: ${name} — timed out after ${TIMEOUT_MS}ms`);
    }
    throw err;
  }

  if (!res.ok) {
    let detail = '';
    try {
      detail = (await res.json())?.message || '';
    } catch {
      // no JSON body — ignore
    }
    throw new Error(`JomBeelajar API ${res.status}: ${name}${detail ? ` — ${detail}` : ''}`);
  }

  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

const call = <T>(fn: string, args: Record<string, unknown>, token: string | null) =>
  request<T>(fn, `rpc/${fn}`, token, args);

const read = <T>(table: string, query: string) => request<T[]>(table, `${table}?${query}`, null);

const id = encodeURIComponent;

// ---- Endpoints ----

export function createQuiz(payload: CreateQuizPayload, token: string | null) {
  return call<{ id: string }>('api_create_quiz', { p_data: payload }, token);
}

export async function getTopicQuizzes(topicId: string): Promise<JomBeelajarApiQuiz[]> {
  // What a guest sees: public, verified quizzes.
  const rows = await read<Omit<JomBeelajarApiQuiz, 'questionCount'> & { questions: { count: number }[] }>(
    'quizzes',
    `select=id,topicId:topic_id,name,verified,difficulty,isPublic:is_public,questions(count)&topic_id=eq.${id(topicId)}&verified=is.true&is_public=is.true&order=name`
  );
  return rows.map(({ questions, ...quiz }) => ({ ...quiz, questionCount: questions[0]?.count ?? 0 }));
}

export function getQuizDetail(quizId: string) {
  return call<QuizDetail>('api_quiz', { p_quiz: quizId }, null);
}

// Author/moderator-only quiz view — includes isCorrect on every answer.
// Use for the quiz editor; never expose this response to non-owners.
export function getQuizAuthorDetail(quizId: string, token: string | null) {
  return call<QuizAuthorDetail>('api_quiz_author', { p_quiz: quizId }, token);
}

export function updateQuiz(
  quizId: string,
  payload: UpdateQuizPayload,
  token: string | null
) {
  return call<{ id: string }>('api_update_quiz', { p_quiz: quizId, p_data: payload }, token);
}

export function createQuestion(
  quizId: string,
  payload: CreateQuestionPayload,
  token: string | null
) {
  return call<{ id: string }>('api_create_question', { p_quiz: quizId, p_data: payload }, token);
}

export function updateQuestion(
  questionId: string,
  payload: UpdateQuestionPayload,
  token: string | null
) {
  return call<void>('api_update_question', { p_question: questionId, p_data: payload }, token);
}

export function deleteQuestion(questionId: string, token: string | null) {
  return call<void>('api_delete_question', { p_question: questionId }, token);
}

export function createAnswer(
  questionId: string,
  payload: CreateAnswerPayload,
  token: string | null
) {
  return call<{ id: string }>('api_create_answer', { p_question: questionId, p_data: payload }, token);
}

export function updateAnswer(
  answerId: string,
  payload: UpdateAnswerPayload,
  token: string | null
) {
  return call<void>('api_update_answer', { p_answer: answerId, p_data: payload }, token);
}

export function deleteAnswer(answerId: string, token: string | null) {
  return call<void>('api_delete_answer', { p_answer: answerId }, token);
}

export function getAuditComments(
  entity: AuditEntityType,
  entityId: string,
  token: string | null
) {
  return call<JomBeelajarApiAuditComment[]>('api_audit_comments', { p_entity: entity, p_id: entityId }, token);
}

export function addAuditComment(
  entity: AuditEntityType,
  entityId: string,
  payload: CreateAuditCommentPayload,
  token: string | null
) {
  return call<JomBeelajarApiAuditComment>(
    'api_add_audit_comment',
    { p_entity: entity, p_id: entityId, p_text: payload.commentText, p_type: payload.commentType },
    token
  );
}

export function resolveAuditComment(
  entity: AuditEntityType,
  entityId: string,
  commentId: string,
  isResolved: boolean,
  token: string | null
) {
  return call<{ id: string }>(
    'api_resolve_audit_comment',
    { p_entity: entity, p_id: entityId, p_comment: commentId, p_resolved: isResolved },
    token
  );
}

export function getQuizVerificationLog(quizId: string, token: string | null) {
  return call<JomBeelajarApiVerificationLogEntry[]>('api_verification_log', { p_quiz: quizId }, token);
}

export interface VerifyQuizPayload {
  verified: boolean;
  feedback?: string;
}

// 204 No Content on success — auto-inserts the verification-log entry
// server-side (no separate write endpoint for the log by design).
export function verifyQuiz(
  quizId: string,
  payload: VerifyQuizPayload,
  token: string | null
) {
  return call<void>(
    'api_verify_quiz',
    { p_quiz: quizId, p_verified: payload.verified, p_feedback: payload.feedback ?? null },
    token
  );
}

// Awarded-achievement rows (per user). A real catalog now exists too —
// see JomBeelajarApiAchievementCatalogEntry below — but earned rows always
// snapshot title/description/icon/achievementType at award time, so
// editing the catalog later never retroactively changes past awards.
export interface JomBeelajarApiAchievement {
  id: string;
  achievementType: string;
  title: string;
  description: string;
  icon: string;
  progress: number | null;
  maxProgress: number | null;
  earnedAt: string;
}

// Award from the catalog (server snapshots the catalog entry's fields),
// or a one-off freeform award with no catalog entry — pick one shape.
export type AwardAchievementPayload =
  | { achievementId: string; progress?: number; maxProgress?: number }
  | {
      achievementType: string;
      title: string;
      description: string;
      icon: string;
      progress?: number;
      maxProgress?: number;
    };

export function getMyAchievements(token: string | null) {
  return call<JomBeelajarApiAchievement[]>('api_achievements', {}, token);
}

// Public — achievement badges aren't sensitive, and profile pages need to
// show other users' earned badges. Safe to call with token: null.
export function getUserAchievements(userId: string, token: string | null) {
  return call<JomBeelajarApiAchievement[]>('api_achievements', { p_user: userId }, token);
}

// Moderator-only.
export function awardAchievement(
  userId: string,
  payload: AwardAchievementPayload,
  token: string | null
) {
  return call<JomBeelajarApiAchievement>('api_award_achievement', { p_user: userId, p_data: payload }, token);
}

// Achievement catalog — template definitions admins manage, referenced by
// achievementId when awarding (see AwardAchievementPayload above).
export interface JomBeelajarApiAchievementCatalogEntry {
  id: string;
  achievementType: string;
  title: string;
  description: string;
  icon: string;
  maxProgress: number | null;
}

export interface CatalogAchievementPayload {
  achievementType: string;
  title: string;
  description: string;
  icon: string;
  maxProgress?: number;
}

export function getAchievementCatalog() {
  return read<JomBeelajarApiAchievementCatalogEntry>(
    'achievement_catalog',
    'select=id,achievementType:achievement_type,title,description,icon,maxProgress:max_progress&order=title'
  );
}

export function createCatalogAchievement(
  payload: CatalogAchievementPayload,
  token: string | null
) {
  return call<JomBeelajarApiAchievementCatalogEntry>('api_save_content', { p_kind: 'achievements', p_id: null, p_data: payload }, token);
}

export function updateCatalogAchievement(
  id: string,
  payload: Partial<CatalogAchievementPayload>,
  token: string | null
) {
  return call<JomBeelajarApiAchievementCatalogEntry>('api_save_content', { p_kind: 'achievements', p_id: id, p_data: payload }, token);
}

export function deleteCatalogAchievement(id: string, token: string | null) {
  return call<void>('api_delete_content', { p_kind: 'achievements', p_id: id }, token);
}

export function submitAttempt(
  quizId: string,
  payload: SubmitAttemptPayload,
  token: string | null
) {
  return call<AttemptResult>('api_submit_attempt', { p_quiz: quizId, p_data: payload }, token);
}

export function getMyProgress(token: string | null) {
  return call<TopicProgress[]>('api_my_progress', {}, token);
}

// displayName/avatarUrl only — schoolRole is deliberately not editable here
// (privilege-escalation risk: schoolRole drives Moderator/Admin authorization).
export function updateMe(payload: UpdateMePayload, token: string | null) {
  return call<{ id: string }>('api_update_me', { p_data: payload }, token);
}

export function getLeaderboard(
  token: string | null,
  options: { period?: 'weekly'; limit?: number } = {}
) {
  return call<LeaderboardEntry[]>(
    'api_leaderboard',
    { p_weekly: options.period === 'weekly', p_limit: options.limit ?? 20 },
    token
  );
}

// Schools: reads are public (same as the user leaderboard); writes are
// admin-only, not moderator — institutional data, not user-generated
// content needing review. `type` is DB-constrained; validate client-side
// against SCHOOL_TYPES before submitting (an invalid value 500s server-side
// rather than a clean 400).
export const SCHOOL_TYPES = [
  'SMK',
  'SMKA',
  'MRSM',
  'Sekolah Sains',
  'Sekolah Sukan',
  'Sekolah Seni',
  'SBP',
  'SMJK',
  'KV',
] as const;
export type SchoolType = (typeof SCHOOL_TYPES)[number];

export interface JomBeelajarApiSchool {
  id: string;
  name: string;
  type: SchoolType;
  district: string;
  state: string;
  averageScore: number;
  participationRate: number;
  activeStudents: number;
}

export interface JomBeelajarApiSchoolStats {
  totalQuizzesTaken: number;
  totalQuestionsAnswered: number;
  correctAnswers: number;
  lastCalculatedAt: string;
}

export interface JomBeelajarApiSchoolDetail extends JomBeelajarApiSchool {
  code: string | null;
  address: string | null;
  website: string | null;
  phone: string | null;
  principalName: string | null;
  totalStudents: number | null;
  stats: JomBeelajarApiSchoolStats | null;
}

export interface SchoolPayload {
  name: string;
  type: SchoolType;
  district: string;
  state: string;
  code?: string;
  address?: string;
  website?: string;
  phone?: string;
  principalName?: string;
  totalStudents?: number;
}

type SchoolRow = Omit<JomBeelajarApiSchoolDetail, 'averageScore' | 'participationRate' | 'activeStudents' | 'stats'> & {
  stats: (JomBeelajarApiSchoolStats & Pick<JomBeelajarApiSchool, 'averageScore' | 'participationRate' | 'activeStudents'>) | null;
};

const schools = (one?: string) =>
  read<SchoolRow>(
    'schools',
    `select=id,name,type,code,district,state,address,website,phone,principalName:principal_name,totalStudents:total_students,stats:school_stats(averageScore:average_score,participationRate:participation_rate,totalQuizzesTaken:total_quizzes_taken,totalQuestionsAnswered:total_questions_answered,correctAnswers:correct_answers,activeStudents:active_students,lastCalculatedAt:last_calculated_at)&order=name${one ? `&id=eq.${id(one)}` : ''}`
  );

export async function getSchools(): Promise<JomBeelajarApiSchool[]> {
  return (await schools()).map(({ stats, ...s }) => ({
    id: s.id,
    name: s.name,
    type: s.type,
    district: s.district,
    state: s.state,
    averageScore: stats?.averageScore ?? 0,
    participationRate: stats?.participationRate ?? 0,
    activeStudents: stats?.activeStudents ?? 0,
  }));
}

export async function getSchoolDetail(schoolId: string): Promise<JomBeelajarApiSchoolDetail> {
  const [school] = await schools(schoolId);
  if (!school) throw new Error('JomBeelajar API 404: schools');
  const { averageScore = 0, participationRate = 0, activeStudents = 0 } = school.stats ?? {};
  return { ...school, averageScore, participationRate, activeStudents };
}

export function createSchool(payload: SchoolPayload, token: string | null) {
  return call<JomBeelajarApiSchoolDetail>('api_save_content', { p_kind: 'schools', p_id: null, p_data: payload }, token);
}

export function updateSchool(
  id: string,
  payload: Partial<SchoolPayload>,
  token: string | null
) {
  return call<JomBeelajarApiSchoolDetail>('api_save_content', { p_kind: 'schools', p_id: id, p_data: payload }, token);
}

export function deleteSchool(id: string, token: string | null) {
  return call<void>('api_delete_content', { p_kind: 'schools', p_id: id }, token);
}

// Dashboard aggregate stats, backed by JomBeelajar API's mv_user_dashboard_stats.
export interface JomBeelajarApiUserStats {
  completedQuizzes: number;
  averageScore: number;
  activeDays: number;
  weeklyQuizzes: number;
  weeklyAverageScore: number;
  lastQuizDate: string | null;
}

export function getMyStats(token: string | null) {
  return call<JomBeelajarApiUserStats>('api_my_stats', {}, token);
}

// JomBeelajar API is authoritative for xp/level/dailyXp/weeklyXp/lastQuizDate —
// its submitAttempt endpoint writes these directly to user_profiles.
// streak is NOT touched by JomBeelajar API; keep reading that from Supabase.
export interface JomBeelajarApiMe {
  id: string;
  displayName: string | null;
  avatarUrl: string | null;
  xp: number;
  level: number;
  dailyXp: number;
  weeklyXp: number;
  lastQuizDate: string | null;
  schoolRole: string | null;
}

export function getMe(token: string | null) {
  return call<JomBeelajarApiMe>('api_me', {}, token);
}

// Attempt history. topic/subject were added to the response after we
// flagged the gap — subject is null on attempts recorded before that fix
// (never captured), topic is present on all attempts.
export interface JomBeelajarApiAttempt {
  id: string;
  quizId: string;
  quizTitle: string;
  topic: string | null;
  subject: string | null;
  score: number;
  correctAnswers: number;
  totalQuestions: number;
  createdAt: string;
}

export function getMyAttempts(token: string | null) {
  return call<JomBeelajarApiAttempt[]>('api_my_attempts', {}, token);
}

// Content tree CRUD (moderator-only). Deletes are guarded server-side —
// deleting a subject/chapter/topic with children returns 409 (subjects
// FK-cascade all the way through quizzes/quiz_attempts/user_topic_progress,
// so this is deliberate friction, not something to bypass).
export interface SubjectPayload {
  name: string;
  slug: string;
  description?: string;
  icon?: string;
  orderIndex?: number;
  category?: string;
  categoryPriority?: number;
}

export function createApiSubject(payload: SubjectPayload, token: string | null) {
  return call<{ id: string }>('api_save_content', { p_kind: 'subjects', p_id: null, p_data: payload }, token);
}

export function updateApiSubject(
  id: string,
  payload: Partial<SubjectPayload>,
  token: string | null
) {
  return call<{ id: string }>('api_save_content', { p_kind: 'subjects', p_id: id, p_data: payload }, token);
}

export function deleteApiSubject(id: string, token: string | null) {
  return call<void>('api_delete_content', { p_kind: 'subjects', p_id: id }, token);
}

export interface ChapterPayload {
  subjectId: string;
  name: string;
  form: number;
  orderIndex: number;
  description?: string;
}

export function createApiChapter(payload: ChapterPayload, token: string | null) {
  return call<{ id: string }>('api_save_content', { p_kind: 'chapters', p_id: null, p_data: payload }, token);
}

export function updateApiChapter(
  id: string,
  payload: Partial<ChapterPayload>,
  token: string | null
) {
  return call<{ id: string }>('api_save_content', { p_kind: 'chapters', p_id: id, p_data: payload }, token);
}

export function deleteApiChapter(id: string, token: string | null) {
  return call<void>('api_delete_content', { p_kind: 'chapters', p_id: id }, token);
}

export interface TopicPayload {
  chapterId: string;
  name: string;
  description?: string;
  difficultyLevel?: string;
  timeEstimateMinutes?: number;
  orderIndex: number;
}

export function createApiTopic(payload: TopicPayload, token: string | null) {
  return call<{ id: string }>('api_save_content', { p_kind: 'topics', p_id: null, p_data: payload }, token);
}

export function updateApiTopic(
  id: string,
  payload: Partial<TopicPayload>,
  token: string | null
) {
  return call<{ id: string }>('api_save_content', { p_kind: 'topics', p_id: id, p_data: payload }, token);
}

export function deleteApiTopic(id: string, token: string | null) {
  return call<void>('api_delete_content', { p_kind: 'topics', p_id: id }, token);
}

// Content tree reads — public, confirmed live against the real API (no
// formal contract given; verified directly). No by-slug or by-single-id
// lookup exists for subjects/topics; only "list all subjects" and
// "list a subject's chapters" / "list a chapter's topics".
export interface JomBeelajarApiSubjectListEntry {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  category: string | null;
  orderIndex: number;
  isDisabled: boolean;
  categoryPriority: number | null;
}

export interface JomBeelajarApiChapterListEntry {
  id: string;
  subjectId: string;
  name: string;
  form: number;
  orderIndex: number;
  description: string | null;
}

export interface JomBeelajarApiTopicListEntry {
  id: string;
  chapterId: string;
  name: string;
  description: string;
  difficultyLevel: number;
  timeEstimateMinutes: number;
  orderIndex: number;
}

export async function getSubjectsList(): Promise<JomBeelajarApiSubjectListEntry[]> {
  const rows = await read<JomBeelajarApiSubjectListEntry>(
    'subjects',
    'select=id,name,slug,description,icon,category,orderIndex:order_index,isDisabled:is_disabled,categoryPriority:category_priority&is_disabled=is.false&order=name'
  );
  return rows.sort(
    (a, b) =>
      (a.categoryPriority ?? 999) - (b.categoryPriority ?? 999) || (a.orderIndex ?? 0) - (b.orderIndex ?? 0)
  );
}

export function getSubjectChapters(subjectId: string) {
  return read<JomBeelajarApiChapterListEntry>(
    'chapters',
    `select=id,subjectId:subject_id,name,form,orderIndex:order_index,description&subject_id=eq.${id(subjectId)}&order=order_index`
  );
}

export function getChapterTopics(chapterId: string) {
  return read<JomBeelajarApiTopicListEntry>(
    'topics',
    `select=id,chapterId:chapter_id,name,description,difficultyLevel:difficulty_level,timeEstimateMinutes:time_estimate_minutes,orderIndex:order_index&chapter_id=eq.${id(chapterId)}&order=order_index`
  );
}

// Reverse lookup: topic -> its parent chapter/subject. No single-topic-detail
// endpoint otherwise exists — only nested lists under a chapter.
export interface JomBeelajarApiTopicBreadcrumb {
  id: string;
  name: string;
  chapterId: string | null;
  chapterName: string | null;
  subjectId: string | null;
  subjectName: string | null;
}

export async function getTopicBreadcrumb(topicId: string): Promise<JomBeelajarApiTopicBreadcrumb> {
  const [t] = await read<{
    id: string;
    name: string;
    chapter: { id: string; name: string; subject: { id: string; name: string } | null } | null;
  }>('topics', `select=id,name,chapter:chapters(id,name,subject:subjects(id,name))&id=eq.${id(topicId)}`);
  if (!t) throw new Error('JomBeelajar API 404: topics');
  return {
    id: t.id,
    name: t.name,
    chapterId: t.chapter?.id ?? null,
    chapterName: t.chapter?.name ?? null,
    subjectId: t.chapter?.subject?.id ?? null,
    subjectName: t.chapter?.subject?.name ?? null,
  };
}

// Full nested subjects -> chapters -> topics tree in one call, for admin UIs
// that would otherwise fan out into subjects * chapters individual requests.
// Moderator-only; includes disabled subjects.
export interface JomBeelajarApiTopicTreeEntry {
  id: string;
  name: string;
  orderIndex: number;
  createdAt: string;
  quizCount: number;
}

export interface JomBeelajarApiChapterTreeEntry {
  id: string;
  name: string;
  form: number;
  orderIndex: number;
  description: string | null;
  quizCount: number;
  topics: JomBeelajarApiTopicTreeEntry[];
}

export interface JomBeelajarApiSubjectTreeEntry {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isDisabled: boolean;
  quizCount: number;
  chapters: JomBeelajarApiChapterTreeEntry[];
}

export function getContentTree(token: string | null) {
  return call<JomBeelajarApiSubjectTreeEntry[]>('api_content_tree', {}, token);
}

// Cross-quiz moderator dashboard aggregate — every other audit endpoint is
// scoped to a single quiz/question/answer, so this avoids an admin UI fan-out.
export interface JomBeelajarApiAuditSummary {
  unresolvedQuizComments: number;
  unresolvedQuestionComments: number;
  unresolvedAnswerComments: number;
  verifiedToday: number;
  unverifiedToday: number;
  rejectedToday: number;
  unverifiedQuizCount: number;
}

export function getAuditSummary(token: string | null) {
  return call<JomBeelajarApiAuditSummary>('api_audit_summary', {}, token);
}

// Review queue: all unverified quizzes with ancestry + a rolled-up
// unresolved-comment count, replacing an admin-side N+1 (one comment-count
// query per quiz).
export interface JomBeelajarApiUnverifiedQuiz {
  id: string;
  name: string;
  topicId: string;
  topicName: string | null;
  chapterId: string | null;
  chapterName: string | null;
  subjectId: string | null;
  subjectName: string | null;
  createdAt: string | null;
  unresolvedCommentCount: number;
}

export function getUnverifiedQuizzes(token: string | null) {
  return call<JomBeelajarApiUnverifiedQuiz[]>('api_unverified_quizzes', {}, token);
}

// Per-question feedback while playing. Anonymous-friendly (guests can play);
// records nothing — scoring/XP stay on submitAttempt. explanation is null
// until the schema carries one.
export interface CheckAnswerResult {
  isCorrect: boolean;
  correctOptionIds: string[];
  explanation: string | null;
}

export function checkAnswer(
  quizId: string,
  questionId: string,
  selectedAnswerIds: string[],
  token: string | null
) {
  return call<CheckAnswerResult>(
    'api_check_answer',
    { p_quiz: quizId, p_question: questionId, p_selected: selectedAnswerIds },
    token
  );
}

// Per-subject progress rollup + most recent activity (dashboard rings and
// Continue card). A topic is "completed" when the user passed a verified quiz
// in it; topicsTotal counts topics that have at least one verified quiz.
export interface JomBeelajarApiSubjectProgress {
  subjectId: string;
  slug: string;
  name: string;
  topicsTotal: number;
  topicsAttempted: number;
  topicsCompleted: number;
  percent: number;
  lastAttemptAt: string | null;
}

export interface JomBeelajarApiProgressSummary {
  subjects: JomBeelajarApiSubjectProgress[];
  last: {
    subjectId: string;
    subjectSlug: string;
    subjectName: string;
    topicId: string;
    topicName: string;
    attemptedAt: string;
  } | null;
}

export function getMyProgressSummary(token: string | null) {
  return call<JomBeelajarApiProgressSummary>('api_my_progress_summary', {}, token);
}
