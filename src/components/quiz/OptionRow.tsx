import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { View } from 'react-native';
import { PressableScale } from '@/components/PressableScale';
import { Txt } from '@/components/ui';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

export type Mark = 'right' | 'wrong' | null;

/** One answer: its number, or a tick or cross once it has been checked. */
export function OptionRow({ n, text, selected, multi, mark = null, note, disabled, onPress }: { n: number; text: string; selected: boolean; multi?: boolean; mark?: Mark; note?: string; disabled?: boolean; onPress?: () => void }) {
  const { colors } = useTheme();
  const tint = mark === 'right' ? colors.success : mark === 'wrong' ? colors.danger : selected ? colors.primaryText : colors.border;
  return (
    <PressableScale testID="option" accessibilityRole={multi ? 'checkbox' : 'radio'} accessibilityState={{ checked: selected, disabled }} accessibilityLabel={note ? `${text} (${note})` : text} disabled={disabled} scaleTo={0.99} onPress={onPress}
      style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56, padding: space.md, borderRadius: radius.md, borderWidth: 2, borderColor: tint, backgroundColor: selected && !mark ? colors.primarySoft : colors.card }}>
      <View style={{ width: 28, height: 28, borderRadius: multi ? radius.sm : radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: mark ? tint : selected ? colors.primary : colors.fill }}>
        {mark ? <Ionicons name={mark === 'right' ? 'checkmark' : 'close'} size={18} color={colors.card} /> : <Txt size="small" weight="bold" style={selected ? { color: colors.primaryFg } : undefined}>{n}</Txt>}
      </View>
      <Txt style={{ flex: 1 }}>{text}</Txt>
      {note ? <Txt size="xsmall" tone="muted">{note}</Txt> : null}
    </PressableScale>
  );
}
