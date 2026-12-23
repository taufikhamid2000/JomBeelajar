import type { AttemptResult, Question } from './types';

export function shuffle<T>(list: T[], random: () => number = Math.random): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Questions that can actually be answered. */
export const playable = (questions: Question[]) => questions.filter((q) => q.id && q.text && q.answers?.length);

/** Single choice replaces the pick; multiple choice toggles it. */
export const pick = (q: Question, chosen: string[], id: string) =>
  q.type !== 'checkbox' ? [id] : chosen.includes(id) ? chosen.filter((x) => x !== id) : [...chosen, id];

/** mm:ss */
export const clock = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

export const verdict = (score: number) => (score >= 80 ? 'excellent' : score >= 60 ? 'good' : score >= 40 ? 'ok' : 'practise');

/** The payload for /submit. */
export const toAnswers = (answers: Record<string, string[]>) => Object.entries(answers).map(([questionId, selectedAnswerIds]) => ({ questionId, selectedAnswerIds }));

export const correctCount = (r: AttemptResult, total: number) => (r.questions ? r.questions.filter((q) => q.correct).length : r.correctAnswers ?? Math.round((r.score / 100) * total));

export type Draft = { key: string; text: string; type: 'radio' | 'checkbox'; answers: { text: string; isCorrect: boolean }[] };

let seq = 0;
export const emptyDraft = (): Draft => ({ key: `new-${++seq}`, text: '', type: 'radio', answers: [true, false, false, false].map((isCorrect) => ({ text: '', isCorrect })) });

/** The first thing wrong with the questions, with the question's number. */
export function draftProblem(drafts: Draft[]): { key: 'missingText' | 'missingAnswer' | 'missingCorrect'; n: number } | null {
  for (const [i, d] of drafts.entries()) {
    if (!d.text.trim()) return { key: 'missingText', n: i + 1 };
    if (d.answers.length < 2 || d.answers.some((a) => !a.text.trim())) return { key: 'missingAnswer', n: i + 1 };
    if (!d.answers.some((a) => a.isCorrect)) return { key: 'missingCorrect', n: i + 1 };
  }
  return null;
}

export const markCorrect = (d: Draft, at: number): Draft => ({
  ...d,
  answers: d.answers.map((a, i) => (d.type === 'radio' ? { ...a, isCorrect: i === at } : i === at ? { ...a, isCorrect: !a.isCorrect } : a)),
});

/** Switching to single choice keeps only the first correct answer. */
export const setType = (d: Draft, type: Draft['type']): Draft => {
  const first = d.answers.findIndex((a) => a.isCorrect);
  return { ...d, type, answers: type === 'radio' ? d.answers.map((a, i) => ({ ...a, isCorrect: i === Math.max(0, first) })) : d.answers };
};
