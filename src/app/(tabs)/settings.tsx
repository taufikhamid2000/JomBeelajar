import React from 'react';
import { Platform, ScrollView } from 'react-native';
import { Screen } from '@/components/Screen';
import { SettingsList } from '@/components/SettingsList';
import { TabTitle } from '@/components/TabTitle';
import { useAuth } from '@/lib/auth';
import { LANG_NAMES, useI18n } from '@/lib/i18n';
import { useLayout } from '@/theme/layout';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

/** One row per settings page. Preferences live on this device, so this works signed out too. */
export default function SettingsScreen() {
  const { t, lang } = useI18n();
  const ts = t.settings;
  const { gutter } = useLayout();
  const { mode } = useTheme();
  const { session, email, isAnonymous } = useAuth();
  const theme = { system: ts.themeSystem, light: ts.themeLight, dark: ts.themeDark }[mode];
  return (
    <Screen>
      <TabTitle title={t.nav.settings} />
      <ScrollView contentContainerStyle={{ padding: gutter, paddingBottom: space.xxxl }}>
        <SettingsList
          rows={[
            { icon: 'options-outline', title: ts.groupGeneral, detail: `${LANG_NAMES[lang]} · ${theme}`, href: '/settings/general' },
            { icon: 'person-outline', title: ts.groupAccount, detail: session && !isAnonymous ? (email ?? undefined) : undefined, href: '/settings/account' },
            Platform.OS === 'web' && { icon: 'download-outline', title: t.app.title, href: '/settings/app' },
          ]}
        />
      </ScrollView>
    </Screen>
  );
}
