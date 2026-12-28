import { Ionicons } from '@expo/vector-icons';
import { usePreventRemove } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { GestureDetector, GestureHandlerRootView, usePanGesture } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { haptic } from '@/lib/haptics';
import { useT } from '@/lib/i18n';
import { useTheme } from '@/theme/ThemeProvider';
import { elevation, motion, radius, space, TABLET, TAP } from '@/theme/tokens';
import { useConfirm } from './ConfirmDialog';
import { PressableScale } from './PressableScale';
import { SheetTypedContext } from './sheetGuard';
import { ToastOutlet } from './Toast';
import { Heading, Txt, type IconName } from './ui';

const EASE_OUT = Easing.out(Easing.cubic);
const IN_MS = 260;
const isWeb = Platform.OS === 'web';

/** Keyboard height while it is up (native only; a web keyboard resizes the page itself). */
function useKeyboardHeight(active: boolean) {
  const [h, setH] = useState(0);
  useEffect(() => {
    if (!active || isWeb) return;
    const show = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hide = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const a = Keyboard.addListener(show, (e) => setH(e.endCoordinates.height));
    const b = Keyboard.addListener(hide, () => setH(0));
    return () => {
      a.remove();
      b.remove();
      setH(0);
    };
  }, [active]);
  return h;
}

/**
 * Bottom sheet: a Modal with a dimmed backdrop and a panel that slides up.
 *
 * - Height follows the content, up to the screen height minus the top inset;
 *   taller content scrolls inside, and `footer` (a Done button) stays pinned.
 * - Drag down to dismiss: from anywhere while the content is scrolled to the
 *   top, and only from the handle/title once it is scrolled down, so
 *   scrolling back up never closes the sheet (the rule Bluesky's
 *   ScrollableInner uses). A fast flick dismisses too; dragging up rubber-bands.
 * - Backdrop tap, Android Back and web Escape close it. The keyboard lifts the
 *   panel instead of covering it.
 * - Web from tablet width: a centred dialog (fade and a slight zoom, no drag),
 *   as Bluesky does on desktop. RN Web's Modal traps and restores focus.
 * - Closing it after typing in a `Field` asks first, so a stray tap can't lose the
 *   input; so do going back and, on web, refreshing. `guard={false}` for sheets that
 *   save nothing (filters).
 * - Reduced motion: no slide or zoom.
 */
