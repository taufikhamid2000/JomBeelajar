import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/** Haptic feedback. A no-op on web; failures (no vibrator, OS setting) are ignored. */
const native = Platform.OS === 'ios' || Platform.OS === 'android';

export const haptic = {
  /** A light tap: primary actions. */
  light: () => {
    if (native) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  },
  /** Selection change: picking a chip or a sheet option. */
  select: () => {
    if (native) Haptics.selectionAsync().catch(() => {});
  },
  /** Something was saved. */
  success: () => {
    if (native) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  },
  /** A destructive action is about to happen (swipe to delete). */
  warning: () => {
    if (native) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
  },
};
