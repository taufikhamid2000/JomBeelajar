import { once } from './once';
import { useQuery } from './query';

/** A failed request. `message` is the server's own text when it sent one. */
export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

const RETRIES = 2;

/** Calls this app's own /api functions with the session cookie. Reads retry while the backend wakes up. */
export async function api<T>(path: string, method: 'GET' | 'POST' | 'PATCH' | 'DELETE' = 'GET', body?: unknown): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(path, {
      method,
      credentials: 'same-origin',
      ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    });
    const data = await res.json().catch(() => null);
    if (res.ok) return data as T;
    if (method === 'GET' && res.status >= 500 && attempt < RETRIES) continue;
    throw new ApiError(res.status, data?.error ?? '');
  }
}

/** Adds something through /api. The app picks its id, so sending it again after a lost reply finds the first one. */
export async function create<T>(path: string, body: object): Promise<T> {
  let made!: T;
  await once(path, body, async (id) => {
    made = await api<T>(path, 'POST', { id, ...body });
    return { error: null };
  });
  return made;
}

/** Reads an /api path; the path is the cache key. Null skips the request; a 404 gives null data. */
export const useApi = <T,>(path: string | null) =>
  useQuery<T | null>(path, () =>
    api<T>(path!).catch((e) => {
      if (e instanceof ApiError && e.status === 404) return null;
      throw e;
    }),
  );
