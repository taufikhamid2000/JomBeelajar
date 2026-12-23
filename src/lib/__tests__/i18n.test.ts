jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'ms-MY', languageCode: 'ms' }] }));

import { en } from '../i18n/en';
import { DICTS, langFromLocale } from '../i18n';
import { ms } from '../i18n/ms';
import { NAV_PAGES } from '../navPages';

/** Every leaf path and its type ("string" / "function"), to compare dictionaries. */
function shape(o: unknown, prefix = ''): string[] {
  if (typeof o === 'function') return [`${prefix}:function`];
  if (Array.isArray(o)) return [`${prefix}:array${o.length}`];
  if (o && typeof o === 'object') return Object.entries(o).flatMap(([k, v]) => shape(v, prefix ? `${prefix}.${k}` : k));
  return [`${prefix}:${typeof o}`];
}

describe('langFromLocale', () => {
  it('picks Malay for any ms locale, English otherwise', () => {
    expect(langFromLocale('ms-MY')).toBe('ms');
    expect(langFromLocale('MS_bn')).toBe('ms');
    expect(langFromLocale('en-MY')).toBe('en');
    expect(langFromLocale(null)).toBe('en');
  });
});

describe('dictionaries', () => {
  it('ms has exactly the same keys and kinds as en', () => {
    expect(shape(ms).sort()).toEqual(shape(en).sort());
  });
  it('has no empty strings', () => {
    const empties = (o: unknown, p = ''): string[] =>
      typeof o === 'string'
        ? o.trim() ? [] : [p]
        : o && typeof o === 'object'
          ? Object.entries(o).flatMap(([k, v]) => empties(v, p ? `${p}.${k}` : k))
          : [];
    for (const d of Object.values(DICTS)) expect(empties(d)).toEqual([]);
  });
  it('has a label for every page', () => {
    for (const p of NAV_PAGES) {
      expect(en.nav[p.id]).toBeTruthy();
      expect(ms.nav[p.id]).toBeTruthy();
    }
  });
});
