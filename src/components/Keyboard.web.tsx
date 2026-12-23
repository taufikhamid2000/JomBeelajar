import React from 'react';
import { ScrollView, View, type ScrollViewProps, type StyleProp, type ViewStyle } from 'react-native';

/* Web: the browser moves content for the on-screen keyboard, so these are plain views. See Keyboard.tsx. */

export function KeyboardRoot({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

export function KeyboardScroll({ bottomOffset: _bottomOffset, ref, ...props }: ScrollViewProps & { bottomOffset?: number; ref?: React.Ref<React.ComponentRef<typeof ScrollView>> }) {
  return <ScrollView ref={ref} keyboardShouldPersistTaps="handled" {...props} />;
}

export function KeyboardBar({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; insetBottom?: number }) {
  return <View style={style}>{children}</View>;
}