export function Sheet({
  visible,
  onClose,
  title,
  children,
  footer,
  guard = true,
}: {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  /** Pinned below the scrolling content. */
  footer?: React.ReactNode;
  guard?: boolean;
}) {
  const { colors } = useTheme();
  const t = useT();
  const insets = useSafeAreaInsets();
  const { width, height: winH } = useWindowDimensions();
  const reduce = useReducedMotion();
  const dialog = isWeb && width >= TABLET;
  const [mounted, setMounted] = useState(visible);
  const [atTop, setAtTop] = useState(true);
  const confirm = useConfirm();
  const [typed, setTyped] = useState(false);
  const asking = useRef(false);
  const markTyped = useCallback(() => setTyped(true), []);
  const entered = useRef(false);
  const y = useSharedValue(2000);
  const fade = useSharedValue(0);
  const height = useSharedValue(600);
  const kb = useKeyboardHeight(mounted);
  const inMs = reduce ? 0 : IN_MS;
  const outMs = reduce ? 0 : motion.standard;

  useEffect(() => {
    if (visible) {
      entered.current = false;
      setTyped(false);
      setAtTop(true);
      setMounted(true);
    } else if (mounted) {
      fade.value = withTiming(0, { duration: outMs });
      y.value = withTiming(dialog ? 0 : height.value, { duration: outMs, easing: EASE_OUT }, (done) => {
        if (done) scheduleOnRN(setMounted, false);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  /** Every way the user can dismiss the sheet. A save closes it through `visible` instead. */
  const requestClose = () => {
    if (!guard || !typed) return onClose();
    y.value = withTiming(0, { duration: outMs, easing: EASE_OUT }); // a drag that got here goes back up
    void askThen(onClose);
  };

  const askThen = async (leave: () => void) => {
    if (asking.current) return;
    asking.current = true;
    const ok = await confirm({ title: t.common.discardTitle, message: t.common.discardBody, confirmLabel: t.common.discard });
    asking.current = false;
    if (!ok) return;
    setTyped(false);
    leave();
  };
  usePreventRemove(visible && guard && typed, ({ repeat }) => void askThen(repeat));

  const onLayout = (e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    height.value = h;
    if (entered.current || !visible) return;
    entered.current = true;
    y.value = dialog ? 0 : h;
    y.value = withTiming(0, { duration: inMs, easing: EASE_OUT });
    fade.value = withTiming(1, { duration: inMs });
  };

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const top = e.nativeEvent.contentOffset.y <= 1;
    if (top !== atTop) setAtTop(top);
  };

  // Native: the whole panel drags until the content is scrolled. Web: only the header drags,
  // so touch scrolling inside the content keeps working in mobile browsers. Two gestures with
  // exclusive `enabled` flags keep the view tree stable (swapping wrappers would remount the list).
  const wholePanelDrags = !isWeb && atTop;
  const onDragUpdate = (e: { translationY: number }) => {
    'worklet';
    // Down follows the finger; up gives a little rubber band.
    y.value = e.translationY >= 0 ? e.translationY : -Math.sqrt(-e.translationY) * 2;
  };
  const onDragEnd = (e: { translationY: number; velocityY: number }) => {
    'worklet';
    if (e.translationY > height.value * 0.3 || e.velocityY > 900) scheduleOnRN(requestClose);
    else y.value = withTiming(0, { duration: motion.standard, easing: EASE_OUT });
  };
  const panelPan = usePanGesture({
    enabled: !dialog && wholePanelDrags,
    activeOffsetY: 8,
    failOffsetX: [-24, 24],
    onUpdate: onDragUpdate,
    onDeactivate: onDragEnd,
  });
  const headerPan = usePanGesture({
    enabled: !dialog && !wholePanelDrags,
    activeOffsetY: 8,
    failOffsetX: [-24, 24],
    onUpdate: onDragUpdate,
    onDeactivate: onDragEnd,
  });

  const backdrop = useAnimatedStyle(() => ({ opacity: fade.value }));
  // Reset opacity as well as transform when a wide web dialog becomes a phone sheet.
  const panel = useAnimatedStyle(() =>
    dialog
      ? { opacity: fade.value, transform: [{ scale: reduce ? 1 : 0.96 + fade.value * 0.04 }] }
      : { opacity: 1, transform: [{ translateY: y.value }] },
  );

  if (!mounted) return null;

  const maxHeight = dialog ? winH * 0.8 : winH - kb - insets.top - space.xl;

  const header = (
    <View>
      {dialog ? null : (
        <View style={styles.handleArea}>
          <View style={[styles.handle, { backgroundColor: colors.border }]} />
        </View>
      )}
      {title ? (
        <View style={[styles.titleRow, dialog ? { paddingTop: space.sm } : null]}>
          <Heading level={4} style={{ flex: 1 }} numberOfLines={2}>
            {title}
          </Heading>
          <PressableScale accessibilityRole="button" accessibilityLabel={t.common.close} onPress={requestClose} style={styles.close}>
            <Ionicons name="close" size={24} color={colors.textMuted} />
          </PressableScale>
        </View>
      ) : null}
    </View>
  );

  const body = (
    <Animated.View
      accessibilityViewIsModal
      role="dialog"
      aria-modal
      aria-label={title}
      onLayout={onLayout}
      style={[
        styles.panel,
        dialog ? styles.dialog : styles.sheet,
        {
          backgroundColor: colors.card,
          maxHeight,
          paddingBottom: dialog || kb ? space.sm : Math.max(insets.bottom, space.lg),
        },
        elevation(colors, 'large'),
        panel,
      ]}
    >
      <GestureDetector gesture={headerPan}>{header}</GestureDetector>
      <ScrollView
        style={styles.scroll}
        onScroll={onScroll}
        scrollEventThrottle={32}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        bounces={false}
        overScrollMode="never"
      >
        <SheetTypedContext value={markTyped}>{children}</SheetTypedContext>
      </ScrollView>
      {footer}
    </Animated.View>
  );

  return (
    <Modal visible transparent animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={requestClose}>
      {/* Modals render outside the app's root view, so gestures need their own root here. */}
      <GestureHandlerRootView style={styles.fill}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }, backdrop]}>
          <Pressable accessibilityRole="button" accessibilityLabel={t.common.close} onPress={requestClose} style={styles.fill} />
        </Animated.View>
        <View style={[styles.dock, dialog ? styles.dockCentre : { paddingBottom: kb }]} pointerEvents="box-none">
          <GestureDetector gesture={panelPan}>{body}</GestureDetector>
        </View>
        {/* The app's own outlet is behind this modal: a failed save would show nothing. */}
        <ToastOutlet />
      </GestureHandlerRootView>
    </Modal>
  );
}

/** A row in a sheet: icon, label, optional detail, and a check when selected. */
export function SheetOption({
  label,
  icon,
  detail,
  selected,
  tone = 'text',
  onPress,
  swatch,
}: {
  label: string;
  icon?: IconName;
  detail?: string;
  selected?: boolean;
  tone?: 'text' | 'danger';
  onPress: () => void;
  /** A small colour dot in place of the icon (status options). */
  swatch?: string;
}) {
  const { colors } = useTheme();
  const fg = tone === 'danger' ? colors.danger : colors.text;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      scaleTo={0.98}
      onPress={() => {
        haptic.select();
        onPress();
      }}
      style={[styles.option, selected ? { backgroundColor: colors.primarySoft } : null]}
    >
      {swatch ? (
        <View style={styles.iconBox}>
          <View style={[styles.swatch, { backgroundColor: swatch }]} />
        </View>
      ) : icon ? (
        <View style={styles.iconBox}>
          <Ionicons name={icon} size={22} color={tone === 'danger' ? colors.danger : colors.textMuted} />
        </View>
      ) : null}
      <Txt weight={selected ? 'semibold' : 'regular'} style={{ flex: 1, color: selected ? colors.primarySoftFg : fg }} numberOfLines={1}>
        {label}
      </Txt>
      {detail ? (
        <Txt size="small" tone="muted">
          {detail}
        </Txt>
      ) : null}
      {selected ? <Ionicons name="checkmark" size={22} color={colors.primarySoftFg} /> : null}
    </PressableScale>
  );
}

