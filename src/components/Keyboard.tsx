import React from 'react';
import type { ScrollView, ScrollViewProps, StyleProp, ViewStyle } from 'react-native';
import { KeyboardAwareScrollView, KeyboardProvider, KeyboardStickyView } from 'react-native-keyboard-controller';

/*
 * Keyboard handling for forms (Android and iOS), on react-native-keyboard-controller,
 * which Bluesky also uses. SDK 58 Android is edge-to-edge, so the window no longer
 * shrinks for the keyboard and a plain KeyboardAvoidingView leaves bottom bars
 * covered; these follow the keyboard frame by frame instead.
 * The web build uses Keyboard.web.tsx (plain ScrollView/View): browsers handle it.
 */

/** Mounted once at the root. */
export function KeyboardRoot({ children }: { children: React.ReactNode }) {
  // Edge-to-edge (always on in SDK 58) is detected by the library itself.
  return <KeyboardProvider>{children}</KeyboardProvider>;
}

/**
 * A form's ScrollView: scrolls the focused input into view above the keyboard,
 * keeping `bottomOffset` px clear (room for a sticky bar).
 */
export function KeyboardScroll({ bottomOffset = 24, ref, ...props }: ScrollViewProps & { bottomOffset?: number; ref?: React.Ref<React.ComponentRef<typeof ScrollView>> }) {
  return <KeyboardAwareScrollView ref={ref as never} bottomOffset={bottomOffset} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" {...props} />;
}

/**
 * A bottom bar (Save) that rides on top of the keyboard. `insetBottom` is the
 * bar's own safe-area padding, which the keyboard covers, so the bar drops by
 * that much while the keyboard is up and sits flush on it.
 */
export function KeyboardBar({ children, style, insetBottom = 0 }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; insetBottom?: number }) {
  return (
    <KeyboardStickyView offset={{ closed: 0, opened: insetBottom }} style={style}>
      {children}
    </KeyboardStickyView>
  );
}
