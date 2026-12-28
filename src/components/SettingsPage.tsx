import { router } from 'expo-router';
import React from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLayout } from '@/theme/layout';
import { space } from '@/theme/tokens';
import { Header } from './Header';
import { KeyboardScroll } from './Keyboard';
import { Screen } from './Screen';

const back = () => (router.canGoBack() ? router.back() : router.replace('/settings' as never));

/** One settings page, opened from the Settings list (SettingsList.tsx). */
export function SettingsPage({ title, children }: { title: string; children: React.ReactNode }) {
  const { gutter } = useLayout();
  const insets = useSafeAreaInsets();
  return (
    <Screen>
      <Header title={title} onBack={back} />
      <KeyboardScroll contentContainerStyle={{ padding: gutter, paddingBottom: insets.bottom + space.xxl, gap: space.lg }}>{children}</KeyboardScroll>
    </Screen>
  );
}
