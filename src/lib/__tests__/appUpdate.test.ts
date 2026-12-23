import { buildNames, buildNamesFromHtml, isNewBuild } from '../appUpdate';
import { installSteps } from '../install';

jest.mock('react-native', () => ({ Platform: { OS: 'web' } }));

const A = '_expo/static/js/web/entry-abc123.js';
const B = '_expo/static/js/web/__common-def456.js';

describe('build names', () => {
  it('keeps only entry and common bundles, sorted', () => {
    expect(buildNames([`https://x.app/${A}`, 'https://x.app/other.js', B])).toEqual([A, B].sort());
  });
  it('reads them from html', () => {
    const html = `<script src="/${A}" defer></script><script src="/${B}"></script><script src="/_expo/static/js/web/chunk-9.js"></script>`;
    expect(buildNamesFromHtml(html)).toEqual([A, B].sort());
  });
  it('finds nothing in a dev page', () => {
    expect(buildNamesFromHtml('<script src="/index.bundle"></script>')).toEqual([]);
  });
  it('detects a change but never from an empty side', () => {
    expect(isNewBuild([A], [A])).toBe(false);
    expect(isNewBuild([A], ['/_expo/static/js/web/entry-zzz.js'])).toBe(true);
    expect(isNewBuild([], [A])).toBe(false);
    expect(isNewBuild([A], [])).toBe(false);
  });
});

describe('installSteps', () => {
  const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile Safari';
  const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/17.0 Safari/605.1.15';
  it('standalone wins', () => expect(installSteps(iphone, true)).toBe('installed'));
  it('iPhone and iPadOS', () => {
    expect(installSteps(iphone, false)).toBe('ios');
    expect(installSteps(mac, false, 5)).toBe('ios');
  });
  it('Android', () => expect(installSteps('Mozilla/5.0 (Linux; Android 14) Chrome/120', false)).toBe('android'));
  it('Safari on a Mac', () => expect(installSteps(mac, false, 0)).toBe('safari-mac'));
  it('Chrome on desktop', () => {
    expect(installSteps('Mozilla/5.0 (Macintosh) Chrome/120 Safari/537', false, 0)).toBe('desktop');
    expect(installSteps('Mozilla/5.0 (Windows NT 10.0) Chrome/120 Edg/120', false)).toBe('desktop');
  });
});
