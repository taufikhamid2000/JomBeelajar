import { Ionicons } from '@expo/vector-icons';
import React, { useContext, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Animated,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { hashIndex, initials } from '@/lib/domain';
import { haptic } from '@/lib/haptics';
import { useT } from '@/lib/i18n';
import { useLayout } from '@/theme/layout';
import { useDisplayFace, useTheme } from '@/theme/ThemeProvider';
import {
  elevation,
  heading,
  ink,
  radius,
  space,
  TAP,
  text,
  weight as weights,
  type HeadingLevel,
  type ShadowLevel,
  type TextSize,
  type Weight,
} from '@/theme/tokens';
import { PressableScale } from './PressableScale';
import { SheetTypedContext } from './sheetGuard';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];
export type Tone = 'text' | 'muted' | 'faint' | 'primary' | 'danger' | 'accent' | 'success';

/** Fade + small translate on mount. Skipped when the OS asks for reduced motion. */
export function FadeIn({
  children,
  delay = 0,
  style,
}: {
  children: React.ReactNode;
  delay?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduce) => {
        if (cancelled) return;
        if (reduce) {
          v.setValue(1);
          return;
        }
        Animated.timing(v, {
          toValue: 1,
          duration: 250,
          delay,
          useNativeDriver: Platform.OS !== 'web',
        }).start();
      });
    return () => {
      cancelled = true;
    };
  }, [v, delay]);
  return (
    <Animated.View
      style={[
        style,
        { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) }] },
      ]}
    >
      {children}
    </Animated.View>
  );
}

function useTone(tone: Tone): string {
  const { colors } = useTheme();
  return {
    text: colors.text,
    muted: colors.textMuted,
    faint: colors.textFaint,
    primary: colors.primaryText,
    danger: colors.danger,
    accent: colors.accent,
    success: colors.success,
  }[tone];
}

/** Body text. Sizes come from tokens.text (large 18, standard 16, small 14, xsmall 12). */
export function Txt({
  children,
  size = 'standard',
  weight = 'regular',
  tone = 'text',
  style,
  numberOfLines,
  tabular,
  ...rest
}: {
  children: React.ReactNode;
  size?: TextSize;
  weight?: Weight;
  tone?: Tone;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
  /** Equal-width digits, so amounts line up and don't jiggle when they change. */
  tabular?: boolean;
} & Omit<React.ComponentProps<typeof Text>, 'style' | 'children'>) {
  const color = useTone(tone);
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[{ color, ...text[size], fontWeight: weights[weight] }, tabular && styles.tabular, style]}
      {...rest}
    >
      {children}
    </Text>
  );
}

/** Headings h1–h4 (tokens.heading), larger from tablet width. A header for screen readers. */
export function Heading({
  children,
  level,
  weight,
  tone = 'text',
  style,
  numberOfLines,
  ...rest
}: {
  children: React.ReactNode;
  level: HeadingLevel;
  weight?: Weight;
  tone?: Tone;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
} & Omit<React.ComponentProps<typeof Text>, 'style' | 'children'>) {
  const color = useTone(tone);
  const { isTablet } = useLayout();
  const face = useDisplayFace();
  const m = heading[level][isTablet ? 'tablet' : 'phone'];
  const w = weight ?? (level === 4 ? 'semibold' : 'bold');
  return (
    <Text accessibilityRole="header" numberOfLines={numberOfLines} style={[{ color, ...m, fontWeight: weights[w] }, w === 'bold' && { ...face, letterSpacing: -m.fontSize * 0.035 }, style]} {...rest}>
      {children}
    </Text>
  );
}

/**
 * A raised surface: white + soft shadow on light, card fill + hairline border
 * on dark. Pass onPress to make the whole card tappable (with press scale).
 * tone="hero" is the one focal card of a screen (soft primary tint); use it once per screen.
 */
