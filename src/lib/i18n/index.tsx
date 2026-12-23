import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';
import React, { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import { en, type Dict } from './en';
import { ms } from './ms';

export type Lang = 'ms' | 'en';
export type { Dict } from './en';

export const DICTS: Record<Lang, Dict> = { en, ms };
export const LANG_NAMES: Record<Lang, string> = { ms: 'Bahasa Melayu', en: 'English' };

const KEY = 'jb.lang';

/** Malay for any "ms" locale (ms, ms-MY, ms_BN…), English otherwise. */
export function langFromLocale(tag: string | null | undefined): Lang {
  return tag && tag.toLowerCase().startsWith('ms') ? 'ms' : 'en';
}

function deviceLang(): Lang {
  try {
    const l = getLocales()[0];
    return langFromLocale(l?.languageTag ?? l?.languageCode);
  } catch {
    return 'en';
  }
}

/** For dates and times. */
const LOCALES: Record<Lang, string> = { ms: 'ms-MY', en: 'en-MY' };

type I18nCtx = { lang: Lang; locale: string; t: Dict; setLang: (l: Lang) => void };

const Ctx = createContext<I18nCtx | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  // Hydrate the English static export before applying the browser's preferred language.
  const [lang, setLangState] = useState<Lang>(() => Platform.OS === 'web' ? 'en' : deviceLang());
  useLayoutEffect(() => {
    if (Platform.OS === 'web') setLangState(deviceLang());
  }, []);
  useEffect(() => {
    if (Platform.OS === 'web') document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => {
        if (v === 'ms' || v === 'en') setLangState(v);
      })
      .catch(() => {});
  }, []);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    AsyncStorage.setItem(KEY, l).catch(() => {});
  }, []);

  const value = useMemo(() => ({ lang, locale: LOCALES[lang], t: DICTS[lang], setLang }), [lang, setLang]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n(): I18nCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error('useI18n outside I18nProvider');
  return v;
}

/** Shorthand for components that only need the strings. */
export function useT(): Dict {
  return useI18n().t;
}
