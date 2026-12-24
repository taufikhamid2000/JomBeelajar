import { router } from 'expo-router';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/lib/auth';
import { useT } from '@/lib/i18n';
import { useRandom } from '@/lib/random';
import { useTheme } from '@/theme/ThemeProvider';
import { SIDEBAR_WIDTH, space } from '@/theme/tokens';
import { Brand } from './Brand';
import { NavigationGroups } from './NavigationGroups';
import { Button, Txt } from './ui';

/** The same sidebar in every Jom app (>= SIDEBAR). Only the main button differs. Used as the Tabs `tabBar`. */
export function SideBar() {
  const t = useT();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { busy, open } = useRandom();
  return (
    <View style={[styles.bar, { backgroundColor: colors.tabBar, borderRightColor: colors.border, paddingTop: insets.top + space.lg }]}>
      <View style={styles.brand}>
        <Brand compact />
      </View>
      <Button label={t.learn.randomQuiz} icon="shuffle-outline" loading={busy} onPress={() => void open('quizzes')} style={styles.action} />
      <ScrollView style={styles.pages} contentContainerStyle={styles.pagesContent}>
        <NavigationGroups />
      </ScrollView>
      <Account />
    </View>
  );
}

/** Demo sessions show nothing here: signing out would lose their data, so that stays in Settings. */
function Account() {
  const t = useT();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { session, loading, isAnonymous, email, signOut } = useAuth();
  if (loading || isAnonymous) return null;
  const fullName = session?.user.user_metadata?.full_name;
  const name = typeof fullName === 'string' && fullName ? fullName : email;
  return (
    <View style={[styles.account, { borderTopColor: colors.border, paddingBottom: insets.bottom + space.md }]}>
      {session ? (
        <>
          <Txt size="small" weight="semibold" numberOfLines={1} style={styles.name}>{name}</Txt>
          <Button label={t.auth.signOut} variant="outline" icon="log-out-outline" onPress={() => void signOut()} />
        </>
      ) : (
        <Button label={t.auth.signIn} variant="outline" icon="log-in-outline" onPress={() => router.push('/auth')} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { width: SIDEBAR_WIDTH, borderRightWidth: StyleSheet.hairlineWidth, gap: space.md },
  brand: { paddingHorizontal: space.lg },
  action: { marginHorizontal: space.md },
  pages: { flex: 1 },
  pagesContent: { padding: space.sm, paddingBottom: space.lg },
  account: { borderTopWidth: StyleSheet.hairlineWidth, padding: space.md, gap: space.sm },
  name: { paddingHorizontal: space.md },
});
