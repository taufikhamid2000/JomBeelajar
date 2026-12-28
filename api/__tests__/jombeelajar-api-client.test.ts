/**
 * @jest-environment node
 */
import {
  getQuizDetail,
  createQuiz,
  deleteQuestion,
  submitAttempt,
  verifyQuiz,
  getMyAchievements,
} from '../_lib/backend';

jest.mock('../_lib/http', () => ({ supabaseUrl: () => 'https://db.test', supabaseAnonKey: () => 'ANON' }));

const mockFetchMock = jest.fn();
beforeEach(() => {
  mockFetchMock.mockReset();
  global.fetch = mockFetchMock as unknown as typeof fetch;
});

const ok = (body: unknown) =>
  ({ ok: true, status: 200, text: async () => (body === undefined ? '' : JSON.stringify(body)) }) as Response;
const fail = (status: number, body?: unknown) =>
  ({
    ok: false,
    status,
    json: async () => {
      if (body === undefined) throw new Error('no body');
      return body;
    },
  }) as unknown as Response;

describe('JomBeelajar API client', () => {
  it('asks as a guest for public reads, and as the caller with a token', async () => {
    mockFetchMock.mockResolvedValue(ok({ id: 'q' }));
    await getQuizDetail('q1');
    expect(mockFetchMock.mock.calls[0][0]).toMatch(/\/rest\/v1\/rpc\/api_quiz$/);
    expect(mockFetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer ANON');
    expect(mockFetchMock.mock.calls[0][1].headers['Content-Profile']).toBe('edubridge');

    await createQuiz({ topicId: 't', name: 'n' }, 'TOK');
    const init = mockFetchMock.mock.calls[1][1];
    expect(init.method).toBe('POST');
    expect(init.headers.Authorization).toBe('Bearer TOK');
    expect(JSON.parse(init.body)).toEqual({ p_data: { topicId: 't', name: 'n' } });
  });

  it('returns undefined for empty (204) bodies', async () => {
    mockFetchMock.mockResolvedValue(ok(undefined));
    await expect(deleteQuestion('x', 't')).resolves.toBeUndefined();
    await expect(verifyQuiz('q', { verified: true }, 't')).resolves.toBeUndefined();
    expect(mockFetchMock.mock.calls[0][0]).toMatch(/rpc\/api_delete_question$/);
  });

  it('includes status, function and message in errors', async () => {
    mockFetchMock.mockResolvedValueOnce(fail(409, { code: 'PT409', message: '3 children block delete' }));
    await expect(deleteQuestion('x', 't')).rejects.toThrow(
      'JomBeelajar API 409: api_delete_question — 3 children block delete'
    );
    mockFetchMock.mockResolvedValueOnce(fail(400, { message: 'bad input' }));
    await expect(getMyAchievements('t')).rejects.toThrow(/JomBeelajar API 400: .* — bad input/);
  });

  it('omits detail when the error body is not JSON or has no message', async () => {
    mockFetchMock.mockResolvedValueOnce(fail(502));
    await expect(getQuizDetail('q')).rejects.toThrow(/^JomBeelajar API 502: api_quiz$/);
    mockFetchMock.mockResolvedValueOnce(fail(500, {}));
    await expect(getQuizDetail('q')).rejects.toThrow(/^JomBeelajar API 500: api_quiz$/);
  });

  it('maps a timeout to a 504 message and rethrows other network errors untouched', async () => {
    const te = new Error('aborted');
    te.name = 'TimeoutError';
    mockFetchMock.mockRejectedValueOnce(te);
    await expect(getQuizDetail('q')).rejects.toThrow(/JomBeelajar API 504: .* timed out after 8000ms/);

    const net = new TypeError('fetch failed');
    mockFetchMock.mockRejectedValueOnce(net);
    await expect(getQuizDetail('q')).rejects.toBe(net);
  });

  it('passes an abort signal so a slow reply cannot hang the function', async () => {
    mockFetchMock.mockResolvedValue(ok({}));
    await submitAttempt('q', { answers: [] }, 't');
    expect(mockFetchMock.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal);
  });
});
