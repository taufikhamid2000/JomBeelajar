import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import React from 'react';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import { PressableScale } from './PressableScale';
import { Card, Divider, Txt, type IconName } from './ui';

export type SettingsRow = { icon: IconName; title: string; /** The current value, such as the language. */ detail?: string; href: string };

/** The Settings screen: one row per settings page. The same in every Jom app. Leave out a row with `false`. */
export function SettingsList({ rows }: { rows: (SettingsRow | false)[] }) {
  const { colors } = useTheme();
  const shown = rows.filter((r): r is SettingsRow => !!r);
  return (
    <Card style={{ gap: 0, paddingVertical: space.xs }}>
      {shown.map((r, i) => (
        <React.Fragment key={r.href}>
          {i > 0 ? <Divider /> : null}
          <PressableScale
            accessibilityRole="link"
            accessibilityLabel={[r.title, r.detail].filter(Boolean).join(', ')}
            onPress={() => router.push(r.href as never)}
            scaleTo={0.98}
            style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56 }}
          >
            <Ionicons name={r.icon} size={22} color={colors.text} />
            <Txt weight="semibold" style={{ flexShrink: 0 }}>
              {r.title}
            </Txt>
            <Txt size="small" tone="muted" numberOfLines={1} style={{ flex: 1, textAlign: 'right' }}>
              {r.detail ?? ''}
            </Txt>
            <Ionicons name="chevron-forward" size={18} color={colors.textFaint} />
          </PressableScale>
        </React.Fragment>
      ))}
    </Card>
  );
}
