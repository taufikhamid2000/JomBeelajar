/**
 * @jest-environment node
 */
import { GET } from '../_routes/profile';

const mockQuery = (result: object) => {
  const q: Record<string, unknown> = {};
  for (const m of ['select', 'eq', 'insert']) q[m] = jest.fn(() => q);
  q.single = async () => result;
  return q;
};
const mockAnon = mockQuery({ data: null, error: { code: 'PGRST116' } });
const mockOwn = mockQuery({ data: { id: 'u1', display_name: 'aina' }, error: null });

jest.mock('../_lib/logger', () => ({ logger: { log: jest.fn(), warn: jest.fn(), error: jest.fn(), info: jest.fn() } }));
jest.mock('../_lib/supabase', () => ({ supabase: { from: () => mockAnon } }));
jest.mock('../_lib/http', () => ({
  ...jest.requireActual('../_lib/http'),
  sessionClient: async () => ({ auth: { getSession: async () => ({ data: { session: { user: { id: 'u1', email: 'aina@x.my' } } }, error: null }) }, from: () => mockOwn }),
}));

it('creates a missing profile as the signed-in person, with a name that says nothing about them', async () => {
  const res = await GET();
  expect(res.status).toBe(200);
  expect(await res.json()).toMatchObject({ id: 'u1', isGuest: false });
  expect(mockOwn.insert).toHaveBeenCalledWith(expect.objectContaining({ id: 'u1', display_name: expect.stringMatching(/^Member \d{6}$/) }));
  expect(mockAnon.insert).not.toHaveBeenCalled();
});
