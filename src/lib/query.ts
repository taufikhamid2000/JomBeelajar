import { useCallback, useEffect, useRef, useState } from 'react';

/*
 * A tiny query cache: every screen reads Supabase through `useQuery(key, fetcher)`, and every
 * mutation calls `invalidate(prefix)` with the keys it changes. Cached data shows at once when a
 * screen comes back, and is refetched in the background. Keys are strings like
 * "games"; invalidating "games" also refreshes "games:...".
 */

type Entry = { data?: unknown; error?: string };

const cache = new Map<string, Entry>();
const listeners = new Map<string, Set<() => void>>();

/** True when `key` is `prefix` itself or starts with `prefix:`. */
export function keyMatches(key: string, prefix: string): boolean {
  return key === prefix || key.startsWith(`${prefix}:`);
}

/** Refetch the queries on screen under these prefixes (their data stays visible meanwhile) and drop the rest. */
export function invalidate(...prefixes: string[]): void {
  for (const key of [...cache.keys()]) if (!listeners.has(key) && prefixes.some((p) => keyMatches(key, p))) cache.delete(key);
  for (const [key, set] of listeners) if (prefixes.some((p) => keyMatches(key, p))) set.forEach((fn) => fn());
}

/** Drop everything (sign-out, account switch). */
export function clearQueryCache(): void {
  cache.clear();
  listeners.forEach((set) => set.forEach((fn) => fn()));
}

export type Query<T> = { data: T | undefined; error: string | null; loading: boolean; refresh: () => void };

export function useQuery<T>(key: string | null, fetcher: () => Promise<T>): Query<T> {
  const cached = key ? (cache.get(key) as Entry | undefined) : undefined;
  const [, force] = useState(0);
  const [loading, setLoading] = useState(!cached?.data && !!key);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const load = useCallback(() => {
    if (!key) return;
    let alive = true;
    setLoading(true);
    fetcherRef
      .current()
      .then((data) => cache.set(key, { data }))
      .catch((e: unknown) => cache.set(key, { ...cache.get(key), error: e instanceof Error ? e.message : String(e) }))
      .finally(() => {
        if (!alive) return;
        setLoading(false);
        force((n) => n + 1);
      });
    return () => {
      alive = false;
    };
  }, [key]);

  useEffect(() => {
    if (!key) return;
    const cancel = load();
    let set = listeners.get(key);
    if (!set) listeners.set(key, (set = new Set()));
    const fn = () => load();
    set.add(fn);
    return () => {
      cancel?.();
      set!.delete(fn);
      if (set!.size === 0) listeners.delete(key);
    };
  }, [key, load]);

  const entry = key ? (cache.get(key) as Entry | undefined) : undefined;
  return { data: entry?.data as T | undefined, error: entry?.error ?? null, loading, refresh: load };
}

/** Throws the Supabase error so `useQuery` reports it; returns the rows otherwise. */
export function unwrap<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return (res.data ?? ([] as unknown)) as T;
}
