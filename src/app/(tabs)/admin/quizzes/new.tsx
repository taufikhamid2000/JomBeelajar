import { router } from 'expo-router';
import React, { useState } from 'react';
import { AdminPage } from '@/components/Admin';
import { Select } from '@/components/Bits';
import { Labelled } from '@/components/fields';
import { Loaded } from '@/components/Loaded';
import { Choice } from '@/components/settings/parts';
import { Button, Card, Field } from '@/components/ui';
import { useLeaveGuard } from '@/components/useLeaveGuard';
import { useAction } from '@/lib/action';
import { create, useApi } from '@/lib/api';
import { invalidate } from '@/lib/query';
import type { Chapter, Subject } from '@/lib/types';

export default function NewQuiz() {
  return <AdminPage title="New quiz" back="/admin/quizzes" need="moderate"><Form /></AdminPage>;
}

function Form() {
  const subjects = useApi<Subject[]>('/api/subjects');
  const [slug, setSlug] = useState('');
  const chapters = useApi<{ chapters: Chapter[] }>(slug ? `/api/subjects/${slug}/chapters-with-topics` : null);
  const [topic, setTopic] = useState('');
  const [name, setName] = useState('');
  const [difficulty, setDifficulty] = useState('intermediate');
  const [minutes, setMinutes] = useState('15');
  const { busy, act } = useAction();
  const topics = (chapters.data?.chapters ?? []).flatMap((c) => (c.topics ?? []).map((t): [string, string] => [t.id, `${t.name} (Form ${c.form}, ${c.name})`]));
  const limit = Number(minutes);
  const ready = name.trim().length >= 5 && !!topic && Number.isInteger(limit) && limit >= 1 && limit <= 180;
  useLeaveGuard(!!name.trim());
  const save = () =>
    act(async () => {
      const { quizId } = await create<{ quizId: string }>('/api/quiz', { topicId: topic, name: name.trim(), difficulty, timeLimit: limit * 60, isPublic: true });
      invalidate('admin-quizzes');
      router.replace(`/quiz/${slug}/${topic}/${quizId}/questions` as never);
      setName('');
    });
  return (
    <Loaded query={subjects}>
      {(list) => (
        <Card>
          <Field label="Name" maxLength={200} hint="At least 5 characters" value={name} onChangeText={setName} />
          <Select label="Subject" placeholder="Choose a subject" value={slug} options={list.map((s): [string, string] => [s.slug, s.name])} onChange={(v) => { setSlug(v); setTopic(''); }} />
          {slug ? <Select label="Topic" placeholder={chapters.loading ? 'Loading' : 'Choose a topic'} value={topic} options={topics} onChange={setTopic} /> : null}
          <Labelled label="Difficulty"><Choice options={[['beginner', 'Beginner'], ['intermediate', 'Intermediate'], ['advanced', 'Advanced']]} value={difficulty} onChange={setDifficulty} /></Labelled>
          <Field label="Time limit (minutes)" hint="1 to 180" inputMode="numeric" value={minutes} onChangeText={setMinutes} />
          <Button label="Create and add questions" endIcon="arrow-forward" loading={busy} disabled={!ready} onPress={() => void save()} />
        </Card>
      )}
    </Loaded>
  );
}
