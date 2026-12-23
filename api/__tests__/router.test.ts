/**
 * @jest-environment node
 */
jest.mock('../_routes/topics.random', () => ({ GET: async () => Response.json('random') }));
jest.mock('../_routes/topics.[topicId]', () => ({ GET: async (_r: Request, { params }: { params: Promise<object> }) => Response.json(await params) }));
jest.mock('../_routes/auth.logout', () => ({
  POST: async () => {
    const { cookies } = jest.requireActual('../_lib/http');
    const jar = await cookies();
    jar.set('sb-x', '', { path: '/', maxAge: 0 });
    return Response.json(jar.getAll());
  },
}));

import { dispatch, segments } from '../_lib/router';

const call = (path: string, init?: RequestInit) => dispatch(new Request(`https://app.test/api?__path=${path}`, init));

describe('dispatch', () => {
  it('prefers a fixed name over a parameter', async () => {
    expect(await (await call('topics/random')).json()).toBe('random');
    expect(await (await call('topics/abc')).json()).toEqual({ topicId: 'abc' });
  });
  it('answers 404 for unknown paths and 405 for the wrong method', async () => {
    expect((await call('nope')).status).toBe(404);
    expect((await call('topics/random', { method: 'POST' })).status).toBe(405);
  });
  it('gives handlers the cookies and sends back the ones they set', async () => {
    const res = await call('auth/logout', { method: 'POST', headers: { cookie: 'sb-x=1; theme=dark' } });
    expect(await res.json()).toEqual([{ name: 'theme', value: 'dark' }]);
    expect(res.headers.get('set-cookie')).toMatch(/^sb-x=; Max-Age=0; Path=\//);
  });
  it('refuses segments that hide a path', () => {
    expect(segments('topics/..%2Fadmin')).toBeNull();
    expect(segments('topics/..')).toBeNull();
    expect(segments('subjects/bahasa%20melayu')).toEqual(['subjects', 'bahasa melayu']);
  });
});
