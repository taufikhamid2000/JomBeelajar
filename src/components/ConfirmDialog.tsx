import React, { createContext, useCallback, useContext, useState } from 'react';
import { Alert, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { Heading, Button, Txt } from '@/components/ui';
import { useT } from '@/lib/i18n';
import { useTheme } from '@/theme/ThemeProvider';
import { elevation, radius, space } from '@/theme/tokens';

type Ask = { title: string; message: string; confirmLabel: string };
type Confirm = (ask: Ask) => Promise<boolean>;

const Ctx = createContext<Confirm | null>(null);

/**
 * The app's one confirm for destructive actions. iOS and Android get the
 * native alert; web gets this themed dialog instead of the browser's
 * confirm(). The confirm button repeats the action's name ("Delete",
 * "Revoke"), so the action keeps one label from start to finish.
 */
export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme();
  const t = useT();
  const [pending, setPending] = useState<(Ask & { resolve: (ok: boolean) => void }) | null>(null);

  const confirm = useCallback<Confirm>((ask) => {
    if (Platform.OS !== 'web') {
      return new Promise((resolve) =>
        Alert.alert(
          ask.title,
          ask.message,
          [
            { text: t.common.cancel, style: 'cancel', onPress: () => resolve(false) },
            { text: ask.confirmLabel, style: 'destructive', onPress: () => resolve(true) },
          ],
          { cancelable: true, onDismiss: () => resolve(false) },
        ),
      );
    }
    return new Promise((resolve) => setPending({ ...ask, resolve }));
  }, [t]);

  const close = (ok: boolean) => {
    pending?.resolve(ok);
    setPending(null);
  };

  return (
    <Ctx value={confirm}>
      {children}
      {/* Mounted only while asking: on web the newest modal is on top, and this has to be above an open sheet. */}
      {pending ? (
        <Modal visible transparent animationType="fade" onRequestClose={() => close(false)}>
          <Pressable
            accessibilityLabel={t.common.cancel}
            onPress={() => close(false)}
            style={[styles.backdrop, { backgroundColor: colors.overlay }]}
          >
            {/* A Pressable so taps on the card don't reach the backdrop. */}
            <Pressable
              accessibilityRole="alert"
              onPress={() => {}}
              style={[styles.card, { backgroundColor: colors.card }, elevation(colors, 'large')]}
            >
              <Heading level={3}>
                {pending.title}
              </Heading>
              <Txt tone="muted">{pending.message}</Txt>
              <View style={styles.actions}>
                <Button label={t.common.cancel} variant="outline" onPress={() => close(false)} />
                <Button label={pending.confirmLabel} variant="danger" onPress={() => close(true)} />
              </View>
            </Pressable>
          </Pressable>
        </Modal>
      ) : null}
    </Ctx>
  );
}

export function useConfirm(): Confirm {
  const v = useContext(Ctx);
  if (!v) throw new Error('useConfirm outside ConfirmProvider');
  return v;
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.lg },
  card: { width: '100%', maxWidth: 420, borderRadius: radius.lg, padding: space.xl, gap: space.md },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: space.sm, marginTop: space.sm },
});
