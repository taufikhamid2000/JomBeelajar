import { jomCookieOptions, jomIdContinueHref, safePostLoginPath } from '../jomId';

describe('safePostLoginPath', () => {
  it('keeps same-site paths', () => expect(safePostLoginPath('/quiz/sains/chapters?x=1')).toBe('/quiz/sains/chapters?x=1'));
  it.each([null, '', 'https://evil.com', '//evil.com', '/\\evil.com', '/\t/evil.com', '/a b'])('rejects %j', (p) => expect(safePostLoginPath(p)).toBe('/dashboard'));
});

it('returns to this site from Jom ID', () => {
  expect(jomIdContinueHref('https://jombeelajar.taufikhamid.com', '//evil.com')).toBe(
    'https://jomid.taufikhamid.com/continue?next=https%3A%2F%2Fjombeelajar.taufikhamid.com%2Fdashboard',
  );
});

it('shares the cookie only on taufikhamid.com', () => {
  expect(jomCookieOptions('jombeelajar.taufikhamid.com').domain).toBe('.taufikhamid.com');
  expect(jomCookieOptions('nottaufikhamid.com').domain).toBeUndefined();
  expect(jomCookieOptions('jombeelajar.vercel.app', true)).toEqual({ path: '/', sameSite: 'lax', secure: true });
});
