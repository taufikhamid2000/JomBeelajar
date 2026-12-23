import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { ink, radius } from '@/theme/tokens';

/** The skyline is purely decorative. Keep it to the right, behind the text. */
export function HeroSurface({ children, compact = false }: { children: React.ReactNode; compact?: boolean }) {
  return (
    <View style={[styles.surface, compact && { borderRadius: radius.lg }]}>
      <Image accessible={false} source={require('../../assets/kuala-lumpur.png')} resizeMode="stretch"
        style={[styles.scene, compact && { width: 220, height: 99 }]} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  surface: { overflow: 'hidden', borderRadius: radius.xl, backgroundColor: ink.surface },
  scene: { position: 'absolute', right: 0, bottom: 0, width: 420, height: 189, opacity: 0.13 },
});
