import { router, useIsFocused } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bar } from '@/components/Bits';
import { useConfirm } from '@/components/ConfirmDialog';
import { Page } from '@/components/Page';
import { Screen } from '@/components/Screen';
import { Sheet } from '@/components/Sheet';
import { Banner, Button, Card, EmptyState, Heading, IconButton, InfoRow, Txt } from '@/components/ui';
import { useLeaveGuard } from '@/components/useLeaveGuard';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useT } from '@/lib/i18n';
import { clock, pick, playable, shuffle, toAnswers } from '@/lib/play';
import { newId } from '@/lib/once';
import { invalidate } from '@/lib/query';
import { DEFAULT_QUIZ_TIME_LIMIT_MINUTES } from '@/lib/quizConfig';
import { toast } from '@/lib/toast';
import type { AttemptResult, QuizData } from '@/lib/types';
import { useLayout } from '@/theme/layout';
import { useTheme } from '@/theme/ThemeProvider';
import { MAX_WIDTH, space } from '@/theme/tokens';
import { OptionRow } from './OptionRow';
import { Results } from './Results';

type Feedback = { isCorrect: boolean; correctOptionIds: string[]; explanation?: string | null };

export function Player({ data, back }: { data: QuizData; back: string }) {
  const t = useT();
  const { session } = useAuth();
  const { quiz, topicContext: about } = data;
  const [questions, setQuestions] = useState(() => shuffle(playable(data.questions)));
  const [started, setStarted] = useState<number | null>(null);
  const [finished, setFinished] = useState<{ result: AttemptResult; answers: Record<string, string[]>; seconds: number } | null>(null);
  const limit = quiz.timeLimit ?? DEFAULT_QUIZ_TIME_LIMIT_MINUTES * 60;
  const leave = () => router.navigate(back as never);
  const signIn = () => router.push(`/auth?redirect=${encodeURIComponent(`${back}/play/${quiz.id}`)}` as never);

  if (finished) {
    return (
      <Page title={quiz.name} back={back}>
        <Results {...finished} questions={questions} verified={quiz.verified} onBack={leave}
          onRetry={() => { setQuestions(shuffle(questions)); setFinished(null); setStarted(null); }} />
      </Page>
    );
  }
  if (started) return <Playing quizId={quiz.id} questions={questions} limit={limit} started={started} onLeave={leave} onSignIn={signIn} onDone={setFinished} />;
  return (
    <Page title={quiz.name} back={back}>
      {!questions.length ? <EmptyState icon="help-circle-outline" title={t.quiz.empty}><Button label={t.quiz.backToTopic} variant="outline" onPress={leave} /></EmptyState> : (
        <>
          <Card>
            <Heading level={3}>{t.quiz.ready}</Heading>
            <InfoRow icon="book-outline">{`${about.subjectName} · ${about.topicTitle}`}</InfoRow>
            <InfoRow icon="albums-outline">{`${about.form ? `${t.learn.form(about.form)} · ` : ''}${about.chapterTitle}`}</InfoRow>
            <InfoRow icon="help-circle-outline">{t.learn.questionCount(questions.length)}</InfoRow>
            <InfoRow icon="time-outline">{t.quiz.timeLimit(Math.round(limit / 60))}</InfoRow>
            <Button label={t.quiz.begin} icon="play" onPress={() => setStarted(Date.now())} />
          </Card>
          {quiz.verified ? null : <Banner tone="info"><Txt weight="bold">{t.quiz.unverifiedTitle}</Txt><Txt size="small">{t.quiz.unverifiedBody}</Txt></Banner>}
          {session ? null : <Banner tone="info"><Txt size="small">{t.quiz.guest}</Txt><Button label={t.auth.signIn} variant="outline" size="small" style={{ alignSelf: 'flex-start' }} onPress={signIn} /></Banner>}
        </>
      )}
    </Page>
  );
}

