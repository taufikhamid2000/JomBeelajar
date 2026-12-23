import { router } from 'expo-router';
import React from 'react';
import { AdminPage, Record, Records } from '@/components/Admin';
import { Bar, Stats } from '@/components/Bits';
import { Loaded } from '@/components/Loaded';
import { Card, Heading, Txt } from '@/components/ui';
import { groupBy, summarise, useAdminQuizzes, useAttempts } from '@/lib/admin';

export default function QuizStats() {
  return <AdminPage title="Quiz statistics" back="/admin/quizzes"><Body /></AdminPage>;
}

const line = (s: ReturnType<typeof summarise>) => (s.attempts ? `${s.attempts} attempts · average ${s.score.toFixed(1)}% · ${s.completion.toFixed(0)}% finished` : 'No attempts yet');

function Body() {
  const quizzes = useAdminQuizzes();
  const attempts = useAttempts('all');
  return (
    <Loaded query={quizzes}>
      {(list) => (
        <Loaded query={attempts}>
          {(all) => {
            const total = summarise(all);
            const byQuiz = groupBy(all, (a) => a.quiz_id);
            const rows = list.map((q) => ({ ...q, stats: summarise(byQuiz.get(q.id) ?? []) }));
            const subjects = [...groupBy(list, (q) => q.subject || 'Unknown')].map(([name, qs]) => ({ name, quizzes: qs.length, stats: summarise(qs.flatMap((q) => byQuiz.get(q.id) ?? [])) })).sort((a, b) => b.stats.attempts - a.stats.attempts);
            return (
              <>
                <Stats items={[{ label: 'Quizzes', value: list.length }, { label: 'Questions', value: list.reduce((n, q) => n + q.questions, 0) }, { label: 'Attempts', value: total.attempts }, { label: 'Average score', value: `${total.score.toFixed(1)}%` }, { label: 'Finished', value: `${total.completion.toFixed(0)}%` }]} />
                <Card>
                  <Heading level={4}>By subject</Heading>
                  {subjects.map((s) => (
                    <React.Fragment key={s.name}>
                      <Txt weight="semibold">{`${s.name} (${s.quizzes})`}</Txt>
                      <Bar value={s.stats.score} label={`${s.name} average score`} />
                      <Txt size="small" tone="muted">{line(s.stats)}</Txt>
                    </React.Fragment>
                  ))}
                </Card>
                <Heading level={4}>By quiz</Heading>
                <Records items={rows} text={(q) => `${q.name} ${q.subject} ${q.topic}`} empty="No quizzes yet."
                  sorts={[{ id: 'attempts', label: 'Attempts', by: (a, b) => b.stats.attempts - a.stats.attempts }, { id: 'score', label: 'Score', by: (a, b) => b.stats.score - a.stats.score }, { id: 'name', label: 'Name', by: (a, b) => a.name.localeCompare(b.name) }]}
                  render={(q) => <Record key={q.id} title={q.name} detail={`${q.subject} · ${q.topic} · ${line(q.stats)}`} actions={[{ label: 'Audit', onPress: () => router.navigate(`/admin/quizzes/${q.id}/audit` as never) }]} />} />
              </>
            );
          }}
        </Loaded>
      )}
    </Loaded>
  );
}
