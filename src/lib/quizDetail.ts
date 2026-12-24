import { useApi } from './api';
import { unwrap, useQuery } from './query';
import { supabase } from './supabase';

export type AuditQuestion = { id: string; text: string; type: 'radio' | 'checkbox'; options: { id: string; text: string; isCorrect: boolean }[] };
export type AuditQuiz = { id: string; name: string; verified: boolean; difficulty: string | null; time_limit: number; created_at: string; topics: { name: string; chapters: { subjects: { name: string } | null } | null } | null };

export const useAuditQuiz = (id: string) =>
  useQuery<AuditQuiz | null>(`admin-quizzes:${id}`, async () => (unwrap(await supabase.from('quizzes').select('id, name, verified, difficulty, time_limit, created_at, topics(name, chapters(subjects(name)))').eq('id', id).limit(1)) as unknown as AuditQuiz[])[0] ?? null);

/** With the correct answers marked. The quiz server only answers for staff and the quiz's author. */
export const useAuditQuestions = (id: string) => useApi<{ questions: AuditQuestion[] }>(`/api/quiz/${id}/author`);

export const quizLine = (q: AuditQuiz) => [q.topics?.chapters?.subjects?.name, q.topics?.name, q.difficulty, `${Math.round(q.time_limit / 60)} min`].filter(Boolean).join(' · ');
