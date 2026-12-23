import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { View } from 'react-native';
import { PressableScale } from '@/components/PressableScale';
import { Card, Chip, Divider, Heading, Txt, type IconName } from '@/components/ui';
import { toast } from '@/lib/toast';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

/** A collapsible settings group: the website's New UI "NewUiCollapse", as a card with a header row. */
export function Group({ title, icon, defaultOpen = false, children }: { title: string; icon: IconName; defaultOpen?: boolean; children: React.ReactNode }) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(defaultOpen);
  return (
    <Card>
      <PressableScale
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={title}
        onPress={() => setOpen((o) => !o)}
        scaleTo={0.99}
        style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 48 }}
      >
        <Ionicons name={icon} size={22} color={colors.primaryText} />
        <Heading level={4} style={{ flex: 1 }}>
          {title}
        </Heading>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={20} color={colors.textMuted} />
      </PressableScale>
      {open ? <View style={{ gap: space.lg, marginTop: space.md }}>{children}</View> : null}
    </Card>
  );
}

/** A list row: title and subtitle on the left, small icon actions on the right. */
export function ItemRow({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: { icon: IconName; label: string; onPress: () => void; danger?: boolean; disabled?: boolean }[] }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 48 }}>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt weight="semibold" numberOfLines={1}>
          {title}
        </Txt>
        {subtitle ? (
          <Txt size="small" tone="muted" numberOfLines={2}>
            {subtitle}
          </Txt>
        ) : null}
      </View>
      {actions?.map((a) => (
        <PressableScale key={a.label} accessibilityRole="button" accessibilityLabel={a.label} disabled={a.disabled} onPress={a.onPress} hitSlop={4} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', opacity: a.disabled ? 0.3 : 1 }}>
          <Ionicons name={a.icon} size={20} color={a.danger ? colors.danger : colors.textMuted} />
        </PressableScale>
      ))}
    </View>
  );
}

/** Single choice from a few options, as chips. */
export function Choice<T extends string>({ options, value, onChange }: { options: [T, string][]; value: T; onChange: (v: T) => void }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
      {options.map(([v, label]) => (
        <Chip key={v} label={label} selected={value === v} onPress={() => onChange(v)} />
      ))}
    </View>
  );
}

export { Divider };

/** Runs an async action, toasting `ok` on success and the error otherwise. Returns whether it worked. */
export async function run(action: () => Promise<unknown>, ok?: string): Promise<boolean> {
  try {
    await action();
    if (ok) toast.success(ok);
    return true;
  } catch (e) {
    toast.error(e instanceof Error ? e.message : String(e));
    return false;
  }
}
