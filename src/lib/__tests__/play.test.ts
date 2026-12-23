import { clock, draftProblem, emptyDraft, markCorrect, pick, playable, setType, shuffle, toAnswers, verdict, type Draft } from '../play';
import type { Question } from '../types';

const q = (type: Question['type']): Question => ({ id: 'q', text: 'Q', type, answers: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }] });

it('keeps every question when shuffling, and drops ones that can’t be answered', () => {
  expect(shuffle([1, 2, 3, 4]).sort()).toEqual([1, 2, 3, 4]);
  expect(playable([q('radio'), { ...q('radio'), answers: [] }])).toHaveLength(1);
});

it('replaces a single choice and toggles a multiple one', () => {
  expect(pick(q('radio'), ['a'], 'b')).toEqual(['b']);
  expect(pick(q('checkbox'), ['a'], 'b')).toEqual(['a', 'b']);
  expect(pick(q('checkbox'), ['a', 'b'], 'a')).toEqual(['b']);
});

it('formats the clock, verdict and payload', () => {
  expect(clock(65)).toBe('01:05');
  expect([80, 60, 40, 39].map(verdict)).toEqual(['excellent', 'good', 'ok', 'practise']);
  expect(toAnswers({ q: ['a'] })).toEqual([{ questionId: 'q', selectedAnswerIds: ['a'] }]);
});

describe('question drafts', () => {
  const full: Draft = { ...emptyDraft(), text: 'Q', answers: [{ text: 'A', isCorrect: true }, { text: 'B', isCorrect: false }] };
  it('names the first problem', () => {
    expect(draftProblem([full])).toBeNull();
    expect(draftProblem([full, emptyDraft()])).toEqual({ key: 'missingText', n: 2 });
    expect(draftProblem([{ ...full, answers: [full.answers[0], { text: ' ', isCorrect: false }] }])).toEqual({ key: 'missingAnswer', n: 1 });
    expect(draftProblem([{ ...full, answers: full.answers.map((a) => ({ ...a, isCorrect: false })) }])).toEqual({ key: 'missingCorrect', n: 1 });
  });
  it('allows one correct answer for single choice', () => {
    expect(markCorrect(full, 1).answers.map((a) => a.isCorrect)).toEqual([false, true]);
    const both = markCorrect(setType(full, 'checkbox'), 1);
    expect(both.answers.map((a) => a.isCorrect)).toEqual([true, true]);
    expect(setType(both, 'radio').answers.map((a) => a.isCorrect)).toEqual([true, false]);
  });
});
