import React, { useState } from 'react';
import { AdminPage, Record } from '@/components/Admin';
import { Loaded } from '@/components/Loaded';
import { Choice } from '@/components/settings/parts';
import { Button, Txt } from '@/components/ui';
import { unwrap, useQuery } from '@/lib/query';
import { supabase } from '@/lib/supabase';

type Log = { id: string; level: string; message: string; details: unknown; source: string; user_id: string | null; created_at: string };
const LIMIT = 200;

export default function Logs() {
  return <AdminPage title="Logs"><Body /></AdminPage>;
}

function Body() {
  const [level, setLevel] = useState('all');
  const [days, setDays] = useState('7');
  const [source, setSource] = useState('all');
  const [open, setOpen] = useState<string | null>(null);
  const q = useQuery(`logs:${level}:${days}:${source}`, async () => {
    let query = supabase.from('system_logs').select('*').gte('created_at', new Date(Date.now() - Number(days) * 86_400_000).toISOString());
    if (level !== 'all') query = query.eq('level', level);
    if (source !== 'all') query = query.eq('source', source);
    return unwrap(await query.order('created_at', { ascending: false }).limit(LIMIT)) as Log[];
  });
  return (
    <>
      <Choice options={[['all', 'All levels'], ['error', 'Errors'], ['warn', 'Warnings'], ['info', 'Info'], ['debug', 'Debug']]} value={level} onChange={setLevel} />
      <Choice options={[['1', '24 hours'], ['7', '7 days'], ['30', '30 days'], ['90', '90 days']]} value={days} onChange={setDays} />
      <Choice options={[['all', 'All sources'], ['server', 'Server'], ['client', 'Client'], ['database', 'Database'], ['auth', 'Sign-in']]} value={source} onChange={setSource} />
      <Button label="Refresh" icon="refresh-outline" size="small" variant="outline" loading={q.loading} style={{ alignSelf: 'flex-start' }} onPress={q.refresh} />
      <Loaded query={q}>
        {(list) => (
          <>
            <Txt size="small" tone="muted">{list.length === LIMIT ? `Newest ${LIMIT} entries` : `${list.length} entries`}</Txt>
            {list.map((l) => (
              <Record key={l.id} title={l.message} status={l.level} detail={`${new Date(l.created_at).toLocaleString('en-MY')} · ${l.source}${l.user_id ? ` · user ${l.user_id.slice(0, 8)}` : ''}`}
                actions={l.details ? [{ label: open === l.id ? 'Hide details' : 'Details', onPress: () => setOpen(open === l.id ? null : l.id) }] : undefined}>
                {open === l.id ? <Txt size="small" selectable style={{ fontFamily: 'monospace' }}>{typeof l.details === 'string' ? l.details : JSON.stringify(l.details, null, 2)}</Txt> : null}
              </Record>
            ))}
          </>
        )}
      </Loaded>
    </>
  );
}
