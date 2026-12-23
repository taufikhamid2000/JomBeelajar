import React, { useEffect } from 'react';
import { StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useT } from '@/lib/i18n';
import { useLayout } from '@/theme/layout';
import { useTheme } from '@/theme/ThemeProvider';
import { elevation, radius, space } from '@/theme/tokens';

/** One placeholder block, pulsing gently. Static under reduced motion. */
export function Bone({ width = '100%', height = 16, round, style }: { width?: DimensionValue; height?: number; round?: number; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  const reduce = useReducedMotion();
  const o = useSharedValue(1);
  useEffect(() => {
    if (reduce) return;
    const ease = Easing.inOut(Easing.quad);
    o.value = withRepeat(withSequence(withTiming(0.45, { duration: 700, easing: ease }), withTiming(1, { duration: 700, easing: ease })), -1);
    return () => cancelAnimation(o);
  }, [o, reduce]);
  const pulse = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.View style={[{ width, height, borderRadius: round ?? radius.sm, backgroundColor: colors.skeleton }, pulse, style]} />;
}

/** Announces "Loading" once for a whole skeleton block. */
function Busy({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useT();
  return (
    <View accessible accessibilityLabel={t.common.loading} aria-busy style={style}>
      <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={{ gap: space.md }}>
        {children}
      </View>
    </View>
  );
}

function CardBone({ compact }: { compact?: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: colors.card }, elevation(colors)]}>
      <View style={styles.row}>
        <Bone width={48} height={48} round={radius.md} />
        <View style={{ flex: 1, gap: space.sm, paddingTop: 2 }}>
          <Bone width="75%" height={20} />
          <Bone width="45%" height={14} />
        </View>
      </View>
      {!compact ? <Bone width="85%" height={14} /> : null}
      <View style={[styles.row, { alignItems: 'center' }]}>
        <Bone width={72} height={24} round={radius.pill} />
        <View style={{ flex: 1 }} />
        <Bone width={88} height={12} />
      </View>
    </View>
  );
}

/** List placeholder: card-shaped rows, so nothing jumps when data lands. */
export function ListSkeleton({ count = 4, compact }: { count?: number; compact?: boolean }) {
  return (
    <Busy>
      {Array.from({ length: count }, (_, i) => (
        <CardBone key={i} compact={compact} />
      ))}
    </Busy>
  );
}

/** Detail placeholder: header card plus two section cards. */
export function DetailSkeleton() {
  const { colors } = useTheme();
  const { gutter } = useLayout();
  const card = [styles.card, { backgroundColor: colors.card }, elevation(colors)];
  return (
    <Busy style={{ padding: gutter }}>
      <View style={card}>
        <View style={styles.row}>
          <Bone width={56} height={56} round={radius.md} />
          <View style={{ flex: 1, gap: space.sm, paddingTop: 2 }}>
            <Bone width="80%" height={24} />
            <Bone width="50%" height={16} />
          </View>
        </View>
        <Bone width={88} height={24} round={radius.pill} />
        <Bone width="70%" height={16} />
        <Bone width="60%" height={16} />
        <Bone width="65%" height={16} />
      </View>
      {[0, 1].map((i) => (
        <View key={i} style={card}>
          <Bone width="40%" height={20} />
          <Bone height={16} />
          <Bone width="90%" height={16} />
          <Bone width="75%" height={16} />
        </View>
      ))}
    </Busy>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.md, padding: space.lg, gap: space.md },
  row: { flexDirection: 'row', gap: space.md },
});
