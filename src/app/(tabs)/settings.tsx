import Constants from 'expo-constants';
import { router } from 'expo-router';
import React from 'react';
import { Linking, Platform, ScrollView } from 'react-native';
import { AppActions } from '@/components/AppActions';
import { Screen } from '@/components/Screen';
import { Choice, Group } from '@/components/settings/parts';
import { TabTitle } from '@/components/TabTitle';
import { Button, SectionLabel, Txt } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { LANG_NAMES, useI18n, type Lang } from '@/lib/i18n';
import { JOM_ID_PROFILE_URL } from '@/lib/jomId';
import { useLayout } from '@/theme/layout';
import { useTheme, type ThemeMode } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

const commit: string | undefined = Constants.expoConfig?.extra?.commit?.slice(0, 7);

/** Preferences live on this device, so this page works signed out too. */
export default function SettingsScreen() {
  const { t, lang, setLang } = useI18n();
  const ts = t.settings;
  const { gutter } = useLayout();
  const { mode, setMode } = useTheme();
  const { session, email, isAnonymous, signOut } = useAuth();
  return (
    <Screen>
      <TabTitle title={t.nav.settings} />
      <ScrollView contentContainerStyle={{ padding: gutter, paddingBottom: space.xxxl, gap: space.lg }}>
        <Group title={ts.groupGeneral} icon="settings-outline" defaultOpen>
          <SectionLabel>{ts.theme}</SectionLabel>
          <Choice<ThemeMode> options={[['system', ts.themeSystem], ['light', ts.themeLight], ['dark', ts.themeDark]]} value={mode} onChange={setMode} />
          <SectionLabel>{ts.language}</SectionLabel>
          <Choice<Lang> options={(Object.keys(LANG_NAMES) as Lang[]).map((l) => [l, LANG_NAMES[l]])} value={lang} onChange={setLang} />
        </Group>
        <Group title={ts.groupAccount} icon="person-outline" defaultOpen>
          <Txt tone="muted">{!session ? ts.signedOut : isAnonymous ? ts.demoAccount : ts.signedInAs(email ?? '')}</Txt>
          {session && !isAnonymous ? <Button label={ts.manageJomId} variant="outline" icon="open-outline" onPress={() => Linking.openURL(JOM_ID_PROFILE_URL)} /> : null}
          {session ? (
            <Button label={t.auth.signOut} variant="danger" icon="log-out-outline" onPress={signOut} />
          ) : (
            <Button label={t.auth.signIn} icon="log-in-outline" onPress={() => router.push('/auth?redirect=/settings' as never)} />
          )}
        </Group>
        {Platform.OS === 'web' ? (
          <Group title={t.app.title} icon="download-outline">
            <AppActions />
            {commit ? (
              <Txt size="small" tone="muted" accessibilityRole="link" onPress={() => Linking.openURL(`https://github.com/taufikhamid2000/JomBeelajar/commit/${commit}`)}>
                {`${ts.version} ${commit}`}
              </Txt>
            ) : null}
          </Group>
        ) : null}
      </ScrollView>
    </Screen>
  );
}
