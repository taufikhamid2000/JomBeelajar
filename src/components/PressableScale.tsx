import React from 'react';
import { Pressable, type GestureResponderEvent, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { motion } from '@/theme/tokens';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** Springy ease-out with a slight overshoot (easeOutBack). */
const SPRING = Easing.bezier(0.34, 1.56, 0.64, 1);

export type PressableScaleProps = Omit<PressableProps, 'style' | 'children'> & {
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
  /** Scale while pressed. Defaults to motion.pressScale (0.95). */
  scaleTo?: number;
};

/**
 * The app's one tappable surface: scales to 0.95 while pressed and springs
 * back (~200ms, slight overshoot). Every tappable card, button and chip uses
 * it so press feedback is the same everywhere. Reduced motion: no scale.
 */
export function PressableScale({ scaleTo = motion.pressScale, style, onPressIn, onPressOut, disabled, children, ...rest }: PressableScaleProps) {
  const scale = useSharedValue(1);
  const reduce = useReducedMotion();
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const to = (v: number) => {
    if (reduce) return;
    scale.value = withTiming(v, { duration: motion.standard, easing: SPRING });
  };

  return (
    <AnimatedPressable
      {...rest}
      disabled={disabled}
      onPressIn={(e: GestureResponderEvent) => {
        to(scaleTo);
        onPressIn?.(e);
      }}
      onPressOut={(e: GestureResponderEvent) => {
        to(1);
        onPressOut?.(e);
      }}
      style={[style, animated]}
    >
      {children}
    </AnimatedPressable>
  );
}
