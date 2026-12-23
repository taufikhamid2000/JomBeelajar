import { AsyncLocalStorage } from 'node:async_hooks';
import { createServerClient, parseCookieHeader, serializeCookieHeader, type CookieOptions } from '@supabase/ssr';
import { jomCookieOptions } from './cookie-options.js';

// The request being served, so route handlers can read cookies and headers the way they did in Next.js.
type Context = { request: Request; cookies: Map<string, string>; setCookie: string[] };
const context = new AsyncLocalStorage<Context>();

function current(): Context {
  const c = context.getStore();
  if (!c) throw new Error('Called outside a request');
  return c;
}

export const cookies = async () => {
  const c = current();
  return {
    get: (name: string) => (c.cookies.has(name) ? { name, value: c.cookies.get(name)! } : undefined),
    getAll: () => [...c.cookies].map(([name, value]) => ({ name, value })),
    set: (name: string, value: string, options: CookieOptions = {}) => {
      if (options.maxAge === 0) c.cookies.delete(name);
      else c.cookies.set(name, value);
      c.setCookie.push(serializeCookieHeader(name, value, options));
    },
  };
};

export const headers = async () => current().request.headers;

export const NextResponse = { json: (body: unknown, init?: ResponseInit) => Response.json(body, init) };

/** Runs a handler with its request in context, then attaches any cookies it wrote. */
export async function withRequest(request: Request, handler: () => Promise<Response>): Promise<Response> {
  const parsed = parseCookieHeader(request.headers.get('cookie') ?? '');
  const c: Context = { request, cookies: new Map(parsed.map((x) => [x.name, x.value ?? ''])), setCookie: [] };
  const response = await context.run(c, handler);
  for (const line of c.setCookie) response.headers.append('Set-Cookie', line);
  return response;
}

export const supabaseUrl = () => process.env.EXPO_PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '';
export const supabaseAnonKey = () => process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

/** The caller's Supabase client, from the shared Jom ID session cookie (read-only). */
export async function sessionClient() {
  const store = await cookies();
  return createServerClient<any, 'edubridge'>(supabaseUrl(), supabaseAnonKey(), {
    db: { schema: 'edubridge' },
    cookieOptions: jomCookieOptions((await headers()).get('host')),
    cookies: { getAll: () => store.getAll(), setAll: () => {} },
  });
}
