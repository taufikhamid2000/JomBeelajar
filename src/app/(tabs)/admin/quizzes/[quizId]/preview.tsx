import { useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';
import { AdminPage } from '@/components/Admin';
import { Loaded } from '@/components/Loaded';
import { OptionRow } from '@/components/quiz/OptionRow';
import { Button, Card, Heading, Txt } from '@/components/ui';
import { pick } from '@/lib/play';
import { quizLine, useAuditQuestions, useAuditQuiz, type AuditQuestion } from '@/lib/quizDetail';
import { space } from '@/theme/tokens';

export default function Preview() {
  const { quizId } = useLocalSearchParams<{ quizId: string }>();
  return <AdminPage title="Quiz preview" back={`/admin/quizzes/${quizId}/questions`} need="moderate"><Body key={quizId} id={quizId} /></AdminPage>;
}

function Body({ id }: { id: string }) {
  const quiz = useAuditQuiz(id).data;
  return (
    <>
      {quiz ? <><Heading level={3}>{quiz.name}</Heading><Txt tone="muted">{quizLine(quiz)}</Txt></> : null}
      <Txt size="small" tone="muted">Correct answers are marked for you. Students don’t see them until they check an answer.</Txt>
      <Loaded query={useAuditQuestions(id)}>{({ questions: list }) => (list.length ? <Steps list={list} /> : <Txt tone="muted">This quiz has no questions.</Txt>)}</Loaded>
    </>
  );
}

function Steps({ list }: { list: AuditQuestion[] }) {
  const [at, setAt] = useState(0);
  const [chosen, setChosen] = useState<string[]>([]);
  const q = list[at];
  const move = (by: number) => { setAt(at + by); setChosen([]); };
  return (
    <Card>
      <Txt size="small" tone="muted">{`Question ${at + 1} of ${list.length}`}</Txt>
      <Heading level={4}>{q.text}</Heading>
      {q.options.map((a, i) => <OptionRow key={a.id} n={i + 1} text={a.text} multi={q.type === 'checkbox'} selected={chosen.includes(a.id)} note={a.isCorrect ? 'correct' : undefined} onPress={() => setChosen(pick({ ...q, answers: q.options }, chosen, a.id))} />)}
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <Button label="Previous" variant="outline" disabled={at === 0} onPress={() => move(-1)} />
        <Button label="Next" disabled={at === list.length - 1} onPress={() => move(1)} />
      </View>
    </Card>
  );
}
