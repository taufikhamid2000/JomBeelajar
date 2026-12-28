/**
 * @jest-environment node
 */
import { GET, POST } from '../_routes/admin.users';
import { POST as submit } from '../_routes/quiz.[quizId].submit';
import { makeFrom } from './supabaseMock';

jest.mock('../_lib/http', () => ({
  ...jest.requireActual('../_lib/http'),
  cookies: jest.fn(async () => ({ get: () => undefined })),
  headers: jest.fn(async () => new Headers({ host: 'app.test' })),
  sessionClient: async () => jest.requireMock('@supabase/ssr').createServerClient(),
}));
jest.mock('../_lib/logger', () => ({
  logger: { log: jest.fn(), warn: jest.fn(), error: jest.fn(), info: jest.fn() },
}));

const mockGetUser = jest.fn();
const mockGetSession = jest.fn();
const mockUserFrom = jest.fn();
jest.mock('@supabase/ssr', () => ({
  createServerClient: jest.fn(() => ({
    auth: { getUser: mockGetUser, getSession: mockGetSession },
    from: (...a: unknown[]) => mockUserFrom(...a),
  })),
}));

const mockAdminFrom = jest.fn();
jest.mock('../_lib/supabaseAdmin', () => ({
  supabaseAdmin: { from: (...a: unknown[]) => mockAdminFrom(...a) },
}));

const mockSubmitAttempt = jest.fn();
jest.mock('../_lib/backend', () => ({
  submitAttempt: (...a: unknown[]) => mockSubmitAttempt(...a),
}));

const UID = '123e4567-e89b-12d3-a456-426614174000';

const json = (body: unknown) =>
  new Request('https://app.test/api/admin/users', { method: 'POST', body: JSON.stringify(body) });

describe('GET /api/admin/users', () => {
  beforeEach(() => jest.clearAllMocks());

  it('401 when anonymous, with no data access', async () => {
    mockGetUser.mockResolvedValue({ data: { user: null } });
    expect((await GET()).status).toBe(401);
    expect(mockAdminFrom).not.toHaveBeenCalled();
  });

  it.each([[null], [{ role: 'user' }]])('403 for non-admin role row %j', async (row) => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'u' } } });
    const fm = makeFrom({ user_roles: { data: row, error: null } });
    mockAdminFrom.mockImplementation(fm.from);
    expect((await GET()).status).toBe(403);
    expect(fm.calls.user_profiles).toBeUndefined();
  });

  it('returns users with their roles for an admin', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'a' } } });
    mockAdminFrom.mockImplementation(
      makeFrom({
        // Read twice: once for the caller's own role, once for everyone's.
        user_roles: { data: Object.assign([{ user_id: 'p1', role: 'moderator' }], { role: 'admin' }), error: null },
        user_profiles: {
          data: [
            { id: 'p1', display_name: 'A' },
            { id: 'p2', display_name: 'B' },
          ],
          error: null,
        },
      }).from
    );
    const res = await GET();
    expect(res.status).toBe(200);
    const { users } = await res.json();
    expect(users).toMatchObject([
      { id: 'p1', role: 'moderator' },
      { id: 'p2', role: 'user' },
    ]);
  });

  it('500 generic when profiles fail, or on exception', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'a' } } });
    mockAdminFrom.mockImplementation(
      makeFrom({
        user_roles: { data: { role: 'admin' }, error: null },
        user_profiles: { data: null, error: { message: 'secret-detail' } },
      }).from
    );
    const r1 = await GET();
    expect(r1.status).toBe(500);
    expect(JSON.stringify(await r1.json())).not.toMatch(/secret-detail/);


    mockGetUser.mockRejectedValue(new Error('boom'));
    expect((await GET()).status).toBe(500);
  });
});

