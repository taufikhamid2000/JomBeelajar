import React, { createElement, useState } from 'react';
import { Platform, View } from 'react-native';
import { Field, Txt } from '@/components/ui';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space, TAP, text } from '@/theme/tokens';

export function Labelled({ label, error, hint, children }: { label: string; error?: string | null; hint?: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: space.sm }}>
      <Txt size="small" weight="semibold">{label}</Txt>
      {children}
      {error ? <Txt size="small" tone="danger" accessibilityRole="alert">{error}</Txt> : hint ? <Txt size="small" tone="muted">{hint}</Txt> : null}
    </View>
  );
}

/** A date (YYYY-MM-DD) or time (HH:mm), with the browser's own picker on web. */
export function PickerField({ type, label, value, onChange, error, min }: { type: 'date' | 'time'; label: string; value: string; onChange: (v: string) => void; error?: string | null; min?: string }) {
  const { colors, scheme } = useTheme();
  const [focus, setFocus] = useState(false);
  if (Platform.OS !== 'web') return <Field label={label} value={value} onChangeText={onChange} error={error} placeholder={type === 'date' ? '2026-12-31' : '07:30'} />;
  return (
    <Labelled label={label} error={error}>
      {createElement('input', {
        type,
        min,
        'aria-label': label,
        'aria-invalid': !!error,
        value,
        onChange: (e: { target: { value: string } }) => onChange(e.target.value),
        onFocus: () => setFocus(true),
        onBlur: () => setFocus(false),
        style: {
          boxSizing: 'border-box',
          width: '100%',
          minWidth: 0,
          minHeight: TAP,
          padding: `0 ${space.md}px`,
          borderRadius: radius.md,
          border: `1px solid ${error ? colors.danger : focus ? colors.primaryText : colors.border}`,
          boxShadow: focus ? `0 0 0 3px ${colors.ring}` : 'none',
          outline: 'none',
          backgroundColor: colors.card,
          color: colors.text,
          colorScheme: scheme,
          fontFamily: 'inherit',
          fontSize: text.standard.fontSize,
        },
      })}
    </Labelled>
  );
}

