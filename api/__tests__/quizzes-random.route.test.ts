/**
 * @jest-environment node
 */
import { GET } from '../_routes/quizzes.random';

let mockResult: object;
const mockEq = jest.fn();
jest.mock('../_lib/logger', () => ({ logger: { error: jest.fn() } }));
jest.mock('../_lib/supabase', () => {
  const q: Record<string, unknown> = { then: (done: (r: object) => void) => done(mockResult) };
  q.from = q.select = () => q;
  q.eq = (...a: unknown[]) => (mockEq(...a), q);
  return { supabase: { from: () => q } };
});

it('only offers verified public quizzes, which guests can open', async () => {
  mockResult = { data: [{ id: 'q1', topic_id: 't1', topics: { chapters: { subjects: { slug: 'sains' } } } }], error: null };
  const res = await GET();
  expect(await res.json()).toEqual({ subject_slug: 'sains', topic_id: 't1', quiz_id: 'q1' });
  expect(mockEq.mock.calls).toEqual([['verified', true], ['is_public', true]]);
});

it('404 when there are none, and hides database errors', async () => {
  mockResult = { data: [], error: null };
  expect((await GET()).status).toBe(404);
  mockResult = { data: null, error: { message: 'pg detail' } };
  const res = await GET();
  expect(res.status).toBe(500);
  expect(JSON.stringify(await res.json())).not.toMatch(/pg detail/);
});
