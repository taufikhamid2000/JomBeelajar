/**
 * @jest-environment node
 */
import { requireAdmin } from '../_lib/requireAdmin';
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
jest.mock('@supabase/ssr', () => ({
  createServerClient: jest.fn(() => ({ auth: { getUser: mockGetUser } })),
}));

const mockAdminFrom = jest.fn();
jest.mock('../_lib/supabaseAdmin', () => ({
  supabaseAdmin: { from: (...a: unknown[]) => mockAdminFrom(...a) },
}));

describe('requireAdmin (server-side admin gate, fails closed)', () => {
  beforeEach(() => jest.clearAllMocks());

  it('401 when there is no verified user', async () => {
    mockGetUser.mockResolvedValue({ data: { user: null } });
    expect(await requireAdmin()).toEqual({ ok: false, status: 401, error: 'Unauthorized' });
    expect(mockAdminFrom).not.toHaveBeenCalled();
  });

  it('ok for a user whose role row is admin, looked up by the verified user id', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'u-admin' } } });
    const { from, calls } = makeFrom({
      user_roles: { data: { role: 'admin' }, error: null },
    });
    mockAdminFrom.mockImplementation(from);

    expect(await requireAdmin()).toEqual({ ok: true, userId: 'u-admin' });
    expect(calls.user_roles).toContainEqual({ method: 'eq', args: ['user_id', 'u-admin'] });
  });

  it.each([
    ['no role row', null],
    ['moderator', { role: 'moderator' }],
    ['user', { role: 'user' }],
    ['Admin with wrong case', { role: 'Admin' }],
  ])('403 for %s', async (_label, row) => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'u1' } } });
    mockAdminFrom.mockImplementation(makeFrom({ user_roles: { data: row, error: null } }).from);
    expect(await requireAdmin()).toEqual({ ok: false, status: 403, error: 'Forbidden' });
  });

  it('403 (fail closed) when the role lookup errors', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'u1' } } });
    mockAdminFrom.mockImplementation(
      makeFrom({ user_roles: { data: { role: 'admin' }, error: { message: 'db down' } } }).from
    );
    expect(await requireAdmin()).toEqual({ ok: false, status: 403, error: 'Forbidden' });
  });

  it('403 (fail closed) when Supabase Auth throws', async () => {
    mockGetUser.mockRejectedValue(new Error('network'));
    expect(await requireAdmin()).toEqual({ ok: false, status: 403, error: 'Forbidden' });
  });

  it('403 (fail closed) when the service-role client is unavailable', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'u1' } } });
    mockAdminFrom.mockImplementation(() => {
      throw new Error('Missing Supabase admin credentials');
    });
    expect(await requireAdmin()).toEqual({ ok: false, status: 403, error: 'Forbidden' });
  });
});
