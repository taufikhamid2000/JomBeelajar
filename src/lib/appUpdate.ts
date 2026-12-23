/*
 * Web update check. The static export names its JS bundles with a content hash, so a deploy changes
 * the set of entry/common bundle names in index.html. We compare the set the page loaded with the
 * set the server serves now. (Not document.lastModified: Vercel sends the request time.)
 */
import { Platform } from 'react-native';
import { toast } from '@/lib/toast';

const BUNDLE = /_expo\/static\/js\/web\/(?:entry|__common)-[A-Za-z0-9]+\.js/;
const BUNDLE_G = new RegExp(BUNDLE.source, 'g');

export const MIN_GAP_MS = 10 * 60 * 1000;
export const INTERVAL_MS = 30 * 60 * 1000;
export const TOAST_MS = 60 * 60 * 1000;

/** Sorted, de-duplicated bundle names from a list of script srcs (full URLs or paths). */
export function buildNames(srcs: string[]): string[] {
  const out = new Set<string>();
  for (const s of srcs) {
    const m = s.match(BUNDLE);
    if (m) out.add(m[0]);
  }
  return [...out].sort();
}

/** The same names, pulled from the text of an HTML page. */
export function buildNamesFromHtml(html: string): string[] {
  return buildNames(html.match(BUNDLE_G) ?? []);
}

export function isNewBuild(current: string[], latest: string[]): boolean {
  if (!current.length || !latest.length) return false;
  return current.length !== latest.length || current.some((n, i) => n !== latest[i]);
}

export type UpdateResult = 'new' | 'same' | 'failed';

/** Fetch the live page and compare. 'same' also covers "nothing to compare" (dev server, native). */
export async function checkForUpdate(): Promise<UpdateResult> {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return 'same';
  const current = buildNames(Array.from(document.scripts, (s) => s.src));
  if (!current.length) return 'same';
  try {
    const res = await fetch('/', { cache: 'no-store' });
    if (!res.ok) return 'failed';
    const latest = buildNamesFromHtml(await res.text());
    return isNewBuild(current, latest) ? 'new' : 'same';
  } catch {
    return 'failed';
  }
}

let announced = false;

/** Show the refresh toast (once per page load unless forced). */
export function announceUpdate(label: string, action: string, force = false) {
  if (announced && !force) return;
  announced = true;
  toast.info(label, { duration: TOAST_MS, action: { label: action, onPress: () => location.reload() } });
}

/** Watch for new builds. Returns a stop function. */
export function startUpdateWatcher(label: string, action: string): () => void {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return () => {};
  if (!buildNames(Array.from(document.scripts, (s) => s.src)).length) return () => {};
  let last = Date.now();
  let busy = false;
  const run = async (minGap: number) => {
    if (busy || announced || Date.now() - last < minGap) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    busy = true;
    last = Date.now();
    if ((await checkForUpdate()) === 'new') announceUpdate(label, action);
    busy = false;
  };
  const onVisible = () => {
    if (document.visibilityState === 'visible') void run(MIN_GAP_MS);
  };
  document.addEventListener('visibilitychange', onVisible);
  const timer = setInterval(() => {
    if (document.visibilityState === 'visible') void run(0);
  }, INTERVAL_MS);
  return () => {
    document.removeEventListener('visibilitychange', onVisible);
    clearInterval(timer);
  };
}
