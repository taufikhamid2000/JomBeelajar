import React from 'react';
import { Platform, Share, View } from 'react-native';
import { Bar, Stats } from '@/components/Bits';
import { StatusPill } from '@/components/StatusPill';
import { Button, Card, Heading, Txt } from '@/components/ui';
import { useT } from '@/lib/i18n';
import { clock, correctCount, verdict } from '@/lib/play';
import { toast } from '@/lib/toast';
import type { AttemptResult, Question } from '@/lib/types';
import { space } from '@/theme/tokens';
import { OptionRow } from './OptionRow';

export function Results({ result, questions, answers, seconds, verified, onRetry, onBack }: { result: AttemptResult; questions: Question[]; answers: Record<string, string[]>; seconds: number; verified: boolean; onRetry: () => void; onBack: () => void }) {
  const { quiz: t } = useT();
  const right = correctCount(result, questions.length);
  const share = async () => {
    const message = t.shareText(result.score);
    if (Platform.OS === 'web' && !navigator.share) {
      await navigator.clipboard.writeText(`${message} ${window.location.href}`);
      toast.success(t.copied);
    } else await Share.share({ message: Platform.OS === 'web' ? `${message} ${window.location.href}` : message });
  };
  return (
    <>
      <Card tone="hero" style={{ alignItems: 'center' }}>
        <Txt size="small" tone="muted">{t.done}</Txt>
        <Heading level={1} role="status">{`${result.score}%`}</Heading>
        <Txt weight="bold">{t[verdict(result.score)]}</Txt>
        <View style={{ alignSelf: 'stretch' }}><Bar value={result.score} label={`${t.score} ${result.score}%`} /></View>
        {verified ? null : <Txt size="small" tone="muted">{t.noPoints}</Txt>}
        {result.xpAwarded && verified ? <StatusPill status="completed" label={t.xpEarned} /> : null}
      </Card>
      <Stats items={[{ label: t.score, value: t.correctOf(right, questions.length) }, { label: t.time, value: clock(seconds) }]} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        <Button label={t.retry} icon="refresh" onPress={onRetry} />
        <Button label={t.backToTopic} variant="outline" onPress={onBack} />
        <Button label={t.share} icon="share-social-outline" variant="outline" onPress={() => void share().catch(() => {})} />
      </View>
      {result.questions?.length ? <Heading level={4}>{t.breakdown}</Heading> : null}
      {result.questions?.map((r) => {
        const q = questions.find((x) => x.id === r.questionId);
        if (!q) return null;
        const chosen = answers[q.id] ?? [];
        return (
          <Card key={q.id}>
            <StatusPill status={r.correct ? 'correct' : 'incorrect'} label={r.correct ? t.right : t.incorrect} />
            <Txt weight="semibold">{q.text}</Txt>
            {q.answers.map((o, i) => (
              <OptionRow key={o.id} n={i + 1} text={o.text} multi={q.type === 'checkbox'} selected={chosen.includes(o.id)} disabled note={chosen.includes(o.id) ? t.yours : undefined}
                mark={r.correctAnswerIds.includes(o.id) ? 'right' : chosen.includes(o.id) ? 'wrong' : null} />
            ))}
          </Card>
        );
      })}
    </>
  );
}
