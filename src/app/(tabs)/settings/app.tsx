import Constants from 'expo-constants';
import React from 'react';
import { Linking } from 'react-native';
import { AppActions } from '@/components/AppActions';
import { SettingsPage } from '@/components/SettingsPage';
import { Txt } from '@/components/ui';
import { useT } from '@/lib/i18n';

const commit: string | undefined = Constants.expoConfig?.extra?.commit?.slice(0, 7);

/** Web only: install the app and check for a newer build. */
export default function AppSettings() {
  const t = useT();
  return (
    <SettingsPage title={t.app.title}>
      <AppActions />
      {commit ? (
        <Txt size="small" tone="muted" accessibilityRole="link" onPress={() => Linking.openURL(`https://github.com/taufikhamid2000/JomBeelajar/commit/${commit}`)}>
          {`${t.settings.version} ${commit}`}
        </Txt>
      ) : null}
    </SettingsPage>
  );
}
