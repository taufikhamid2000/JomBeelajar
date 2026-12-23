import { unwrap, useQuery } from './query';
import { supabase } from './supabase';

export type AuditQuestion = { id: string; text: string; type: 'radio' | 'checkbox'; answers: { id: string; text: string; is_correct: boolean; order_index: number }[] };
export type AuditQuiz = { id: string; name: string; verified: boolean; difficulty: string | null; time_limit: number; created_at: string; topics: { name: string; chapters: { subjects: { name: string } | null } | null } | null };

export const useAuditQuiz = (id: string) =>
  useQuery<AuditQuiz | null>(`admin-quizzes:${id}`, async () => (unwrap(await supabase.from('quizzes').select('id, name, verified, difficulty, time_limit, created_at, topics(name, chapters(subjects(name)))').eq('id', id).limit(1)) as unknown as AuditQuiz[])[0] ?? null);

export const useAuditQuestions = (id: string) =>
  useQuery(`admin-questions:${id}`, async () => {
    const rows = unwrap(await supabase.from('questions').select('id, text, type, answers(id, text, is_correct, order_index)').eq('quiz_id', id).order('order_index')) as AuditQuestion[];
    return rows.map((q) => ({ ...q, answers: [...q.answers].sort((a, b) => a.order_index - b.order_index) }));
  });

export const quizLine = (q: AuditQuiz) => [q.topics?.chapters?.subjects?.name, q.topics?.name, q.difficulty, `${Math.round(q.time_limit / 60)} min`].filter(Boolean).join(' · ');
