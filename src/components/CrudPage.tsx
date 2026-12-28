import React, { useState } from 'react';
import { View } from 'react-native';
import { Record, Records, useDelete } from '@/components/Admin';
import { Select } from '@/components/Bits';
import { Loaded } from '@/components/Loaded';
import { Sheet } from '@/components/Sheet';
import { Button, Field } from '@/components/ui';
import { Refused, useAction } from '@/lib/action';
import { api, useApi } from '@/lib/api';
import { invalidate } from '@/lib/query';
import { space } from '@/theme/tokens';

export type FieldSpec = { key: string; label: string; required?: boolean; number?: boolean; multiline?: boolean; hint?: string; options?: readonly string[] };
type Item = { id: string } & { [key: string]: unknown };
type Values = { [key: string]: string };

/** The request body: trimmed, numbers as numbers, blanks left out. Or the first problem. */
export function toBody(fields: FieldSpec[], v: Values): { error: string } | { body: { [key: string]: string | number | undefined } } {
  const body: { [key: string]: string | number | undefined } = {};
  for (const f of fields) {
    const x = (v[f.key] ?? '').trim();
    if (!x && f.required) return { error: `${f.label} is required.` };
    if (x && f.number && !(Number(x) >= 0)) return { error: `${f.label} must be a number.` };
    body[f.key] = x ? (f.number ? Number(x) : x) : undefined;
  }
  return { body };
}

/** A list from one /api collection, with sheets to add and edit. `detail` loads the full record before editing. */
export function Crud({ path, one, fields, title, line, filterKey, detail, defaults = {} }: { path: string; one: string; fields: FieldSpec[]; title: (x: Item) => string; line: (x: Item) => string; filterKey: string; detail?: boolean; defaults?: Values }) {
  const list = useApi<Item[]>(path);
  const remove = useDelete();
  const { busy, act } = useAction();
  const [editing, setEditing] = useState<{ id: string | null; values: Values } | null>(null);
  const [open, setOpen] = useState(false);
  const edit = async (x: Item | null) => {
    let full: Item | null = x;
    if (x && detail && !(await act(async () => { full = await api<Item>(`${path}/${x.id}`); }))) return;
    setEditing({ id: x?.id ?? null, values: full ? Object.fromEntries(fields.map((f) => [f.key, full![f.key] == null ? '' : String(full![f.key])])) : defaults });
    setOpen(true);
  };
  const save = async () => {
    const ok = await act(async () => {
      const made = toBody(fields, editing!.values);
      if ('error' in made) throw new Refused(null, made.error);
      await (editing!.id ? api(`${path}/${editing!.id}`, 'PATCH', made.body) : api(path, 'POST', made.body));
    }, 'Saved');
    if (!ok) return;
    invalidate(path);
    setOpen(false);
  };
  return (
    <>
      <Button label={`New ${one}`} icon="add" style={{ alignSelf: 'flex-start' }} onPress={() => void edit(null)} />
      <Loaded query={list}>
        {(items) => (
          <Records items={items} text={(x) => `${title(x)} ${line(x)}`} empty={`No ${one} yet.`}
            filters={[...new Set(items.map((x) => String(x[filterKey])))].sort().map((v) => ({ id: v, label: v, test: (x: Item) => String(x[filterKey]) === v }))}
            sorts={[{ id: 'name', label: 'Name', by: (a, b) => title(a).localeCompare(title(b)) }, { id: 'type', label: 'Type', by: (a, b) => String(a[filterKey]).localeCompare(String(b[filterKey])) }]}
            render={(x) => (
              <Record key={x.id} title={title(x)} detail={line(x)}
                actions={[{ label: 'Edit', icon: 'create-outline', onPress: () => void edit(x) }, { label: 'Delete', icon: 'trash-outline', danger: true, onPress: () => void remove(title(x), () => api(`${path}/${x.id}`, 'DELETE'), () => invalidate(path)) }]} />
            )} />
        )}
      </Loaded>
      <Sheet visible={open} onClose={() => setOpen(false)} title={editing?.id ? `Edit ${one}` : `New ${one}`} footer={<Button label="Save" loading={busy} onPress={() => void save()} />}>
        <View style={{ gap: space.lg, padding: space.sm }}>
          {fields.map((f) => {
            const value = editing?.values[f.key] ?? '';
            const set = (x: string) => setEditing((e) => e && { ...e, values: { ...e.values, [f.key]: x } });
            return f.options
              ? <Select key={f.key} label={f.label} value={value} options={f.options.map((o): [string, string] => [o, o])} onChange={set} />
              : <Field key={f.key} label={f.required ? f.label : `${f.label} (optional)`} hint={f.hint} value={value} onChangeText={set} multiline={f.multiline} maxLength={f.multiline ? 1000 : 200} inputMode={f.number ? 'numeric' : undefined} />;
          })}
        </View>
      </Sheet>
    </>
  );
}
