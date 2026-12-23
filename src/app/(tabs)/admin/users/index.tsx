import { router } from 'expo-router';
import React from 'react';
import { AdminPage, day, Record, Records } from '@/components/Admin';
import { Loaded } from '@/components/Loaded';
import { useApi } from '@/lib/api';

export type AdminUser = { id: string; display_name: string | null; avatar_url: string | null; level: number; xp: number; created_at: string; is_disabled: boolean | null; role: 'admin' | 'moderator' | 'user' };

export default function Users() {
  return <AdminPage title="Users"><Body /></AdminPage>;
}

function Body() {
  const q = useApi<{ users: AdminUser[] }>('/api/admin/users');
  return (
    <Loaded query={q}>
      {({ users }) => (
        <Records items={users} text={(u) => `${u.display_name ?? ''} ${u.id}`} empty="No users yet."
          filters={[{ id: 'admin', label: 'Admins', test: (u) => u.role === 'admin' }, { id: 'moderator', label: 'Moderators', test: (u) => u.role === 'moderator' }, { id: 'user', label: 'Users', test: (u) => u.role === 'user' }, { id: 'disabled', label: 'Disabled', test: (u) => !!u.is_disabled }]}
          sorts={[{ id: 'new', label: 'Newest', by: (a, b) => b.created_at.localeCompare(a.created_at) }, { id: 'name', label: 'Name', by: (a, b) => (a.display_name ?? '').localeCompare(b.display_name ?? '') }, { id: 'xp', label: 'XP', by: (a, b) => b.xp - a.xp }]}
          render={(u) => <Record key={u.id} title={u.display_name || 'Unnamed user'} status={u.is_disabled ? 'disabled' : u.role} detail={`Level ${u.level} · ${u.xp} XP · joined ${day(u.created_at)}`} actions={[{ label: 'Open', icon: 'person-outline', onPress: () => router.navigate(`/admin/users/${u.id}` as never) }]} />} />
      )}
    </Loaded>
  );
}
