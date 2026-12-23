import { useApi } from './api';
import { unwrap, useQuery } from './query';
import { supabase } from './supabase';

const CHUNK = 1000;

/** Every row of a query: the API returns at most 1000 at a time. */
export async function allRows<T>(page: (from: number, to: number) => PromiseLike<{ data: unknown; error: { message: string } | null }>): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += CHUNK) {
    const rows = unwrap(await page(from, from + CHUNK - 1)) as T[];
    out.push(...rows);
    if (rows.length < CHUNK) return out;
  }
}

export type TreeTopic = { id: string; name: string; orderIndex: number; createdAt: string; quizCount: number };
export type TreeChapter = { id: string; name: string; form: number; orderIndex: number; description: string | null; quizCount: number; topics: TreeTopic[] };
export type TreeSubject = { id: string; name: string; slug: string; description: string | null; isDisabled: boolean; quizCount: number; chapters: TreeChapter[] };
export const TREE = '/api/admin/content-tree';
export const useTree = () => useApi<TreeSubject[]>(TREE);

export type AdminQuiz = { id: string; name: string; difficulty: string | null; verified: boolean; time_limit: number; created_at: string; created_by: string; verification_feedback: string | null; topic: string; chapter: string; subject: string; questions: number };
type QuizRow = Omit<AdminQuiz, 'topic' | 'chapter' | 'subject' | 'questions'> & { topics: { name: string; chapters: { name: string; subjects: { name: string } | null } | null } | null; questions: { count: number }[] };

export const useAdminQuizzes = () =>
  useQuery('admin-quizzes', async () => {
    const rows = await allRows<QuizRow>((from, to) =>
      supabase.from('quizzes').select('id, name, difficulty, verified, time_limit, created_at, created_by, verification_feedback, topics(name, chapters(name, subjects(name))), questions(count)').order('created_at', { ascending: false }).order('id').range(from, to),
    );
    return rows.map(({ topics, questions, ...q }): AdminQuiz => ({ ...q, topic: topics?.name ?? '', chapter: topics?.chapters?.name ?? '', subject: topics?.chapters?.subjects?.name ?? '', questions: questions[0]?.count ?? 0 }));
  });

export type AuditComment = { id: string; commentText: string; commentType: CommentType; isResolved: boolean; createdAt: string };
export type CommentType = 'suggestion' | 'issue' | 'approved' | 'rejected';
export type AuditSummary = {
  summary: { unresolvedQuizComments: number; unresolvedQuestionComments: number; unresolvedAnswerComments: number; verifiedToday: number; unverifiedToday: number; rejectedToday: number; unverifiedQuizCount: number };
  unverifiedQuizzes: { id: string; name: string; createdAt: string | null; unresolvedCommentCount: number }[];
};

export type Attempt = { quiz_id: string; user_id: string; score: number | null; completed: boolean; subject: string | null; created_at: string };
/** Attempts since a date (or all of them), under the admin's own access. */
export const useAttempts = (key: string, since?: string) =>
  useQuery(`attempts:${key}`, () =>
    allRows<Attempt>((from, to) => {
      const q = supabase.from('quiz_attempts').select('quiz_id, user_id, score, completed, subject, created_at').order('id');
      return (since ? q.gte('created_at', since) : q).range(from, to);
    }),
  );

export const average = (list: number[]) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);

/** Attempts, average score and completion rate for a set of attempts. */
export const summarise = (list: Attempt[]) => ({
  attempts: list.length,
  score: average(list.filter((a) => a.completed && a.score !== null).map((a) => a.score!)),
  completion: list.length ? (list.filter((a) => a.completed).length / list.length) * 100 : 0,
});

export const groupBy = <T,>(list: T[], key: (x: T) => string) => {
  const out = new Map<string, T[]>();
  for (const x of list) out.set(key(x), [...(out.get(key(x)) ?? []), x]);
  return out;
};
