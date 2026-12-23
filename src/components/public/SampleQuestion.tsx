import React, { useState } from 'react';
import { OptionRow } from '@/components/quiz/OptionRow';
import { Card, Txt } from '@/components/ui';
import { useT } from '@/lib/i18n';

/** A question to try on the landing page: same rows and feedback as a real quiz. */
export function SampleQuestion() {
  const { about, quiz } = useT();
  const { label, q, options, answer } = about.sample;
  const [picked, setPicked] = useState<number | null>(null);
  const done = picked !== null;
  return (
    <Card level="large" style={{ width: '100%', maxWidth: 380 }}>
      <Txt size="small" weight="bold" tone="primary">{label}</Txt>
      <Txt size="large" weight="bold">{q}</Txt>
      {options.map((o, i) => (
        <OptionRow key={o} n={i + 1} text={o} selected={picked === i} disabled={done} onPress={() => setPicked(i)} mark={!done ? null : i === answer ? 'right' : i === picked ? 'wrong' : null} />
      ))}
      <Txt aria-live="polite" weight="bold" tone={picked === answer ? 'success' : 'danger'}>{!done ? ' ' : picked === answer ? quiz.correct : quiz.wrong}</Txt>
    </Card>
  );
}
