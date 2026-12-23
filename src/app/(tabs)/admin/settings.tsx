import React, { useState } from 'react';
import { AdminPage } from '@/components/Admin';
import { Loaded } from '@/components/Loaded';
import { Button, Card, Field, Heading, Txt } from '@/components/ui';
import { Refused, useAction, write } from '@/lib/action';
import { invalidate, unwrap, useQuery } from '@/lib/query';
import { supabase } from '@/lib/supabase';

type Config = { [key: string]: string | number };
type Section = { id: string; title: string; fields: [string, string, 'text' | 'number'][] };
const SECTIONS: Section[] = [
  { id: 'general', title: 'General', fields: [['site_name', 'Site name', 'text'], ['site_description', 'Site description', 'text']] },
  { id: 'gamification', title: 'Gamification', fields: [['base_xp', 'XP for finishing a quiz', 'number'], ['correct_answer_xp', 'XP for each correct answer', 'number'], ['level_threshold', 'XP for each level', 'number']] },
];

export default function SiteSettings() {
  const q = useQuery('site-config', async () => unwrap(await supabase.from('site_config').select('id, config')) as { id: string; config: Config }[]);
  return (
    <AdminPage title="Site settings">
      <Txt size="small" tone="muted">These are saved to the database. The quiz server and this app don’t read them yet, so changing them doesn’t change how XP is given.</Txt>
      <Loaded query={q}>{(rows) => SECTIONS.map((s) => <Form key={s.id} section={s} config={rows.find((r) => r.id === s.id)?.config ?? {}} />)}</Loaded>
    </AdminPage>
  );
}

function Form({ section, config }: { section: Section; config: Config }) {
  const [v, setV] = useState(() => Object.fromEntries(section.fields.map(([k]) => [k, String(config[k] ?? '')])));
  const { busy, act } = useAction();
  const save = async () => {
    const ok = await act(async () => {
      const next: Config = { ...config };
      for (const [k, label, type] of section.fields) {
        if (type === 'number' && !(v[k].trim() && Number(v[k]) >= 0)) throw new Refused(null, `${label} must be 0 or more.`);
        next[k] = type === 'number' ? Number(v[k]) : v[k].trim();
      }
      await write(supabase.from('site_config').update({ config: next, updated_at: new Date().toISOString() }).eq('id', section.id).select('id'), 'You can’t change these settings.');
    }, 'Settings saved');
    if (ok) invalidate('site-config');
  };
  return (
    <Card>
      <Heading level={4}>{section.title}</Heading>
      {section.fields.map(([k, label, type]) => <Field key={k} label={label} value={v[k]} inputMode={type === 'number' ? 'numeric' : undefined} onChangeText={(x) => setV((o) => ({ ...o, [k]: x }))} />)}
      <Button label="Save" loading={busy} onPress={() => void save()} />
    </Card>
  );
}
