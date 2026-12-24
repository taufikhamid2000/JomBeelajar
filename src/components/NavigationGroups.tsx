import { Ionicons } from '@expo/vector-icons';
import { router, usePathname } from 'expo-router';
import React, { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { useT } from '@/lib/i18n';
import { JOM_ID_PORTAL } from '@/lib/jomId';
import { activePage, MORE_PAGES, NAV_PAGES, type NavPage } from '@/lib/navPages';
import { usePermissions } from '@/lib/role';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space, TAP } from '@/theme/tokens';
import { PressableScale } from './PressableScale';
import { Card, SectionLabel, Txt } from './ui';

function Destination({ page, active, mobile }: { page: NavPage; active?: boolean; mobile?: boolean }) {
  const { colors } = useTheme();
  const t = useT();
  const [hovered, setHovered] = useState(false);
  return (
    <PressableScale
      accessibilityRole="link"
      accessibilityState={{ selected: active }}
      accessibilityLabel={t.nav[page.id]}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      onPress={() => (page.external ? Linking.openURL(page.href) : router.navigate(page.href as never))}
      style={[
        styles.item,
        mobile && { paddingHorizontal: space.xs, minHeight: TAP + space.sm },
        hovered && { backgroundColor: colors.fill },
        active && { backgroundColor: colors.primarySoft },
      ]}
    >
      <Ionicons name={page.icon} size={21} color={active || mobile ? colors.primaryText : colors.textMuted} />
      <Txt size={mobile ? 'standard' : 'small'} weight={active ? 'bold' : 'semibold'} tone={active ? 'primary' : 'text'} style={{ flex: 1 }}>
        {t.nav[page.id]}
      </Txt>
      {page.external ? <Ionicons name="open-outline" size={16} color={colors.textFaint} /> : mobile && <Ionicons name="chevron-forward" size={18} color={colors.textFaint} />}
    </PressableScale>
  );
}

export function NavigationGroups({ mobile }: { mobile?: boolean }) {
  const t = useT();
  const { colors } = useTheme();
  const staff = usePermissions().data?.canModerateOwnSchool;
  const current = activePage(usePathname())?.id;
  const shown = (page: NavPage) => !page.staff || !!staff;
  const more = (
    <>
      {(mobile ? MORE_PAGES : MORE_PAGES.filter((page) => !page.main)).filter(shown).map((page) => <Destination key={page.id} page={page} mobile={mobile} active={page.id === current} />)}
      <PressableScale accessibilityRole="link" accessibilityLabel={t.nav.jomId} onPress={() => Linking.openURL(JOM_ID_PORTAL)}
        style={[styles.item, mobile && { paddingHorizontal: space.xs, minHeight: TAP + space.sm }]}>
        <Ionicons name="id-card-outline" size={21} color={mobile ? colors.primaryText : colors.textMuted} />
        <Txt size={mobile ? 'standard' : 'small'} weight="semibold" style={{ flex: 1 }}>{t.nav.jomId}</Txt>
        <Ionicons name="open-outline" size={16} color={colors.textFaint} />
      </PressableScale>
    </>
  );
  if (mobile) return <Card style={{ gap: 0, paddingVertical: space.xs }}>{more}</Card>;
  return (
    <View style={{ gap: space.lg }}>
      <View>{NAV_PAGES.filter((page) => (page.tab || page.main) && shown(page)).map((page) => <Destination key={page.id} page={page} active={page.id === current} />)}</View>
      <View>
        <View style={{ paddingHorizontal: space.md, paddingBottom: space.xs }}>
          <SectionLabel>{t.nav.moreGroup}</SectionLabel>
        </View>
        {more}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  item: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: TAP, paddingHorizontal: space.md, borderRadius: radius.md },
});
