import { useFonts } from 'expo-font';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { Platform, useColorScheme } from 'react-native';
import { dark, display, light, type Palette } from './tokens';

export type ThemeMode = 'system' | 'light' | 'dark';

type ThemeCtx = {
  colors: Palette;
  displayReady: boolean;
  scheme: 'light' | 'dark';
  mode: ThemeMode;
  setMode: (m: ThemeMode) => void;
};

/** Same key as the old website, so a saved choice carries over. */
const KEY = 'jb-theme';
const Ctx = createContext<ThemeCtx | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [loaded] = useFonts({ [display.face]: require('../../assets/fonts/PlusJakartaSans-ExtraBold.ttf') });
  const system = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>('system');
  // The exported pages are drawn in light. The first render in the browser has to match that, or React
  // keeps the light colours it finds there; the real scheme follows before anything is painted.
  const [ready, setReady] = useState(Platform.OS !== 'web');
  useLayoutEffect(() => setReady(true), []);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => {
        if (v === 'light' || v === 'dark' || v === 'system') setModeState(v);
      })
      .catch(() => {});
  }, []);

  const setMode = useCallback((m: ThemeMode) => {
    setModeState(m);
    AsyncStorage.setItem(KEY, m).catch(() => {});
  }, []);

  // Dark is the default when the system has no preference.
  const scheme: 'light' | 'dark' = mode === 'system' ? (!ready || system === 'light' ? 'light' : 'dark') : mode;
  // Scrollbars and other browser-drawn controls follow the theme too.
  useLayoutEffect(() => {
    if (Platform.OS === 'web') document.documentElement.style.colorScheme = scheme;
  }, [scheme]);
  const displayReady = ready && loaded;
  const value = useMemo(
    () => ({ colors: scheme === 'dark' ? dark : light, scheme, mode, setMode, displayReady }),
    [scheme, mode, setMode, displayReady],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTheme(): ThemeCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error('useTheme outside ThemeProvider');
  return v;
}

/** Use system bold while the bundled display font is loading, including static HTML. */
export function useDisplayFace() {
  const { displayReady } = useTheme();
  return displayReady
    ? { fontFamily: display.face, fontWeight: 'normal' as const }
    : { fontWeight: 'bold' as const };
}
