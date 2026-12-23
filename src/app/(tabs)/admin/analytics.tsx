import React, { useMemo, useState } from 'react';
import { AdminPage } from '@/components/Admin';
import { Bar, Stats } from '@/components/Bits';
import { Loaded } from '@/components/Loaded';
import { Choice } from '@/components/settings/parts';
import { Card, Heading, Txt } from '@/components/ui';
import { groupBy, summarise, useAttempts } from '@/lib/admin';

const DAYS = { day: 1, week: 7, month: 30, year: 365 };
type Frame = keyof typeof DAYS;

export default function Analytics() {
  return <AdminPage title="Analytics"><Body /></AdminPage>;
}

function Body() {
  const [frame, setFrame] = useState<Frame>('week');
  const since = useMemo(() => new Date(Date.now() - DAYS[frame] * 86_400_000).toISOString(), [frame]);
  const q = useAttempts(frame, since);
  return (
    <>
      <Choice<Frame> options={[['day', 'Day'], ['week', 'Week'], ['month', 'Month'], ['year', 'Year']]} value={frame} onChange={setFrame} />
      <Loaded query={q}>
        {(list) => {
          const s = summarise(list);
          const count = (by: (a: (typeof list)[number]) => string) => [...groupBy(list, by)].map(([name, xs]) => ({ name, n: xs.length }));
          const subjects = count((a) => a.subject || 'Unknown').sort((a, b) => b.n - a.n).slice(0, 8);
          const days = count((a) => a.created_at.slice(0, frame === 'year' ? 7 : 10)).sort((a, b) => a.name.localeCompare(b.name));
          return (
            <>
              <Stats items={[{ label: 'Active students', value: new Set(list.map((a) => a.user_id)).size }, { label: 'Attempts', value: s.attempts }, { label: 'Average score', value: `${s.score.toFixed(1)}%` }, { label: 'Finished', value: `${s.completion.toFixed(0)}%` }]} />
              {list.length ? [['Most active subjects', subjects] as const, [frame === 'year' ? 'Attempts by month' : 'Attempts by day', days] as const].map(([title, rows]) => (
                <Card key={title}>
                  <Heading level={4}>{title}</Heading>
                  {rows.map((r) => (
                    <React.Fragment key={r.name}>
                      <Txt size="small">{`${r.name}: ${r.n}`}</Txt>
                      <Bar value={(r.n / Math.max(...rows.map((x) => x.n))) * 100} label={`${r.name}: ${r.n}`} />
                    </React.Fragment>
                  ))}
                </Card>
              )) : <Txt tone="muted">No quiz attempts in this period.</Txt>}
            </>
          );
        }}
      </Loaded>
    </>
  );
}
