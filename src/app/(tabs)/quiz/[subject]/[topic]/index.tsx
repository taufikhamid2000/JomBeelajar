import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import { Loaded } from '@/components/Loaded';
import { Page } from '@/components/Page';
import { QuizList } from '@/components/QuizList';
import { StatusPill } from '@/components/StatusPill';
import { Button, Card, Heading, Txt } from '@/components/ui';
import { useRefreshOnFocus } from '@/lib/action';
import { useApi } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useT } from '@/lib/i18n';
import type { Chapter, Quiz, Subject, Topic } from '@/lib/types';
import { space } from '@/theme/tokens';
import { chatGpt } from '../chapters';

type TopicData = { topic: Topic; chapter: Chapter | null; subject: Subject | null; quizzes: Quiz[] };

export default function TopicScreen() {
  const { subject, topic } = useLocalSearchParams<{ subject: string; topic: string }>();
  return <TopicPage key={topic} subject={subject} topic={topic} />;
}

function TopicPage({ subject, topic }: { subject: string; topic: string }) {
  const { learn: t, nav } = useT();
  const { session } = useAuth();
  const q = useApi<TopicData>(`/api/topics/${encodeURIComponent(topic)}`);
  const progress = useApi<{ topicId: string | null; status: string | null; score: number | null }[]>(session ? '/api/me/progress' : null);
  useRefreshOnFocus(q.refresh, progress.refresh);
  const mine = progress.data?.find((p) => p.topicId === topic && p.status);
  const done = mine?.status === 'completed';
  const base = `/quiz/${subject}/${topic}`;
  return (
    <Page title={q.data?.subject?.name ?? nav.learn} back={`/quiz/${subject}/chapters`}>
      <Loaded query={q}>
        {({ topic: info, chapter, subject: s, quizzes }) => (
          <>
            <Card>
              {chapter ? <Txt size="small" tone="muted">{`${t.form(chapter.form)} · ${chapter.name}`}</Txt> : null}
              <Heading level={3}>{info.name}</Heading>
              {info.description ? <Txt tone="muted">{info.description}</Txt> : null}
              <Txt size="small" tone="muted">{[info.difficulty_level ? t.difficulty(info.difficulty_level) : null, info.time_estimate_minutes ? t.minutes(info.time_estimate_minutes) : null].filter(Boolean).join(' · ')}</Txt>
              {mine ? <StatusPill status={done ? 'completed' : 'progress'} label={done ? t.topicDone(mine.score) : t.topicProgress(mine.score)} /> : null}
              <Button label={t.generateDescription} icon="open-outline" variant="outline" size="small" style={{ alignSelf: 'flex-start' }}
                onPress={() => chatGpt(`Generate a description for the subject '${s?.name}', tingkatan '${chapter?.form}', chapter '${chapter?.name}', and topic '${info.name}' based on the KSSM syllabus.`)} />
            </Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
              <Heading level={4} style={{ flex: 1 }}>{t.quizzes}</Heading>
              <Button label={t.createQuiz} icon="add" size="small" variant="outline" onPress={() => router.navigate(`${base}/create` as never)} />
            </View>
            <QuizList quizzes={quizzes} href={(x) => `${base}/play/${x.id}`} empty={{ title: t.noQuizzes, body: t.noQuizzesBody }} />
          </>
        )}
      </Loaded>
    </Page>
  );
}
