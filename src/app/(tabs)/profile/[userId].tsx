import { useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Loaded } from '@/components/Loaded';
import { Page } from '@/components/Page';
import { Achievements, ProfileCard } from '@/components/ProfileParts';
import { QuizList } from '@/components/QuizList';
import { Choice } from '@/components/settings/parts';
import { useApi } from '@/lib/api';
import { useT } from '@/lib/i18n';
import type { Achievement, Profile, Quiz } from '@/lib/types';

type Tab = 'stats' | 'achievements' | 'created';

export default function UserScreen() {
  const { userId } = useLocalSearchParams<{ userId: string }>();
  return <User key={userId} path={`/api/profile/${encodeURIComponent(userId)}`} />;
}

function User({ path }: { path: string }) {
  const { profile: t, nav } = useT();
  const [tab, setTab] = useState<Tab>('stats');
  const user = useApi<Profile>(path);
  const achievements = useApi<Achievement[]>(tab === 'achievements' ? `${path}/achievements` : null);
  const quizzes = useApi<Quiz[]>(tab === 'created' ? `${path}/quizzes` : null);
  return (
    <Page title={user.data?.display_name || nav.profile} back="/leaderboard">
      <Choice<Tab> options={[['stats', t.stats], ['achievements', t.achievements], ['created', t.created]]} value={tab} onChange={setTab} />
      {tab === 'stats' ? <Loaded query={user}>{(u) => <ProfileCard user={u} />}</Loaded> : null}
      {tab === 'achievements' ? <Loaded query={achievements}>{(list) => <Achievements list={list} />}</Loaded> : null}
      {tab === 'created' ? <Loaded query={quizzes}>{(list) => <QuizList quizzes={list} href={(q) => `/quiz/${q.subject_slug}/${q.topic_id}/play/${q.id}`} empty={{ title: t.noCreated, body: t.noCreatedBody }} />}</Loaded> : null}
    </Page>
  );
}
