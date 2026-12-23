import React from 'react';
import { ScrollView } from 'react-native';
import { NavigationGroups } from '@/components/NavigationGroups';
import { Screen } from '@/components/Screen';
import { TabTitle } from '@/components/TabTitle';
import { useT } from '@/lib/i18n';
import { useLayout } from '@/theme/layout';
import { space } from '@/theme/tokens';

export default function MoreScreen() {
  const t = useT();
  const { gutter } = useLayout();
  return (
    <Screen>
      <TabTitle title={t.nav.more} />
      <ScrollView contentContainerStyle={{ padding: gutter, paddingBottom: space.xxl }}>
        <NavigationGroups mobile />
      </ScrollView>
    </Screen>
  );
}