export function Card({
  children,
  style,
  level = 'small',
  tone = 'default',
  onPress,
  onLongPress,
  accessibilityLabel,
  accessibilityHint,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  level?: ShadowLevel;
  tone?: 'default' | 'hero';
  onPress?: () => void;
  onLongPress?: () => void;
  accessibilityLabel?: string;
  accessibilityHint?: string;
}) {
  const { colors } = useTheme();
  const base = [
    styles.card,
    { backgroundColor: tone === 'hero' ? colors.heroBg : colors.card },
    elevation(colors, level),
    tone === 'hero' && colors.elevation === 'border' ? { borderColor: colors.primarySoft } : null,
    style,
  ];
  if (!onPress) return <View style={base}>{children}</View>;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      onLongPress={onLongPress}
      style={base}
    >
      {children}
    </PressableScale>
  );
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'standard',
  icon,
  endIcon,
  loading,
  disabled,
  style,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  /** `dark` and `plain` are for buttons on the yellow hero. */
  variant?: 'primary' | 'outline' | 'ghost' | 'danger' | 'dark' | 'plain';
  /** standard: 48 high. small: 40 high, hit area still 48. */
  size?: 'standard' | 'small';
  icon?: IconName;
  endIcon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}) {
  const { colors } = useTheme();
  const fg =
    variant === 'dark' ? ink.surface : variant === 'plain' ? ink.onSurface : variant === 'primary' ? colors.primaryFg : variant === 'danger' ? colors.danger : variant === 'ghost' ? colors.primaryText : colors.text;
  const bg = variant === 'primary' ? colors.primary : variant === 'dark' ? ink.onSurface : 'transparent';
  const onHero = variant === 'dark' || variant === 'plain';
  const borderColor = onHero ? ink.onSurface : variant === 'primary' ? colors.primary : variant === 'danger' ? colors.danger : variant === 'ghost' ? 'transparent' : colors.border;
  const off = disabled || loading;
  const [hovered, setHovered] = useState(false);
  const small = size === 'small';
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      disabled={off}
      onPress={() => {
        if (variant === 'primary') haptic.light();
        onPress();
      }}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      hitSlop={small ? 4 : undefined}
      style={[
        styles.button,
        small && styles.buttonSmall,
        { backgroundColor: bg, borderColor, opacity: disabled && !loading ? 0.5 : 1 },
        style,
        hovered && !off && (variant === 'primary' || onHero ? { opacity: 0.8 } : { backgroundColor: variant === 'danger' ? colors.dangerSoft : colors.fill }),
      ]}
    >
      {loading ? <ActivityIndicator size="small" color={fg} /> : icon ? <Ionicons name={icon} size={small ? 16 : 20} color={fg} /> : null}
      <Text style={{ color: fg, ...text[small ? 'small' : 'standard'], fontWeight: weights.semibold, flexShrink: 1, textAlign: 'center' }} numberOfLines={2}>
        {label}
      </Text>
      {!loading && endIcon ? <Ionicons name={endIcon} size={small ? 16 : 20} color={fg} /> : null}
    </PressableScale>
  );
}

export function IconButton({
  icon,
  onPress,
  label,
  tone = 'text',
}: {
  icon: IconName;
  onPress: () => void;
  label: string;
  tone?: 'text' | 'primary';
}) {
  const { colors } = useTheme();
  return (
    <PressableScale accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={styles.iconBtn}>
      <Ionicons name={icon} size={24} color={tone === 'primary' ? colors.primaryText : colors.text} />
    </PressableScale>
  );
}

export function Chip({
  label,
  selected,
  onPress,
  count,
  icon,
  accessibilityLabel,
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
  count?: number;
  icon?: IconName;
  accessibilityLabel?: string;
}) {
  const { colors } = useTheme();
  const fg = selected ? colors.chipSelectedFg : colors.text;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected: !!selected }}
      onPress={() => {
        haptic.select();
        onPress();
      }}
      hitSlop={4}
      style={[
        styles.chip,
        selected
          ? { backgroundColor: colors.chipSelectedBg, borderColor: colors.chipSelectedBg }
          : { backgroundColor: colors.card, borderColor: colors.border },
      ]}
    >
      {icon ? <Ionicons name={icon} size={16} color={fg} /> : null}
      <Text style={{ color: fg, ...text.small, fontWeight: weights.semibold }}>{label}</Text>
      {count !== undefined ? (
        <View style={[styles.badge, { backgroundColor: selected ? colors.bg : colors.fill }]}>
          <Text style={{ color: colors.text, ...text.xsmall, fontWeight: weights.bold }}>{count}</Text>
        </View>
      ) : null}
    </PressableScale>
  );
}

export function LogoTile({ name, size = 48 }: { name: string | null | undefined; size?: number }) {
  const { colors } = useTheme();
  const tint = colors.tiles[hashIndex(name ?? '', colors.tiles.length)];
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size,
        height: size,
        borderRadius: radius.md,
        backgroundColor: tint.bg,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ color: tint.fg, fontWeight: weights.bold, fontSize: Math.round(size * 0.38) }}>{initials(name)}</Text>
    </View>
  );
}

export function InfoRow({ icon, children }: { icon: IconName; children: React.ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={styles.infoRow}>
      <Ionicons name={icon} size={20} color={colors.textMuted} style={{ marginTop: 2 }} />
      <Txt style={{ flex: 1 }}>{children}</Txt>
    </View>
  );
}

export function Divider({ thick }: { thick?: boolean }) {
  const { colors } = useTheme();
  return <View style={{ height: thick ? space.sm : StyleSheet.hairlineWidth, backgroundColor: thick ? colors.divider : colors.border }} />;
}

