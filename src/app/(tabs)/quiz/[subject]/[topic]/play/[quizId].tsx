import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { Page } from '@/components/Page';
import { Loaded } from '@/components/Loaded';
import { Player } from '@/components/quiz/Player';
import { useApi } from '@/lib/api';
import { useT } from '@/lib/i18n';
import type { QuizData } from '@/lib/types';

export default function PlayScreen() {
  const { subject, topic, quizId } = useLocalSearchParams<{ subject: string; topic: string; quizId: string }>();
  return <Play key={quizId} quizId={quizId} back={`/quiz/${subject}/${topic}`} />;
}

function Play({ quizId, back }: { quizId: string; back: string }) {
  const { learn } = useT();
  const q = useApi<QuizData>(`/api/quiz/${encodeURIComponent(quizId)}`);
  if (q.data) return <Player data={q.data} back={back} />;
  return <Page title={learn.quizzes} back={back}><Loaded query={q}>{() => null}</Loaded></Page>;
}
