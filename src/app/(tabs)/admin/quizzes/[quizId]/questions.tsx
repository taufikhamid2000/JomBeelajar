import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';
import { AdminPage } from '@/components/Admin';
import { AuditComments } from '@/components/AuditComments';
import { Loaded } from '@/components/Loaded';
import { OptionRow } from '@/components/quiz/OptionRow';
import { Button, Card, Divider, Heading, Txt } from '@/components/ui';
import { quizLine, useAuditQuestions, useAuditQuiz, type AuditQuestion } from '@/lib/quizDetail';
import { space } from '@/theme/tokens';

export default function QuestionsAudit() {
  const { quizId } = useLocalSearchParams<{ quizId: string }>();
  return <AdminPage title="Question audit" back={`/admin/quizzes/${quizId}/audit`} need="moderate"><Body key={quizId} id={quizId} /></AdminPage>;
}

function Body({ id }: { id: string }) {
  const quiz = useAuditQuiz(id).data;
  const questions = useAuditQuestions(id);
  return (
    <>
      {quiz ? <><Heading level={3}>{quiz.name}</Heading><Txt tone="muted">{quizLine(quiz)}</Txt></> : null}
      <Txt size="small" tone="muted">Read-only. Leave comments for the author on a question or on a single answer.</Txt>
      <Button label="Preview quiz" icon="eye-outline" variant="outline" style={{ alignSelf: 'flex-start' }} onPress={() => router.navigate(`/admin/quizzes/${id}/preview` as never)} />
      <Loaded query={questions}>{({ questions: list }) => (list.length ? list.map((q, i) => <QuestionCard key={q.id} q={q} n={i + 1} />) : <Txt tone="muted">This quiz has no questions.</Txt>)}</Loaded>
    </>
  );
}

function QuestionCard({ q, n }: { q: AuditQuestion; n: number }) {
  const [open, setOpen] = useState(false);
  return (
    <Card>
      <Txt size="small" tone="muted">{`Question ${n} · ${q.type === 'radio' ? 'single choice' : 'multiple choice'}`}</Txt>
      <Txt weight="bold">{q.text}</Txt>
      {q.options.map((a, i) => <OptionRow key={a.id} n={i + 1} text={a.text} multi={q.type === 'checkbox'} selected={false} disabled mark={a.isCorrect ? 'right' : null} />)}
      <Button label={open ? 'Hide comments' : 'Comments'} icon="chatbubbles-outline" size="small" variant="ghost" style={{ alignSelf: 'flex-start' }} onPress={() => setOpen(!open)} />
      {open ? (
        <View style={{ gap: space.lg }}>
          <AuditComments target="questions" id={q.id} />
          {q.options.map((a, i) => (
            <View key={a.id} style={{ gap: space.md }}>
              <Divider />
              <Txt size="small" weight="bold">{`Answer ${i + 1}: ${a.text}`}</Txt>
              <AuditComments target="answers" id={a.id} />
            </View>
          ))}
        </View>
      ) : null}
    </Card>
  );
}
