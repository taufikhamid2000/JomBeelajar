import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';
import { Labelled } from '@/components/fields';
import { Loaded } from '@/components/Loaded';
import { Page } from '@/components/Page';
import { PressableScale } from '@/components/PressableScale';
import { Protected } from '@/components/Protected';
import { Choice } from '@/components/settings/parts';
import { Button, Card, Field, Heading, IconButton, Txt } from '@/components/ui';
import { useLeaveGuard } from '@/components/useLeaveGuard';
import { Refused, useAction } from '@/lib/action';
import { api, useApi } from '@/lib/api';
import { useT } from '@/lib/i18n';
import { once, partId } from '@/lib/once';
import { draftProblem, emptyDraft, markCorrect, setType, type Draft } from '@/lib/play';
import { invalidate } from '@/lib/query';
import { useTheme } from '@/theme/ThemeProvider';
import { space, TAP } from '@/theme/tokens';

type AuthorQuiz = { name: string; questions: { id: string; text: string; type: Draft['type']; options: { text: string; isCorrect: boolean }[] }[] };

export default function QuestionsScreen() {
  const { subject, topic, quizId } = useLocalSearchParams<{ subject: string; topic: string; quizId: string }>();
  return <Protected><Editor key={quizId} quizId={quizId} topic={topic} back={`/quiz/${subject}/${topic}`} /></Protected>;
}

function Editor({ quizId, topic, back }: { quizId: string; topic: string; back: string }) {
  const { author: t } = useT();
  const q = useApi<AuthorQuiz>(`/api/quiz/${encodeURIComponent(quizId)}/author`);
  return (
    <Page title={q.data?.name ?? t.questions} back={back}>
      <Loaded query={q}>{(quiz) => <Questions quiz={quiz} quizId={quizId} topic={topic} back={back} />}</Loaded>
    </Page>
  );
}

function Questions({ quiz, quizId, topic, back }: { quiz: AuthorQuiz; quizId: string; topic: string; back: string }) {
  const { author: t } = useT();
  const { colors } = useTheme();
  const { busy, act } = useAction();
  const [old, setOld] = useState(() => quiz.questions.map((x) => x.id));
  const [drafts, setDrafts] = useState<Draft[]>(() =>
    quiz.questions.length ? quiz.questions.map((x) => ({ key: x.id, text: x.text, type: x.type, answers: x.options.map(({ text, isCorrect }) => ({ text, isCorrect })) })) : [emptyDraft()],
  );
  const [saved, setSaved] = useState(drafts);
  useLeaveGuard(drafts !== saved);
  const change = (at: number, fn: (d: Draft) => Draft) => setDrafts((all) => all.map((d, i) => (i === at ? fn(d) : d)));

  const save = async () => {
    const done = await act(async () => {
      const problem = draftProblem(drafts);
      if (problem) throw new Refused(null, t[problem.key](problem.n));
      // New questions go in first, so a failure halfway can't lose the ones already saved.
      // Saving the same questions again reuses their ids, so one whose reply was lost isn't added twice.
      await once('questions', [quizId, drafts], async (id) => {
        const sent: string[] = [];
        try {
          for (const [i, d] of drafts.entries()) {
            sent.push(partId(id, i));
            await api(`/api/quiz/${quizId}/questions`, 'POST', { id: partId(id, i), text: d.text.trim(), type: d.type, orderIndex: i, answers: d.answers.map((a, orderIndex) => ({ ...a, orderIndex })) });
          }
        } catch (e) {
          await Promise.allSettled(sent.map((x) => api(`/api/questions/${x}`, 'DELETE')));
          throw e;
        }
        return { error: null };
      });
      for (const id of old) {
        await api(`/api/questions/${id}`, 'DELETE');
        setOld((ids) => ids.filter((x) => x !== id));
      }
    }, t.saved);
    invalidate(`/api/quiz/${quizId}/author`, `/api/quiz/${quizId}`, `/api/topics/${topic}`);
    if (!done) return;
    setSaved(drafts);
    router.navigate(back as never);
  };

  return (
    <>
      <Txt tone="muted">{t.editorIntro}</Txt>
      {drafts.map((d, at) => (
        <Card key={d.key}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Heading level={4} style={{ flex: 1 }}>{t.questionN(at + 1)}</Heading>
            {drafts.length > 1 ? <Button label={t.remove} icon="trash-outline" variant="ghost" size="small" onPress={() => setDrafts(drafts.filter((_, i) => i !== at))} /> : null}
          </View>
          <Field label={t.text} maxLength={2000} multiline value={d.text} onChangeText={(text) => change(at, (x) => ({ ...x, text }))} style={{ minHeight: 72 }} />
          <Choice options={[['radio', t.single], ['checkbox', t.multiple]]} value={d.type} onChange={(type) => change(at, (x) => setType(x, type))} />
          <Labelled label={t.answers}>
            {d.answers.map((a, i) => (
              <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
                <PressableScale accessibilityRole={d.type === 'radio' ? 'radio' : 'checkbox'} accessibilityState={{ checked: a.isCorrect }} accessibilityLabel={t.markCorrect(i + 1)} onPress={() => change(at, (x) => markCorrect(x, i))}
                  style={{ width: TAP, height: TAP, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name={a.isCorrect ? 'checkmark-circle' : 'ellipse-outline'} size={26} color={a.isCorrect ? colors.success : colors.textFaint} />
                </PressableScale>
                <View style={{ flex: 1 }}>
                  <Field accessibilityLabel={t.answerN(i + 1)} maxLength={500} placeholder={t.answerN(i + 1)} value={a.text} onChangeText={(text) => change(at, (x) => ({ ...x, answers: x.answers.map((y, j) => (j === i ? { ...y, text } : y)) }))} />
                </View>
                {d.answers.length > 2 ? <IconButton icon="close" label={t.removeAnswer(i + 1)} onPress={() => change(at, (x) => ({ ...x, answers: x.answers.filter((_, j) => j !== i) }))} /> : null}
              </View>
            ))}
          </Labelled>
          <Button label={t.addAnswer} icon="add" variant="ghost" size="small" style={{ alignSelf: 'flex-start' }} onPress={() => change(at, (x) => ({ ...x, answers: [...x.answers, { text: '', isCorrect: false }] }))} />
        </Card>
      ))}
      <Button label={t.addQuestion} icon="add" variant="outline" onPress={() => setDrafts([...drafts, emptyDraft()])} />
      <Button label={t.save} loading={busy} onPress={() => void save()} />
    </>
  );
}
