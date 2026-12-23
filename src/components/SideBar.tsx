import { router } from 'expo-router';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/lib/auth';
import { useT } from '@/lib/i18n';
import { useTheme } from '@/theme/ThemeProvider';
import { SIDEBAR_WIDTH, space } from '@/theme/tokens';
import { Brand } from './Brand';
import { NavigationGroups } from './NavigationGroups';
import { Button } from './ui';

/**
 * The bottom tabs as a sidebar on wide screens (>= SIDEBAR): every page, Used as the Tabs `tabBar` (see app/(tabs)/_layout.tsx).
 */
export function SideBar() {
  const t = useT();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { session, loading } = useAuth();
  return (
    <View style={[styles.bar, { backgroundColor: colors.tabBar, borderRightColor: colors.border, paddingTop: insets.top + space.lg }]}>
      <View style={styles.brand}>
        <Brand compact />
      </View>
      <ScrollView contentContainerStyle={{ padding: space.sm, paddingBottom: insets.bottom + space.lg }}>
        <NavigationGroups />
      </ScrollView>
      {!session && !loading ? (
        <Button label={t.auth.signIn} variant="outline" icon="log-in-outline" onPress={() => router.push('/auth')} style={{ margin: space.md }} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { width: SIDEBAR_WIDTH, borderRightWidth: StyleSheet.hairlineWidth, gap: space.md },
  brand: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.lg },
});
