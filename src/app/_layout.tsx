import { Stack, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useLayoutEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ConfirmProvider } from '@/components/ConfirmDialog';
import { KeyboardRoot } from '@/components/Keyboard';
import { LogoMark } from '@/components/LogoMark';
import { AboutPage } from '@/components/public/AboutPage';
import { PUBLIC_PATHS } from '@/components/public/site';
import { ToastOutlet } from '@/components/Toast';
import { AuthProvider, useAuth } from '@/lib/auth';
import { I18nProvider, useT } from '@/lib/i18n';
import { activePage } from '@/lib/navPages';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';
import { startUpdateWatcher } from '@/lib/appUpdate';
import '@/lib/install';

function Gate() {
  const { session, loading } = useAuth();
  const { colors, scheme } = useTheme();
  const path = usePathname();
  // Web only: tell people when a new build is live. Importing install.ts also starts catching beforeinstallprompt.
  const tApp = useT().app;
  useEffect(() => startUpdateWatcher(tApp.updateReady, tApp.refresh), [tApp]);
  // The exported HTML is drawn before any session is known. The first browser render has to match
  // it; the real state follows in a layout effect, before anything is painted.
  const [hydrated, setHydrated] = useState(Platform.OS !== 'web');
  useLayoutEffect(() => setHydrated(true), []);
  const authed = !!session;
  const t = useT();
  // Browser tab title for app pages ("Settings · JomBeelajar"). Public pages set their own
  // with <Head>; this also replaces the landing page's title once the dashboard takes over.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined' || (path === '/' && !authed) || PUBLIC_PATHS.includes(path)) return;
    const page = activePage(path);
    document.title = path === '/' ? t.nav.brand : `${page ? t.nav[page.id] : path === '/auth' ? t.auth.signIn : t.nav.more} · ${t.nav.brand}`;
  }, [path, authed, t]);
  // Web guests at "/" get the About page as the landing (as on the website); signed-in people get
  // the app. Drawn outside the navigator, so its links are plain page loads.
  if (Platform.OS === 'web' && path === '/' && (!hydrated || (!loading && !authed))) return <AboutPage standalone />;
  const isPublic = PUBLIC_PATHS.includes(path);
  if (loading && !isPublic) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
        <LogoMark size={56} />
      </View>
    );
  }
  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
          animation: 'fade_from_bottom',
          animationDuration: 200,
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="about" />
        <Stack.Screen name="privacy" />
        <Stack.Screen name="terms" />
        <Stack.Screen name="api-docs" />
        <Stack.Screen name="auth/index" />
        <Stack.Screen name="auth/logout" />
      </Stack>
      <ToastOutlet />
    </>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <KeyboardRoot>
          <I18nProvider>
            <ThemeProvider>
              <AuthProvider>
                <ConfirmProvider>
                  <Gate />
                </ConfirmProvider>
              </AuthProvider>
            </ThemeProvider>
          </I18nProvider>
        </KeyboardRoot>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