export function EmptyState({
  icon,
  title,
  body,
  children,
}: {
  icon: IconName;
  title: string;
  body?: string;
  children?: React.ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <FadeIn style={styles.empty}>
      <View style={[styles.emptyIcon, { backgroundColor: colors.primarySoft }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Ionicons name={icon} size={36} color={colors.primarySoftFg} />
      </View>
      <View style={styles.emptyText}>
        <Heading level={3} style={{ textAlign: 'center' }}>
          {title}
        </Heading>
        {body ? (
          <Txt tone="muted" style={{ textAlign: 'center' }}>
            {body}
          </Txt>
        ) : null}
      </View>
      {children ? <View style={styles.emptyActions}>{children}</View> : null}
    </FadeIn>
  );
}

export function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <Txt size="xsmall" weight="bold" tone="faint" accessibilityRole="header" style={{ textTransform: 'uppercase', letterSpacing: 0.8 }}>
      {children}
    </Txt>
  );
}

/** Text input: 48 high, label above, focus ring, error below (announced). */
export function Field({
  label,
  error,
  hint,
  right,
  ...input
}: { label?: string; error?: string | null; hint?: string; right?: React.ReactNode } & TextInputProps) {
  const { colors } = useTheme();
  const [focus, setFocus] = useState(false);
  const typed = useContext(SheetTypedContext);
  return (
    <View style={{ gap: space.sm }}>
      {label ? (
        <Txt size="small" weight="semibold">
          {label}
        </Txt>
      ) : null}
      <View>
        <TextInput
          accessibilityLabel={label}
          aria-invalid={!!error}
          placeholderTextColor={colors.textFaint}
          {...input}
          onChangeText={(v) => {
            typed();
            input.onChangeText?.(v);
          }}
          onFocus={(e) => {
            setFocus(true);
            input.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocus(false);
            input.onBlur?.(e);
          }}
          style={[
            styles.input,
            {
              backgroundColor: colors.card,
              color: colors.text,
              borderColor: error ? colors.danger : focus ? colors.primaryText : colors.border,
              paddingRight: right ? TAP : space.md,
              minHeight: input.multiline ? 112 : TAP,
              paddingVertical: input.multiline ? space.md : 0,
              lineHeight: input.multiline ? text.standard.lineHeight : undefined,
              textAlignVertical: input.multiline ? 'top' : 'center',
            },
            focus ? { boxShadow: `0px 0px 0px 3px ${error ? colors.dangerSoft : colors.ring}` } : null,
            Platform.OS === 'web' ? ({ outlineWidth: 0 } as TextStyle) : null,
            input.style,
          ]}
        />
        {right ? <View style={styles.inputRight}>{right}</View> : null}
      </View>
      {error ? (
        <View style={styles.error}>
          <Ionicons name="alert-circle" size={16} color={colors.danger} style={{ marginTop: 2 }} />
          <Txt size="small" tone="danger" accessibilityRole="alert" style={{ flex: 1 }}>
            {error}
          </Txt>
        </View>
      ) : hint ? (
        <Txt size="small" tone="muted">
          {hint}
        </Txt>
      ) : null}
    </View>
  );
}

export function Banner({ tone, children }: { tone: 'danger' | 'info'; children: React.ReactNode }) {
  const { colors } = useTheme();
  const c = tone === 'danger' ? colors.danger : colors.primaryText;
  return (
    <View
      accessibilityRole="alert"
      style={{
        borderLeftWidth: 4,
        borderLeftColor: c,
        borderRadius: radius.lg,
        padding: space.lg,
        gap: space.sm,
        backgroundColor: colors.card,
        ...elevation(colors, 'small'),
      }}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, padding: space.lg, gap: space.md },
  tabular: { fontVariant: ['tabular-nums'] },
  button: {
    minHeight: TAP,
    paddingHorizontal: space.lg,
    paddingVertical: space.xs,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
  },
  buttonSmall: { minHeight: 40, paddingHorizontal: space.md },
  iconBtn: { width: TAP, height: TAP, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  chip: {
    minHeight: 40,
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  badge: { minWidth: 24, height: 24, paddingHorizontal: 6, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  infoRow: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md, minHeight: 28 },
  empty: { alignItems: 'center', gap: space.xl, paddingHorizontal: space.xl, paddingVertical: space.xxxl },
  emptyIcon: { width: 80, height: 80, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  emptyText: { gap: space.sm, maxWidth: 360, alignItems: 'center' },
  emptyActions: { width: '100%', maxWidth: 360, gap: space.sm },
  input: { borderWidth: 1, borderRadius: radius.md, paddingHorizontal: space.md, fontSize: text.standard.fontSize },
  inputRight: { position: 'absolute', right: 0, top: 0, bottom: 0, width: TAP, alignItems: 'center', justifyContent: 'center' },
  error: { flexDirection: 'row', gap: space.xs, alignItems: 'flex-start' },
});
