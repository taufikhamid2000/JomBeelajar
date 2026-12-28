const LIMIT_MS = 20_000;
/** Photos and files on a slow connection need longer. */
const UPLOAD_LIMIT_MS = 120_000;

export const limitFor = (url: string) => (url.includes('/storage/v1/') ? UPLOAD_LIMIT_MS : LIMIT_MS);

/** fetch that gives up, so a stalled connection ends in an error with a retry instead of loading forever. */
export const fetchWithTimeout: typeof fetch = async (input, init) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  const stop = new AbortController();
  const outer = init?.signal;
  const passOn = () => stop.abort();
  if (outer?.aborted) stop.abort();
  outer?.addEventListener('abort', passOn);
  const timer = setTimeout(passOn, limitFor(url));
  try {
    return await fetch(input, { ...init, signal: stop.signal });
  } catch (e) {
    if (stop.signal.aborted && !outer?.aborted) throw new Error('The connection timed out.');
    throw e;
  } finally {
    clearTimeout(timer);
    outer?.removeEventListener('abort', passOn);
  }
};
