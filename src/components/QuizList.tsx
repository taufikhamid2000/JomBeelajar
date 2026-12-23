import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';
import { Choice } from '@/components/settings/parts';
import { StatusPill } from '@/components/StatusPill';
import { Button, Card, EmptyState, Field, Txt } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { Quiz } from '@/lib/types';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

const PAGE = 10;
type Status = 'all' | 'verified' | 'unverified';

export const useDate = () => {
  const { locale } = useI18n();
  return (d: string) => new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(d));
};

/** Quizzes with search and status filters, once there are enough to need them. */
export function QuizList({ quizzes, href, empty }: { quizzes: Quiz[]; href: (q: Quiz) => string; empty: { title: string; body: string } }) {
  const { learn: t } = useI18n().t;
  const { colors } = useTheme();
  const date = useDate();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<Status>('all');
  const [shown, setShown] = useState(PAGE);
  if (!quizzes.length) return <EmptyState icon="help-circle-outline" title={empty.title} body={empty.body} />;
  const found = quizzes.filter((x) => (status === 'all' || x.verified === (status === 'verified')) && x.name.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <View style={{ gap: space.md }}>
      {quizzes.length > 5 ? <Field accessibilityLabel={t.searchQuizzes} placeholder={t.searchQuizzes} value={q} onChangeText={setQ} /> : null}
      {quizzes.length > 1 ? <Choice<Status> options={[['all', t.all], ['verified', t.verified], ['unverified', t.unverified]]} value={status} onChange={setStatus} /> : null}
      {found.slice(0, shown).map((x) => (
        <Card key={x.id} accessibilityLabel={`${x.name}, ${x.verified ? t.verified : t.unverified}`} onPress={() => router.navigate(href(x) as never)} style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View testID="quiz" style={{ flex: 1, gap: 2 }}>
            <Txt weight="bold">{x.name}</Txt>
            <Txt size="small" tone="muted">
              {[x.topic_title, x.questionCount === undefined ? null : t.questionCount(x.questionCount), x.created_at ? date(x.created_at) : null].filter(Boolean).join(' · ')}
            </Txt>
          </View>
          <StatusPill status={x.verified ? 'verified' : 'unverified'} label={x.verified ? t.verified : t.unverified} />
          <Ionicons name="chevron-forward" size={18} color={colors.textFaint} />
        </Card>
      ))}
      {!found.length ? <Txt tone="muted">{t.noMatch}</Txt> : null}
      {found.length > shown ? <Button label={t.showMore} variant="outline" onPress={() => setShown(shown + PAGE)} /> : null}
    </View>
  );
}
