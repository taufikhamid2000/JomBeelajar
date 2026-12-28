import { useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';
import { AdminPage, day } from '@/components/Admin';
import { Select } from '@/components/Bits';
import { useConfirm } from '@/components/ConfirmDialog';
import { Loaded } from '@/components/Loaded';
import { Columns } from '@/components/Page';
import { Achievements, ProfileCard } from '@/components/ProfileParts';
import { Choice } from '@/components/settings/parts';
import { Sheet } from '@/components/Sheet';
import { Button, Card, Field, Heading, Txt } from '@/components/ui';
import { useAction } from '@/lib/action';
import { api, useApi } from '@/lib/api';
import { invalidate, unwrap, useQuery } from '@/lib/query';
import { supabase } from '@/lib/supabase';
import type { Achievement, Profile } from '@/lib/types';
import { space } from '@/theme/tokens';
import type { AdminUser } from './index';

type Attempt = { id: string; quiz_title: string | null; subject: string | null; topic: string | null; score: number | null; correct_answers: number | null; total_questions: number | null; time_taken: number | null; completed: boolean; created_at: string };
type Catalog = { id: string; title: string; maxProgress: number | null };

export default function UserDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <AdminPage title="User" back="/admin/users"><Body key={id} id={id} /></AdminPage>;
}

function Body({ id }: { id: string }) {
  const path = `/api/admin/users/${id}/achievements`;
  const user = useApi<Profile>(`/api/profile/${id}`);
  const role = useApi<{ users: AdminUser[] }>('/api/admin/users').data?.users.find((u) => u.id === id)?.role;
  const achievements = useApi<Achievement[]>(path);
  const attempts = useQuery(`attempts:user:${id}`, async () =>
    unwrap(await supabase.from('quiz_attempts').select('id, quiz_title, subject, topic, score, correct_answers, total_questions, time_taken, completed, created_at').eq('user_id', id).order('created_at', { ascending: false }).limit(50)) as Attempt[],
  );
  const [awarding, setAwarding] = useState(false);
  return (
    <>
      <Loaded query={user}>
        {(u) => (
          <Columns
            main={
              <>
                <ProfileCard user={u} />
                <Card>
                  <Heading level={4}>Recent quizzes</Heading>
                  <Loaded query={attempts} count={1}>
                    {(list) => list.length ? list.map((a) => (
                      <View key={a.id}>
                        <Txt weight="semibold">{a.quiz_title || 'Quiz'}</Txt>
                        <Txt size="small" tone="muted">{[a.subject, a.topic, a.completed ? `${a.score ?? 0}%` : 'not finished', a.total_questions ? `${a.correct_answers ?? 0} of ${a.total_questions}` : null, a.time_taken ? `${a.time_taken} s` : null, day(a.created_at)].filter(Boolean).join(' · ')}</Txt>
                      </View>
                    )) : <Txt tone="muted">No quizzes taken yet.</Txt>}
                  </Loaded>
                </Card>
              </>
            }
            side={
              <>
                {role ? <Role key={role} id={id} name={u.display_name || 'this user'} role={role} /> : null}
                <Heading level={4}>Achievements</Heading>
                <Button label="Award achievement" icon="ribbon-outline" variant="outline" onPress={() => setAwarding(true)} />
                <Loaded query={achievements} count={1}>{(list) => <Achievements list={list} />}</Loaded>
              </>
            }
          />
        )}
      </Loaded>
      <Award visible={awarding} onClose={() => setAwarding(false)} path={path} />
    </>
  );
}

function Role({ id, name, role }: { id: string; name: string; role: AdminUser['role'] }) {
  const [next, setNext] = useState(role);
  const { busy, act } = useAction();
  const confirm = useConfirm();
  const save = async () => {
    if (!(await confirm({ title: `Make ${name} ${next === 'admin' ? 'an admin' : `a ${next}`}?`, message: 'It takes effect right away.', confirmLabel: 'Change role' }))) return;
    if (await act(() => api('/api/admin/users', 'POST', { userId: id, role: next }), 'Role changed')) invalidate('/api/admin/users');
  };
  return (
    <Card>
      <Heading level={4}>Role</Heading>
      <Choice<AdminUser['role']> options={[['user', 'User'], ['moderator', 'Moderator'], ['admin', 'Admin']]} value={next} onChange={setNext} />
      {next === role ? null : <Button label="Change role" loading={busy} onPress={() => void save()} />}
    </Card>
  );
}

function Award({ visible, onClose, path }: { visible: boolean; onClose: () => void; path: string }) {
  const catalog = useApi<Catalog[]>(visible ? '/api/achievements' : null);
  const [mode, setMode] = useState<'catalog' | 'custom'>('catalog');
  const [v, setV] = useState({ id: '', progress: '', title: '', description: '', icon: '🏆' });
  const { busy, act } = useAction();
  const set = (k: keyof typeof v) => (x: string) => setV((o) => ({ ...o, [k]: x }));
  const ready = mode === 'catalog' ? !!v.id : !!v.title.trim();
  const save = async () => {
    const body = mode === 'catalog'
      ? { achievementId: v.id, progress: v.progress ? Number(v.progress) : undefined, maxProgress: catalog.data?.find((c) => c.id === v.id)?.maxProgress ?? undefined }
      : { achievementType: 'manual', title: v.title.trim(), description: v.description.trim(), icon: v.icon.trim() || '🏆' };
    if (!(await act(() => api(path, 'POST', body), 'Achievement awarded'))) return;
    invalidate(path);
    onClose();
  };
  return (
    <Sheet visible={visible} onClose={onClose} title="Award achievement" footer={<Button label="Award" loading={busy} disabled={!ready} onPress={() => void save()} />}>
      <View style={{ gap: space.lg, padding: space.sm }}>
        <Choice options={[['catalog', 'From catalog'], ['custom', 'Custom']]} value={mode} onChange={setMode} />
        {mode === 'catalog' ? (
          <>
            <Select label="Achievement" placeholder="Choose one" value={v.id} options={(catalog.data ?? []).map((c): [string, string] => [c.id, c.title])} onChange={set('id')} />
            <Field label="Progress (optional)" inputMode="numeric" value={v.progress} onChangeText={set('progress')} />
          </>
        ) : (
          <>
            <Field label="Title" maxLength={120} value={v.title} onChangeText={set('title')} />
            <Field label="Description" maxLength={500} value={v.description} onChangeText={set('description')} />
            <Field label="Icon (emoji)" value={v.icon} onChangeText={set('icon')} />
          </>
        )}
      </View>
    </Sheet>
  );
}
