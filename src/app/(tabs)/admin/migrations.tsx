import React from 'react';
import { AdminPage, Record } from '@/components/Admin';
import { useConfirm } from '@/components/ConfirmDialog';
import { Loaded } from '@/components/Loaded';
import { EmptyState, Txt } from '@/components/ui';
import { useAction } from '@/lib/action';
import { api, useApi } from '@/lib/api';

export default function Migrations() {
  return <AdminPage title="Migrations"><Body /></AdminPage>;
}

function Body() {
  // The API answers 404 unless ADMIN_MIGRATIONS_ENABLED is set, and always in production.
  const q = useApi<{ migrations: string[] }>('/api/admin/migrations');
  const { act } = useAction();
  const confirm = useConfirm();
  const apply = async (name: string) => {
    if (await confirm({ title: `Apply ${name}?`, message: 'Back up the database first. This can’t be undone.', confirmLabel: 'Apply' })) await act(() => api('/api/admin/migrations', 'POST', { migrationFile: name }), 'Migration applied');
  };
  if (q.data === null) return <EmptyState icon="lock-closed-outline" title="Turned off" body="Migrations can’t be run from the live site. Use scripts/apply-migrations.mjs." />;
  return (
    <Loaded query={q}>
      {({ migrations }) => (migrations.length ? migrations.map((m) => <Record key={m} title={m} actions={[{ label: 'Apply', icon: 'play-outline', onPress: () => void apply(m) }]} />) : <Txt tone="muted">No migration files found.</Txt>)}
    </Loaded>
  );
}