function Playing({ quizId, questions, limit, started, onLeave, onSignIn, onDone }: {
  quizId: string; questions: QuizData['questions']; limit: number; started: number; onLeave: () => void; onSignIn: () => void;
  onDone: (r: { result: AttemptResult; answers: Record<string, string[]>; seconds: number }) => void;
}) {
  const { quiz: t } = useT();
  const { colors } = useTheme();
  const { session } = useAuth();
  const { gutter } = useLayout();
  const insets = useSafeAreaInsets();
  const confirm = useConfirm();
  const focused = useIsFocused();
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [feedback, setFeedback] = useState<Record<string, Feedback | 'saved'>>({});
  const [busy, setBusy] = useState(false);
  const [gate, setGate] = useState(false);
  const [left, setLeft] = useState(limit);
  const [asking, setAsking] = useState(false);
  const working = useRef(false);
  // One id for this play: finishing again after a lost reply counts once.
  const [attemptId] = useState(newId);
  useLeaveGuard(Object.keys(answers).length > 0);

  const q = questions[index];
  const chosen = answers[q.id] ?? [];
  const checked = feedback[q.id];
  const result = checked && checked !== 'saved' ? checked : null;
  const last = index === questions.length - 1;
  const over = left <= 0;

  const submit = useCallback(async () => {
    if (!session) return setGate(true);
    if (working.current) return;
    working.current = true;
    setBusy(true);
    try {
      const outcome = await api<AttemptResult>(`/api/quiz/${quizId}/submit`, 'POST', { id: attemptId, answers: toAnswers(answers) });
      invalidate('/api/dashboard', '/api/user-stats', '/api/me/progress', '/api/me/progress/summary', '/api/profile');
      onDone({ result: outcome, answers, seconds: Math.round((Date.now() - started) / 1000) });
    } catch {
      toast.error(t.submitFailed);
    } finally {
      working.current = false;
      setBusy(false);
    }
  }, [session, quizId, attemptId, answers, started, onDone, t]);

  // Counts from the clock, so a sleeping tab can't gain time. When it runs out, the quiz is sent once.
  useEffect(() => {
    const tick = () => setLeft(Math.max(0, limit - Math.floor((Date.now() - started) / 1000)));
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [limit, started]);
  const latest = useRef(submit);
  latest.current = submit;
  useEffect(() => {
    if (over) void latest.current();
  }, [over]);

  const choose = (id: string) => !checked && !over && setAnswers((a) => ({ ...a, [q.id]: pick(q, a[q.id] ?? [], id) }));
  const primary = async () => {
    if (working.current) return;
    if (over || (checked && last)) return submit();
    if (checked) return setIndex(index + 1);
    if (!chosen.length) return;
    working.current = true;
    setBusy(true);
    // Checking is a courtesy: if it fails the answer still counts, there is just no verdict yet.
    const f = await api<Feedback>(`/api/quiz/${quizId}/check`, 'POST', { questionId: q.id, selectedAnswerIds: chosen }).catch(() => null);
    setFeedback((all) => ({ ...all, [q.id]: f && Array.isArray(f.correctOptionIds) ? f : 'saved' }));
    working.current = false;
    setBusy(false);
  };
  const exit = async () => {
    setAsking(true);
    const ok = await confirm({ title: t.leaveTitle, message: t.leaveBody, confirmLabel: t.leave });
    setAsking(false);
    if (ok) onLeave();
  };

  // Number keys pick an answer and Enter moves on.
  const keys = useRef({ choose, primary });
  keys.current = { choose, primary };
  const listening = focused && !gate && !asking;
  useEffect(() => {
    if (Platform.OS !== 'web' || !listening) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'Enter' && !(e.target as HTMLElement | null)?.closest?.('[role="button"]')) {
        e.preventDefault();
        void keys.current.primary();
      } else if (/^[1-9]$/.test(e.key)) {
        const option = q.answers[Number(e.key) - 1];
        if (option) keys.current.choose(option.id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [listening, q]);

  const correct = result && !result.isCorrect ? q.answers.filter((o) => result.correctOptionIds.includes(o.id)).map((o) => o.text).join(', ') : '';
  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingRight: gutter, minHeight: 56 }}>
        <IconButton icon="close" label={t.exit} onPress={() => void exit()} />
        <View style={{ flex: 1, gap: space.xs }}>
          <Txt size="small" weight="semibold">{t.question(index + 1, questions.length)}</Txt>
          <Bar value={((index + (checked ? 1 : 0)) / questions.length) * 100} label={t.question(index + 1, questions.length)} />
        </View>
        <Txt weight="bold" tabular tone={left < 60 ? 'danger' : 'text'} accessibilityLabel={`${t.timeLeft} ${clock(left)}`}>{clock(left)}</Txt>
      </View>
      <ScrollView key={q.id} contentContainerStyle={{ padding: gutter, gap: space.md, paddingBottom: space.xxl }}>
        <Heading level={3}>{q.text}</Heading>
        <Txt size="small" tone="muted">{`${q.type === 'checkbox' ? t.chooseMany : t.chooseOne}${Platform.OS === 'web' ? ` ${t.keys(Math.min(9, q.answers.length))}` : ''}`}</Txt>
        <View role={q.type === 'checkbox' ? 'group' : 'radiogroup'} aria-label={q.text} style={{ gap: space.sm }}>
          {q.answers.map((o, i) => {
            const on = chosen.includes(o.id);
            return <OptionRow key={o.id} n={i + 1} text={o.text} selected={on} multi={q.type === 'checkbox'} disabled={!!checked || over} onPress={() => choose(o.id)}
              mark={!result ? null : result.correctOptionIds.includes(o.id) ? 'right' : on ? 'wrong' : null} />;
          })}
        </View>
      </ScrollView>
      <View style={{ borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.card, padding: gutter, paddingBottom: Math.max(insets.bottom, gutter), gap: space.md, width: '100%', maxWidth: MAX_WIDTH }}>
        <View aria-live="polite" style={{ gap: space.xs }}>
          {over ? <Txt weight="bold" tone="danger">{t.timeUp}</Txt> : checked ? <Txt weight="bold" tone={!result ? 'text' : result.isCorrect ? 'success' : 'danger'}>{!result ? t.locked : result.isCorrect ? t.correct : t.wrong}</Txt> : null}
          {correct ? <Txt size="small">{t.answerIs(correct)}</Txt> : null}
          {result?.explanation ? <Txt size="small" tone="muted">{result.explanation}</Txt> : null}
        </View>
        <Button label={over || (checked && last) ? t.finish : checked ? t.next : t.check} loading={busy} disabled={!over && !checked && !chosen.length} onPress={() => void primary()} />
      </View>
      <Sheet visible={gate} onClose={() => setGate(false)} title={t.gateTitle} footer={
        <View style={{ gap: space.sm, padding: space.sm }}>
          <Button label={t.keepReviewing} variant="outline" onPress={() => setGate(false)} />
          <Button label={t.signIn} onPress={onSignIn} />
        </View>
      }>
        <Txt tone="muted" style={{ padding: space.sm }}>{t.gateBody}</Txt>
      </Sheet>
    </Screen>
  );
}