/** A small label above a group of sheet options. */
export function SheetSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Txt size="small" weight="semibold" tone="muted" accessibilityRole="header" style={styles.sectionTitle}>
        {title}
      </Txt>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  dock: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, justifyContent: 'flex-end', alignItems: 'center' },
  dockCentre: { justifyContent: 'center', padding: space.xl },
  panel: { width: '100%', paddingHorizontal: space.sm },
  sheet: { maxWidth: 560, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg },
  dialog: { maxWidth: 520, borderRadius: radius.lg, paddingTop: space.sm },
  scroll: { flexGrow: 0, flexShrink: 1 },
  handleArea: { alignItems: 'center', paddingTop: space.sm, paddingBottom: space.xs },
  handle: { width: 40, height: 4, borderRadius: radius.pill },
  titleRow: { flexDirection: 'row', alignItems: 'center', paddingLeft: space.sm, minHeight: TAP },
  close: { width: TAP, height: TAP, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill },
  section: { paddingTop: space.sm },
  sectionTitle: { paddingHorizontal: space.sm, paddingVertical: space.xs },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: 52,
    paddingHorizontal: space.sm,
    borderRadius: radius.md,
  },
  iconBox: { width: 24, alignItems: 'center' },
  swatch: { width: 12, height: 12, borderRadius: radius.pill },
});
