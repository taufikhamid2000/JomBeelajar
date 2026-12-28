import { fetchWithTimeout, limitFor } from '../fetchTimeout';

const real = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = real;
  jest.useRealTimers();
});

test('a request that never answers ends in an error', async () => {
  jest.useFakeTimers();
  globalThis.fetch = ((_url: string, init: RequestInit) =>
    new Promise((_ok, fail) => init.signal!.addEventListener('abort', () => fail(new Error('aborted'))))) as typeof fetch;
  const result = expect(fetchWithTimeout('https://x.test/rest/v1/a')).rejects.toThrow('timed out');
  jest.advanceTimersByTime(limitFor('https://x.test/rest/v1/a'));
  await result;
});

test('uploads get longer', () => expect(limitFor('https://x.test/storage/v1/object/a')).toBeGreaterThan(limitFor('https://x.test/rest/v1/a')));
