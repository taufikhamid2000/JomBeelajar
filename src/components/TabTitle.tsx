import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useLayout } from '@/theme/layout';
import { space } from '@/theme/tokens';
import { Heading } from './ui';

/** Large title for a tab screen (tabs have no back button), with optional actions on the right. */
export function TabTitle({ title, right }: { title: string; right?: React.ReactNode }) {
  const { gutter } = useLayout();
  return (
    <View style={[styles.row, { paddingHorizontal: gutter }]}>
      <Heading level={2} numberOfLines={1} style={{ flex: 1 }}>
        {title}
      </Heading>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingTop: space.sm, gap: space.xs } });
