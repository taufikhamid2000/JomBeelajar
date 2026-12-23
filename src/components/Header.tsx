import { router } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useT } from '@/lib/i18n';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import { Heading, IconButton } from './ui';

export function Header({ title, right, onBack }: { title?: string; right?: React.ReactNode; onBack?: () => void }) {
  const { colors } = useTheme();
  const t = useT();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/dashboard'));
  return (
    <View style={[styles.bar, { borderBottomColor: colors.border }]}>
      <IconButton icon="chevron-back" label={t.common.back} onPress={onBack ?? back} />
      <Heading level={4} numberOfLines={1} style={{ flex: 1 }}>
        {title ?? ''}
      </Heading>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingHorizontal: space.xs, gap: space.xs, borderBottomWidth: StyleSheet.hairlineWidth },
});
