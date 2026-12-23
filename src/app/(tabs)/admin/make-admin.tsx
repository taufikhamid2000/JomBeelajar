import React, { useState } from 'react';
import { AdminPage } from '@/components/Admin';
import { useConfirm } from '@/components/ConfirmDialog';
import { Button, Card, Field, Txt } from '@/components/ui';
import { useAction } from '@/lib/action';
import { api } from '@/lib/api';
import { UUID_RE } from '@/lib/forms';
import { invalidate } from '@/lib/query';

export default function MakeAdmin() {
  const [id, setId] = useState('');
  const { busy, act } = useAction();
  const confirm = useConfirm();
  const valid = UUID_RE.test(id.trim());
  const save = async () => {
    if (!(await confirm({ title: 'Make this person an admin?', message: 'They’ll be able to change content, roles and settings.', confirmLabel: 'Make admin' }))) return;
    if (await act(() => api('/api/admin/make-admin', 'POST', { userId: id.trim(), role: 'admin' }), 'They’re an admin now')) {
      setId('');
      invalidate('/api/admin/users');
    }
  };
  return (
    <AdminPage title="Make admin">
      <Card>
        <Txt tone="muted">Paste the person’s user ID. You can also change roles from Users.</Txt>
        <Field label="User ID" value={id} onChangeText={setId} autoCapitalize="none" error={id && !valid ? 'That isn’t a user ID.' : null} />
        <Button label="Make admin" loading={busy} disabled={!valid} onPress={() => void save()} />
      </Card>
    </AdminPage>
  );
}