describe('POST /api/admin/users (role update)', () => {
  beforeEach(() => jest.clearAllMocks());

  it('401 anonymous, 403 non-admin; neither writes', async () => {
    mockGetUser.mockResolvedValue({ data: { user: null } });
    expect((await POST(json({ userId: 'x', role: 'admin' }))).status).toBe(401);

    mockGetUser.mockResolvedValue({ data: { user: { id: 'u' } } });
    mockUserFrom.mockImplementation(makeFrom({ user_roles: { data: { role: 'user' }, error: null } }).from);
    expect((await POST(json({ userId: 'x', role: 'admin' }))).status).toBe(403);
    expect(mockAdminFrom).not.toHaveBeenCalled();
  });

  it('400 when fields are missing', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'a' } } });
    mockUserFrom.mockImplementation(makeFrom({ user_roles: { data: { role: 'admin' }, error: null } }).from);
    expect((await POST(json({ userId: 'x' }))).status).toBe(400);
    expect(mockAdminFrom).not.toHaveBeenCalled();
  });

  it('upserts for an admin, and hides DB errors', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'a' } } });
    mockUserFrom.mockImplementation(makeFrom({ user_roles: { data: { role: 'admin' }, error: null } }).from);
    const fm = makeFrom({ user_roles: { data: [{}], error: null } });
    mockAdminFrom.mockImplementation(fm.from);
    const ok = await POST(json({ userId: UID, role: 'moderator' }));
    expect(ok.status).toBe(200);
    expect(fm.calls.user_roles[0]).toEqual({ method: 'upsert', args: [{ user_id: UID, role: 'moderator' }, { onConflict: 'user_id' }] });

    mockAdminFrom.mockImplementation(makeFrom({ user_roles: { data: null, error: { message: 'pg detail' } } }).from);
    const bad = await POST(json({ userId: UID, role: 'admin' }));
    expect((await POST(json({ userId: 'x', role: 'admin' }))).status).toBe(400);
    expect(bad.status).toBe(500);
    expect(JSON.stringify(await bad.json())).not.toMatch(/pg detail/);
  });

  it('500 on malformed body', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'a' } } });
    mockUserFrom.mockImplementation(makeFrom({ user_roles: { data: { role: 'admin' }, error: null } }).from);
    const res = await POST(new Request('https://app.test/x', { method: 'POST', body: '{bad' }));
    expect(res.status).toBe(500);
  });
});

describe('POST /api/quiz/[quizId]/submit', () => {
  beforeEach(() => jest.clearAllMocks());
  const call = (body: unknown) =>
    submit(
      new Request('https://app.test/api/quiz/q1/submit', { method: 'POST', body: JSON.stringify(body) }),
      { params: Promise.resolve({ quizId: 'q1' }) }
    );

  it('401 without a verified user, even if a stale session exists; never calls the API', async () => {
    mockGetUser.mockResolvedValue({ data: { user: null } });
    mockGetSession.mockResolvedValue({ data: { session: { access_token: 'stale' } } });
    expect((await call({ answers: [] })).status).toBe(401);
    expect(mockGetSession).not.toHaveBeenCalled();
    expect(mockSubmitAttempt).not.toHaveBeenCalled();
  });

  it('forwards the attempt id, answers, time and the access token, returning the API result', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'u' } } });
    mockGetSession.mockResolvedValue({ data: { session: { access_token: 'TOK' } } });
    mockSubmitAttempt.mockResolvedValue({ score: 3 });
    const res = await call({ id: 'attempt', answers: [{ questionId: 'a', selectedAnswerIds: ['o'] }], timeTaken: 12 });
    expect(await res.json()).toEqual({ score: 3 });
    expect(mockSubmitAttempt).toHaveBeenCalledWith(
      'q1',
      { id: 'attempt', answers: [{ questionId: 'a', selectedAnswerIds: ['o'] }], timeTaken: 12 },
      'TOK'
    );
  });

  it('defaults missing answers to [] and maps upstream failure to a generic 500', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'u' } } });
    mockGetSession.mockResolvedValue({ data: { session: { access_token: 'T' } } });
    mockSubmitAttempt.mockResolvedValue({});
    await call({});
    expect(mockSubmitAttempt.mock.calls[0][1]).toEqual({ answers: [], timeTaken: undefined });

    mockSubmitAttempt.mockRejectedValue(new Error('JomBeelajar API 500: internal stack'));
    const res = await call({ answers: [] });
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toMatch(/stack/);
  });
});
