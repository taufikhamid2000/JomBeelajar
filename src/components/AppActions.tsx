import React, { useState } from 'react';
import { View } from 'react-native';
import { Sheet } from '@/components/Sheet';
import { Button, Txt } from '@/components/ui';
import { announceUpdate, checkForUpdate } from '@/lib/appUpdate';
import { useT } from '@/lib/i18n';
import { currentSteps, promptInstall, useInstallState } from '@/lib/install';
import { toast } from '@/lib/toast';
import { space } from '@/theme/tokens';

/** Web only: install the app and check for a newer build. */
export function AppActions() {
  const t = useT();
  const { canPrompt, installed } = useInstallState();
  const [help, setHelp] = useState(false);
  const [checking, setChecking] = useState(false);
  const steps = currentSteps();
  const list = { ios: t.app.iosSteps, android: t.app.androidSteps, desktop: t.app.desktopSteps, 'safari-mac': t.app.safariMacSteps, installed: [] as string[] }[steps];
  const done = installed || steps === 'installed';

  const install = async () => {
    if (canPrompt && (await promptInstall())) return;
    setHelp(true);
  };
  const check = async () => {
    setChecking(true);
    const r = await checkForUpdate();
    setChecking(false);
    if (r === 'new') announceUpdate(t.app.updateReady, t.app.refresh, true);
    else if (r === 'same') toast.success(t.app.latest);
    else toast.error(t.app.checkFailed);
  };

  return (
    <>
      {done ? (
        <Txt size="small" tone="muted">
          {t.app.installed}
        </Txt>
      ) : (
        <Button label={t.app.install} icon="download-outline" onPress={install} />
      )}
      <Button label={t.app.checkUpdates} variant="outline" icon="refresh-outline" onPress={check} loading={checking} />
      <Sheet visible={help} onClose={() => setHelp(false)} title={t.app.installTitle} footer={<Button label={t.app.done} onPress={() => setHelp(false)} />}>
        <View style={{ gap: space.sm }}>
          {list.map((s, i) => (
            <Txt key={s}>{`${i + 1}. ${s}`}</Txt>
          ))}
        </View>
      </Sheet>
    </>
  );
}
