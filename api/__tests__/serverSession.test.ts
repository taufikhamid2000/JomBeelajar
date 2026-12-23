/**
 * @jest-environment node
 */
import { getSessionToken } from '../_lib/serverSession';
import { createServerClient } from '@supabase/ssr';

jest.mock('../_lib/http', () => ({
  ...jest.requireActual('../_lib/http'),
  cookies: jest.fn(async () => ({ get: (n: string) => (n === 'c' ? { value: 'v' } : undefined) })),
  headers: jest.fn(async () => new Headers({ host: 'app.test' })),
  sessionClient: async () => jest.requireMock('@supabase/ssr').createServerClient(),
}));

const mockGetUser = jest.fn();
const mockGetSession = jest.fn();
jest.mock('@supabase/ssr', () => ({
  ...jest.requireActual('@supabase/ssr'),
  createServerClient: jest.fn(() => ({ auth: { getUser: mockGetUser, getSession: mockGetSession } })),
}));

describe('getSessionToken', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns null and never reads the session when the JWT does not verify', async () => {
    mockGetUser.mockResolvedValue({ data: { user: null } });
    expect(await getSessionToken()).toBeNull();
    expect(mockGetSession).not.toHaveBeenCalled();
  });

  it('returns the access token for a verified user', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'u1' } } });
    mockGetSession.mockResolvedValue({ data: { session: { access_token: 'jwt-abc' } } });
    expect(await getSessionToken()).toBe('jwt-abc');
  });

  it('returns null when verified but no session is present', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'u1' } } });
    mockGetSession.mockResolvedValue({ data: { session: null } });
    expect(await getSessionToken()).toBeNull();
  });

  it('reads the shared session cookie through the edubridge schema', async () => {
    const { sessionClient, withRequest } = jest.requireActual('../_lib/http');
    await withRequest(new Request('https://app.test', { headers: { cookie: 'c=v' } }), async () => (await sessionClient(), Response.json(1)));
    const opts = (createServerClient as jest.Mock).mock.calls[0][2];
    expect(opts.db).toEqual({ schema: 'edubridge' });
    expect(opts.cookies.getAll()).toEqual([{ name: 'c', value: 'v' }]);
  });
});
