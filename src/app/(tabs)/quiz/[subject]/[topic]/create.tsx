import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Labelled } from '@/components/fields';
import { Page } from '@/components/Page';
import { Protected } from '@/components/Protected';
import { Choice } from '@/components/settings/parts';
import { Button, Card, Field, Heading, InfoRow, Txt } from '@/components/ui';
import { useLeaveGuard } from '@/components/useLeaveGuard';
import { useAction } from '@/lib/action';
import { create, useApi } from '@/lib/api';
import { useT } from '@/lib/i18n';
import type { Chapter, Subject, Topic } from '@/lib/types';

export default function CreateQuizScreen() {
  const { subject, topic } = useLocalSearchParams<{ subject: string; topic: string }>();
  return <Protected><CreateQuiz key={topic} base={`/quiz/${subject}/${topic}`} topic={topic} /></Protected>;
}

function CreateQuiz({ base, topic }: { base: string; topic: string }) {
  const { author: t, learn } = useT();
  const info = useApi<{ topic: Topic; chapter: Chapter | null; subject: Subject | null }>(`/api/topics/${encodeURIComponent(topic)}`).data;
  const { busy, act } = useAction();
  const [name, setName] = useState('');
  const [difficulty, setDifficulty] = useState('beginner');
  const [minutes, setMinutes] = useState('10');
  const [visible, setVisible] = useState<'private' | 'public'>('private');
  const [tried, setTried] = useState(false);
  const limit = Number(minutes);
  const nameError = name.trim().length < 5 ? t.nameError : null;
  const limitError = !(Number.isInteger(limit) && limit >= 1 && limit <= 180) ? t.limitError : null;
  useLeaveGuard(!!name.trim());
  const save = () => {
    setTried(true);
    if (nameError || limitError) return;
    void act(async () => {
      const { quizId } = await create<{ quizId: string }>('/api/quiz', { topicId: topic, name: name.trim(), timeLimit: limit * 60, difficulty, isPublic: visible === 'public' });
      router.replace(`${base}/${quizId}/questions` as never);
      setName('');
      setTried(false);
    });
  };
  return (
    <Page title={t.newTitle} back={base}>
      {info ? <Txt tone="muted">{[info.subject?.name, info.chapter ? `${learn.form(info.chapter.form)} · ${info.chapter.name}` : null, info.topic.name].filter(Boolean).join(' · ')}</Txt> : null}
      <Card>
        <Field label={t.name} maxLength={200} value={name} onChangeText={setName} error={tried ? nameError : null} />
        <Labelled label={t.difficulty}><Choice options={[['beginner', t.beginner], ['intermediate', t.intermediate], ['advanced', t.advanced]]} value={difficulty} onChange={setDifficulty} /></Labelled>
        <Field label={t.limit} value={minutes} onChangeText={setMinutes} inputMode="numeric" error={tried ? limitError : null} />
        <Labelled label={t.isPublic}><Choice options={[['private', t.private], ['public', t.public]]} value={visible} onChange={setVisible} /></Labelled>
        <Button label={t.createNext} endIcon="arrow-forward" loading={busy} onPress={save} />
      </Card>
      <Card>
        <Heading level={4}>{t.tipsTitle}</Heading>
        {t.tips.map((tip) => <InfoRow key={tip} icon="checkmark-circle-outline">{tip}</InfoRow>)}
      </Card>
    </Page>
  );
}
