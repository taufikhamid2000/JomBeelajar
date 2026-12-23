import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/ThemeProvider';
import { MAX_WIDTH } from '@/theme/tokens';

/** Themed page background with a centred max-width column (matters on web). */
export function Screen({
  children,
  top = true,
  style,
}: {
  children: React.ReactNode;
  top?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: top ? insets.top : 0 }}>
      <View style={[{ flex: 1, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' }, style]}>{children}</View>
    </View>
  );
}
