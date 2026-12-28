import { router } from 'expo-router';
import React from 'react';
import { Linking } from 'react-native';
import { SettingsPage } from '@/components/SettingsPage';
import { Button, Txt } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useT } from '@/lib/i18n';
import { JOM_ID_PROFILE_URL } from '@/lib/jomId';

export default function AccountSettings() {
  const t = useT();
  const ts = t.settings;
  const { session, email, isAnonymous, signOut } = useAuth();
  return (
    <SettingsPage title={ts.groupAccount}>
      <Txt tone="muted">{!session ? ts.signedOut : isAnonymous ? ts.demoAccount : ts.signedInAs(email ?? '')}</Txt>
      {session && !isAnonymous ? <Button label={ts.manageJomId} variant="outline" icon="open-outline" onPress={() => Linking.openURL(JOM_ID_PROFILE_URL)} /> : null}
      {session ? (
        <Button label={t.auth.signOut} variant="danger" icon="log-out-outline" onPress={signOut} />
      ) : (
        <Button label={t.auth.signIn} icon="log-in-outline" onPress={() => router.push('/auth?redirect=/settings/account' as never)} />
      )}
    </SettingsPage>
  );
}
