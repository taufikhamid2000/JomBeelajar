/** @jest-environment node */
import {
  getLeaderboard,
  getMyProgress,
  getSchoolDetail,
  getSchools,
  getSubjectsList,
  getTopicBreadcrumb,
  getTopicQuizzes,
  submitAttempt,
} from '../_lib/backend';

jest.mock('../_lib/http', () => ({ supabaseUrl: () => 'https://db.test', supabaseAnonKey: () => 'ANON' }));

// fetch is mocked: these check the request we build and how the reply is reshaped.
const fetchMock = jest.fn();
const realFetch = global.fetch;
const reply = (body: unknown) => fetchMock.mockResolvedValue({ ok: true, status: 200, text: async () => JSON.stringify(body) });
const sent = () => ({ url: fetchMock.mock.calls[0][0] as string, ...fetchMock.mock.calls[0][1] });

beforeEach(() => {
  fetchMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
});
afterAll(() => {
  global.fetch = realFetch;
});

it('lists only public, verified quizzes of a topic, with their question count', async () => {
  reply([{ id: 'q1', topicId: 't1', name: 'Quiz', verified: true, difficulty: null, isPublic: true, questions: [{ count: 5 }] }]);
  expect(await getTopicQuizzes('t1')).toEqual([
    { id: 'q1', topicId: 't1', name: 'Quiz', verified: true, difficulty: null, isPublic: true, questionCount: 5 },
  ]);
  const { url, method, headers } = sent();
  expect(method).toBe('GET');
  expect(url).toMatch(/^https:\/\/db\.test\/rest\/v1\/quizzes\?/);
  expect(url).toContain('topic_id=eq.t1&verified=is.true&is_public=is.true');
  expect(headers['Accept-Profile']).toBe('edubridge');
});

it('submits an attempt as the caller', async () => {
  reply({ score: 80, xpAwarded: true });
  const payload = { id: 'a1', answers: [{ questionId: 'q1', selectedAnswerIds: ['o1'] }], timeTaken: 42 };
  expect((await submitAttempt('quiz9', payload, 'tok')).score).toBe(80);
  const { url, method, headers, body } = sent();
  expect(url).toBe('https://db.test/rest/v1/rpc/api_submit_attempt');
  expect(method).toBe('POST');
  expect(headers.Authorization).toBe('Bearer tok');
  expect(JSON.parse(body)).toEqual({ p_quiz: 'quiz9', p_data: payload });
});

it('forwards the token for my progress', async () => {
  reply([]);
  await getMyProgress('tok');
  expect(sent().headers.Authorization).toBe('Bearer tok');
});

it('passes the leaderboard period and limit, with defaults', async () => {
  reply([]);
  await getLeaderboard(null, { period: 'weekly', limit: 50 });
  await getLeaderboard(null);
  expect(fetchMock.mock.calls.map((c) => JSON.parse(c[1].body))).toEqual([
    { p_weekly: true, p_limit: 50 },
    { p_weekly: false, p_limit: 20 },
  ]);
});

it('puts subjects in category, then order, then name', async () => {
  const s = (name: string, categoryPriority: number | null, orderIndex: number) => ({ name, categoryPriority, orderIndex });
  reply([s('A', null, 0), s('B', 1, 2), s('C', 1, 1)]);
  expect((await getSubjectsList()).map((x) => x.name)).toEqual(['C', 'B', 'A']);
});

it('gives a school without statistics zeros', async () => {
  reply([{ id: 's1', name: 'S', type: 'SMK', district: 'd', state: 's', stats: null }]);
  expect(await getSchools()).toEqual([
    { id: 's1', name: 'S', type: 'SMK', district: 'd', state: 's', averageScore: 0, participationRate: 0, activeStudents: 0 },
  ]);
  expect(await getSchoolDetail('s1')).toMatchObject({ averageScore: 0, stats: null });
});

it('reports a missing row as 404', async () => {
  reply([]);
  await expect(getTopicBreadcrumb('x')).rejects.toThrow('JomBeelajar API 404');
  await expect(getSchoolDetail('x')).rejects.toThrow('JomBeelajar API 404');
});
