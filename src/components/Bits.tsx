import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Image, View } from 'react-native';
import { Labelled } from '@/components/fields';
import { PressableScale } from '@/components/PressableScale';
import { Sheet, SheetOption } from '@/components/Sheet';
import { Card, Field, LogoTile, Txt } from '@/components/ui';
import { useT } from '@/lib/i18n';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space, TAP } from '@/theme/tokens';

/** A thin progress bar, 0 to 100. */
export function Bar({ value, label, color }: { value: number; label: string; color?: string }) {
  const { colors } = useTheme();
  const pct = Math.max(0, Math.min(100, Math.round(value) || 0));
  return (
    <View role="progressbar" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} style={{ height: 8, borderRadius: radius.pill, backgroundColor: colors.skeleton, overflow: 'hidden' }}>
      <View style={{ width: `${pct}%`, height: 8, borderRadius: radius.pill, backgroundColor: color ?? colors.primary }} />
    </View>
  );
}

/** A photo when there is a link to one, initials otherwise. */
export function Avatar({ name, url, size = 40 }: { name: string; url?: string | null; size?: number }) {
  const [failed, setFailed] = useState(false);
  if (!url || failed || !/^(https?:|data:image\/)/.test(url)) return <LogoTile name={name} size={size} />;
  return <Image source={{ uri: url }} accessible={false} onError={() => setFailed(true)} style={{ width: size, height: size, borderRadius: radius.md }} />;
}

/** Icons in the database are emoji or image links. */
export function Icon({ value, fallback = '📘', size = 28 }: { value?: string | null; fallback?: string; size?: number }) {
  if (value && /^https?:/.test(value)) return <Image source={{ uri: value }} accessible={false} style={{ width: size, height: size, borderRadius: radius.sm }} />;
  return <Txt aria-hidden style={{ fontSize: size * 0.8, lineHeight: size * 1.1 }}>{value && value.length <= 8 ? value : fallback}</Txt>;
}

/** Small figures in a row of cards. */
export function Stats({ items }: { items: { label: string; value: string | number; note?: string }[] }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
      {items.map((s) => (
        <Card key={s.label} style={{ flexGrow: 1, flexBasis: 140, gap: 2 }}>
          <Txt size="small" tone="muted">{s.label}</Txt>
          <Txt size="large" weight="bold" tabular>{s.value}</Txt>
          {s.note ? <Txt size="xsmall" tone="muted">{s.note}</Txt> : null}
        </Card>
      ))}
    </View>
  );
}

const SEARCH_FROM = 9;
const MAX_SHOWN = 60;

/** One choice from a long list, in a sheet that can be searched. */
export function Select({ label, value, options, onChange, placeholder, hint, error }: { label: string; value: string; options: [string, string][]; onChange: (v: string) => void; placeholder?: string; hint?: string; error?: string | null }) {
  const { colors } = useTheme();
  const t = useT();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const chosen = options.find(([v]) => v === value)?.[1];
  const found = options.filter(([, l]) => l.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <Labelled label={label} hint={hint} error={error}>
      <PressableScale accessibilityRole="button" accessibilityLabel={`${label}: ${chosen ?? placeholder ?? ''}`} scaleTo={0.99} onPress={() => { setQ(''); setOpen(true); }}
        style={{ minHeight: TAP, flexDirection: 'row', alignItems: 'center', gap: space.sm, borderWidth: 1, borderColor: error ? colors.danger : colors.border, borderRadius: radius.md, paddingHorizontal: space.md, backgroundColor: colors.card }}>
        <Txt numberOfLines={1} tone={chosen ? 'text' : 'faint'} style={{ flex: 1 }}>{chosen ?? placeholder ?? label}</Txt>
        <Ionicons name="chevron-down" size={18} color={colors.textMuted} />
      </PressableScale>
      <Sheet visible={open} onClose={() => setOpen(false)} title={label} guard={false}>
        {options.length >= SEARCH_FROM ? (
          <View style={{ padding: space.sm }}><Field accessibilityLabel={t.common.search} placeholder={t.common.search} value={q} onChangeText={setQ} /></View>
        ) : null}
        {found.slice(0, MAX_SHOWN).map(([v, l]) => (
          <SheetOption key={v} label={l} selected={v === value} onPress={() => { onChange(v); setOpen(false); }} />
        ))}
        {found.length > MAX_SHOWN || !found.length ? <Txt size="small" tone="muted" style={{ padding: space.md }}>{found.length ? t.common.keepTyping : t.common.noResults}</Txt> : null}
      </Sheet>
    </Labelled>
  );
}
