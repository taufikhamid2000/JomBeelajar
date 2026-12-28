/*
 * Toast outlet: renders the global toast stack (src/lib/toast.ts) at the top
 * of the screen, below the status bar.
 *
 * Adapted from bluesky-social/social-app, MIT (src/components/Toast/Toast.tsx):
 * the Outer / Icon / Text / Action anatomy, per-type colours, and an action
 * that dismisses its own toast. Rendering, gestures and timers are our own
 * (no sonner dependency).
 */
import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useSyncExternalStore } from 'react';
import { AccessibilityInfo, Platform, Pressable, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { FadeInUp, FadeOutUp, LinearTransition, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { useT } from '@/lib/i18n';
import { getToasts, subscribeToasts, toast, TOAST_MAX_WIDTH, type ToastItem } from '@/lib/toast';
import { useLayout } from '@/theme/layout';
import { useTheme } from '@/theme/ThemeProvider';
import { elevation, motion, radius, space, TAP } from '@/theme/tokens';
import { Txt, type IconName } from './ui';

const ICONS: Record<ToastItem['type'], IconName> = {
  success: 'checkmark-circle',
  error: 'alert-circle',
  info: 'information-circle',
};

const announced = new Set<string>();

/** Mounted at the root, after the navigator so it draws on top, and again in an open `Sheet`, which covers the root. */
export function ToastOutlet() {
  const items = useSyncExternalStore(subscribeToasts, getToasts, getToasts);
  const insets = useSafeAreaInsets();
  const { gutter } = useLayout();

  // iOS has no live regions: announce each new toast once. Android and web use the live region below.
  useEffect(() => {
    for (const it of items) {
      if (announced.has(it.id)) continue;
      announced.add(it.id);
      if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(it.message);
    }
  }, [items]);

  return (
    <View
      pointerEvents="box-none"
      accessibilityLiveRegion="polite"
      aria-live="polite"
      style={[styles.outlet, { top: insets.top + space.sm, paddingHorizontal: gutter }]}
    >
      {items.map((it) => (
        <ToastView key={it.id} item={it} />
      ))}
    </View>
  );
}

function ToastView({ item }: { item: ToastItem }) {
  const { colors } = useTheme();
  const t = useT();
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const fade = useSharedValue(1);

  const tone = {
    success: { bg: colors.primarySoft, fg: colors.primarySoftFg, icon: colors.primarySoftFg },
    error: { bg: colors.dangerSoft, fg: colors.text, icon: colors.danger },
    info: { bg: colors.card, fg: colors.text, icon: colors.primaryText },
  }[item.type];

  const dismiss = () => toast.dismiss(item.id);

  // Swipe sideways or up to dismiss; anything shorter springs back.
  const pan = usePanGesture({
    minDistance: 8,
    onUpdate: (e) => {
      'worklet';
      x.value = e.translationX;
      y.value = Math.min(0, e.translationY);
    },
    onDeactivate: (e) => {
      'worklet';
      const sideways = Math.abs(e.translationX) > 80 || Math.abs(e.velocityX) > 800;
      const up = e.translationY < -24 || e.velocityY < -600;
      if (sideways || up) {
        if (sideways) x.value = withTiming(Math.sign(e.translationX || 1) * 400, { duration: motion.standard });
        else y.value = withTiming(-120, { duration: motion.standard });
        fade.value = withTiming(0, { duration: motion.standard }, () => scheduleOnRN(dismiss));
      } else {
        x.value = withTiming(0, { duration: motion.standard });
        y.value = withTiming(0, { duration: motion.standard });
      }
    },
  });

  const moving = useAnimatedStyle(() => ({
    opacity: fade.value * (1 - Math.min(Math.abs(x.value) / 300, 0.6)),
    transform: [{ translateX: x.value }, { translateY: y.value }],
  }));

  return (
    <Animated.View
      entering={FadeInUp.duration(220)}
      exiting={FadeOutUp.duration(motion.standard)}
      layout={LinearTransition.duration(motion.standard)}
      style={styles.slot}
    >
      <GestureDetector gesture={pan}>
        <Animated.View style={moving}>
          <View
            role={item.type === 'error' ? 'alert' : 'status'}
            style={[styles.toast, { backgroundColor: tone.bg }, elevation(colors, 'large')]}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={item.message}
              accessibilityHint={t.toast.dismissHint}
              onPress={dismiss}
              style={styles.body}
            >
              <Ionicons name={ICONS[item.type]} size={22} color={tone.icon} />
              <Txt weight="semibold" style={[styles.message, { color: tone.fg }]}>
                {item.message}
              </Txt>
            </Pressable>
            {item.action ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={item.action.label}
                onPress={() => toast.act(item.id)}
                hitSlop={4}
                style={({ pressed }) => [styles.action, { backgroundColor: pressed ? colors.fill : 'transparent' }]}
              >
                <Txt weight="bold" style={{ color: item.type === 'info' ? colors.primaryText : tone.fg }}>
                  {item.action.label}
                </Txt>
              </Pressable>
            ) : null}
          </View>
        </Animated.View>
      </GestureDetector>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  outlet: { position: 'absolute', left: 0, right: 0, alignItems: 'center', gap: space.sm, zIndex: 1000, elevation: 1000 },
  slot: { width: '100%', maxWidth: TOAST_MAX_WIDTH },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.md,
    paddingLeft: space.lg,
    paddingRight: space.sm,
    minHeight: 56,
  },
  body: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md, paddingRight: space.sm },
  message: { flex: 1 },
  action: { minHeight: TAP - 8, minWidth: TAP, paddingHorizontal: space.md, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
});
