import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ApiError } from './api';
import type { ErrorKey } from './forms';
import { haptic } from './haptics';
import { useT, type Dict } from './i18n';
import { toast } from './toast';

/** An expected refusal, shown as `errors[key]`, or as the given text. */
export class Refused extends Error {
  constructor(public key: ErrorKey | null, text?: string) {
    super(text ?? key ?? '');
  }
}

export function errorText(t: Dict['errors'], e: unknown): string {
  if (e instanceof Refused) return e.key ? t[e.key] : e.message;
  if (e instanceof ApiError && e.status < 500) return e.status === 401 ? t.signedOut : e.message || t.generic;
  return t.generic;
}

/** Awaits a Supabase write. Row-level security hides rows it won't change, so no rows back means refused. */
export async function write(query: PromiseLike<{ data: unknown; error: unknown }>, refused: string): Promise<void> {
  const { data, error } = await query;
  if (error) throw error;
  if (Array.isArray(data) && data.length === 0) throw new Refused(null, refused);
}

/** Runs one write at a time: a toast either way, and whether it worked. */
export function useAction() {
  const t = useT().errors;
  const [busy, setBusy] = useState(false);
  const act = async (fn: () => Promise<unknown>, ok?: string): Promise<boolean> => {
    setBusy(true);
    try {
      await fn();
      haptic.success();
      if (ok) toast.success(ok);
      return true;
    } catch (e) {
      if (!(e instanceof Refused)) console.warn('[jombeelajar]', e);
      toast.error(errorText(t, e));
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { busy, act };
}

/** Refetch when a tab is opened again. The first load is the query's own. */
export function useRefreshOnFocus(...refreshes: (() => void)[]) {
  const first = useRef(true);
  const latest = useRef(refreshes);
  latest.current = refreshes;
  useFocusEffect(
    useCallback(() => {
      if (first.current) first.current = false;
      else latest.current.forEach((fn) => fn());
    }, []),
  );
}
