import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { Linking } from 'react-native';
import { Stats } from '@/components/Bits';
import { Loaded } from '@/components/Loaded';
import { Page } from '@/components/Page';
import { ItemRow } from '@/components/settings/parts';
import { Card, Heading, Txt } from '@/components/ui';
import { useApi } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { unwrap, useQuery } from '@/lib/query';
import { supabase } from '@/lib/supabase';
import type { SchoolDetail } from '@/lib/types';

export default function SchoolScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <SchoolPage key={id} id={id} />;
}

function SchoolPage({ id }: { id: string }) {
  const { t: dict, locale } = useI18n();
  const { ranks: t, nav } = dict;
  const school = useApi<SchoolDetail & { teacherCount: number; studentCount: number }>(`/api/schools/${encodeURIComponent(id)}`);
  // Only students who chose to show their school.
  const top = useQuery(`school-top:${id}`, async () =>
    unwrap(await supabase.from('user_profiles').select('id, display_name, xp, level').eq('school_id', id).eq('is_school_visible', true).order('xp', { ascending: false }).limit(5)),
  );
  return (
    <Page title={school.data?.name ?? nav.leaderboard} back="/leaderboard/schools">
      <Loaded query={school}>
        {(s) => {
          const rows: [string, string | null][] = [[t.phone, s.phone], [t.address, s.address], [t.principal, s.principalName], [t.code, s.code]];
          const site = s.website && /^https?:\/\//.test(s.website) ? s.website : null;
          return (
            <>
              <Txt tone="muted">{`${s.type} · ${s.district}, ${s.state}`}</Txt>
              <Stats items={[
                { label: t.averageScore, value: `${(s.averageScore ?? 0).toFixed(1)}%` },
                { label: t.participation, value: `${(s.participationRate ?? 0).toFixed(1)}%` },
                { label: t.population, value: (s.studentCount ?? 0).toLocaleString(locale), note: t.teachers(s.teacherCount ?? 0) },
                { label: t.quizzesTaken, value: (s.stats?.totalQuizzesTaken ?? 0).toLocaleString(locale), note: s.stats?.totalQuestionsAnswered ? t.correctRate(((s.stats.correctAnswers / s.stats.totalQuestionsAnswered) * 100).toFixed(1)) : undefined },
              ]} />
              <Card>
                <Heading level={4}>{t.hall}</Heading>
                {top.data?.length ? top.data.map((u, i) => (
                  <ItemRow key={u.id} title={`${i + 1}. ${u.display_name || t.anonymous}`} subtitle={`${t.level(u.level)} · ${u.xp} XP`} actions={[{ icon: 'person-outline', label: dict.nav.profile, onPress: () => router.navigate(`/profile/${u.id}` as never) }]} />
                )) : <Txt tone="muted">{t.hallEmpty}</Txt>}
              </Card>
              {site || rows.some(([, v]) => v) ? (
                <Card>
                  <Heading level={4}>{t.info}</Heading>
                  {rows.map(([label, v]) => (v ? <ItemRow key={label} title={v} subtitle={label} /> : null))}
                  {site ? <Txt tone="primary" accessibilityRole="link" onPress={() => Linking.openURL(site)}>{site}</Txt> : null}
                </Card>
              ) : null}
            </>
          );
        }}
      </Loaded>
    </Page>
  );
}
