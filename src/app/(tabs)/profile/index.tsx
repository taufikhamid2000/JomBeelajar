import { Redirect, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Avatar, Select } from '@/components/Bits';
import { Labelled } from '@/components/fields';
import { Loaded } from '@/components/Loaded';
import { Page } from '@/components/Page';
import { Achievements, ProfileCard } from '@/components/ProfileParts';
import { Protected } from '@/components/Protected';
import { QuizList } from '@/components/QuizList';
import { Choice } from '@/components/settings/parts';
import { Button, Card, Field } from '@/components/ui';
import { useLeaveGuard } from '@/components/useLeaveGuard';
import { useAction, useRefreshOnFocus, write } from '@/lib/action';
import { api, useApi } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useT } from '@/lib/i18n';
import { invalidate } from '@/lib/query';
import { supabase } from '@/lib/supabase';
import type { Achievement, Profile, Quiz, School } from '@/lib/types';

type Tab = 'stats' | 'achievements' | 'created' | 'edit';

export default function ProfileScreen() {
  const { userId, tab } = useLocalSearchParams<{ userId?: string; tab?: string }>();
  // Old links used /profile?userId=…
  if (userId) return <Redirect href={`/profile/${userId}` as never} />;
  return <Protected><MyProfile key={tab} start={tab === 'edit' ? 'edit' : 'stats'} /></Protected>;
}

function MyProfile({ start }: { start: Tab }) {
  const { profile: t, nav, auth, learn } = useT();
  const { signOut } = useAuth();
  const [tab, setTab] = useState<Tab>(start);
  const me = useApi<Profile>('/api/profile');
  const achievements = useApi<Achievement[]>(tab === 'achievements' ? '/api/profile/me/achievements' : null);
  const quizzes = useApi<Quiz[]>(tab === 'created' ? '/api/profile/me/quizzes' : null);
  useRefreshOnFocus(me.refresh);
  return (
    <Page title={nav.profile}>
      <Choice<Tab> options={[['stats', t.stats], ['achievements', t.achievements], ['created', t.created], ['edit', t.edit]]} value={tab} onChange={setTab} />
      {tab === 'stats' ? <Loaded query={me}>{(user) => <ProfileCard user={user} />}</Loaded> : null}
      {tab === 'achievements' ? <Loaded query={achievements}>{(list) => <Achievements list={list} />}</Loaded> : null}
      {tab === 'created' ? (
        <Loaded query={quizzes}>
          {(list) => <QuizList quizzes={list} href={(q) => `/quiz/${q.subject_slug}/${q.topic_id}/${q.id}/questions`} empty={{ title: t.noCreated, body: t.noCreatedBody }} />}
        </Loaded>
      ) : null}
      {tab === 'edit' ? (
        <>
          <Loaded query={me}>{(user) => <Edit user={user} />}</Loaded>
          <Button label={auth.signOut} variant="danger" icon="log-out-outline" onPress={() => void signOut()} />
        </>
      ) : null}
      {tab === 'stats' ? <Button label={learn.badges} variant="outline" icon="ribbon-outline" onPress={() => setTab('achievements')} /> : null}
    </Page>
  );
}

function Edit({ user }: { user: Profile }) {
  const { profile: t, errors } = useT();
  const { busy, act } = useAction();
  const schools = useApi<School[]>('/api/schools');
  const [name, setName] = useState(user.display_name ?? '');
  const [photo, setPhoto] = useState(user.avatar_url ?? '');
  const [school, setSchool] = useState(user.school_id ?? '');
  const [show, setShow] = useState(!!user.is_school_visible);
  const nameError = name.trim().length < 2 ? errors.name : null;
  const photoError = photo.trim() && !/^https:\/\/\S+$/.test(photo.trim()) ? t.photoError : null;
  useLeaveGuard(name !== (user.display_name ?? '') || photo !== (user.avatar_url ?? ''));
  const save = () =>
    act(async () => {
      await api('/api/me', 'PATCH', { displayName: name.trim(), avatarUrl: photo.trim() });
      await write(supabase.from('user_profiles').update({ ...(school ? { school_id: school } : {}), is_school_visible: show, updated_at: new Date().toISOString() }).eq('id', user.id).select('id'), errors.generic);
      invalidate('/api/profile', '/api/dashboard');
    }, t.saved);
  return (
    <Card>
      <Avatar key={photo} name={name} url={photoError ? null : photo} size={64} />
      <Field label={t.displayName} maxLength={60} value={name} onChangeText={setName} autoComplete="nickname" error={nameError} />
      <Field label={t.photo} maxLength={500} hint={t.photoHint} value={photo} onChangeText={setPhoto} autoCapitalize="none" inputMode="url" error={photoError} />
      <Select label={t.school} value={school} onChange={setSchool} placeholder={t.chooseSchool} hint={t.typeToSearch}
        options={(schools.data ?? []).map((s): [string, string] => [s.id, `${s.name} (${s.district}, ${s.state})`]).sort((a, b) => a[1].localeCompare(b[1]))} />
      <Labelled label={t.showSchool}><Choice options={[['no', t.hidden], ['yes', t.shown]]} value={show ? 'yes' : 'no'} onChange={(v) => setShow(v === 'yes')} /></Labelled>
      <Button label={t.save} loading={busy} disabled={!!nameError || !!photoError} onPress={() => void save()} />
    </Card>
  );
}
