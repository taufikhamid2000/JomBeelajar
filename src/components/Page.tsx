import { router } from 'expo-router';
import React from 'react';
import { ScrollView, View } from 'react-native';
import { useLayout } from '@/theme/layout';
import { DASHBOARD_WIDTH, space, SPLIT } from '@/theme/tokens';
import { Header } from './Header';
import { Screen } from './Screen';
import { TabTitle } from './TabTitle';

/** A scrolling page: a large title for tabs, or a back bar when `back` names the parent page. */
export function Page({ title, back, right, wide, scrollRef, children }: { title: string; back?: string; right?: React.ReactNode; wide?: boolean; scrollRef?: React.Ref<React.ComponentRef<typeof ScrollView>>; children: React.ReactNode }) {
  const { gutter, width } = useLayout();
  return (
    <Screen style={wide && width >= SPLIT ? { maxWidth: DASHBOARD_WIDTH } : undefined}>
      {back ? <Header title={title} right={right} onBack={() => router.navigate(back as never)} /> : <TabTitle title={title} right={right} />}
      <ScrollView ref={scrollRef} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: gutter, paddingBottom: space.xxxl, gap: space.lg }}>
        {children}
      </ScrollView>
    </Screen>
  );
}

/** Two columns from laptop width, one below it. */
export function Columns({ main, side }: { main: React.ReactNode; side: React.ReactNode }) {
  const split = useLayout().width >= SPLIT;
  if (!side) return <View style={{ gap: space.lg }}>{main}</View>;
  return (
    <View style={split ? { flexDirection: 'row', alignItems: 'flex-start', gap: space.xl } : { gap: space.lg }}>
      <View style={[{ gap: space.lg, minWidth: 0 }, split && { flex: 1.3 }]}>{main}</View>
      <View style={[{ gap: space.lg, minWidth: 0 }, split && { flex: 1 }]}>{side}</View>
    </View>
  );
}
