import React from 'react';
import { View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { Txt } from './ui';

const GOOD = ['verified', 'approved', 'completed', 'correct', 'high'];
const WAITING = ['unverified', 'suggestion', 'progress', 'medium'];

const BAD = ['rejected', 'issue', 'error', 'disabled', 'incorrect'];

/** Any status in the app. Never yellow: yellow is the brand colour, not a state. */
export function StatusPill({ status, label }: { status: string; label: string }) {
  const { colors } = useTheme();
  const good = GOOD.includes(status);
  const [bg, fg] = good ? [colors.fill, colors.success] : BAD.includes(status) ? [colors.dangerSoft, colors.danger] : WAITING.includes(status) ? [colors.accentSoft, colors.accentSoftFg] : [colors.fill, colors.textMuted];
  return (
    <View testID={`status-${status}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', borderRadius: radius.pill, paddingHorizontal: space.md, paddingVertical: space.xs, backgroundColor: bg }}>
      {good ? <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: fg }} /> : null}
      <Txt size="xsmall" weight="bold" style={{ color: fg }}>{label}</Txt>
    </View>
  );
}
