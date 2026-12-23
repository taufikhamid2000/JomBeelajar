import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';
import { Bar, Select, Stats } from '@/components/Bits';
import { Loaded } from '@/components/Loaded';
import { Page } from '@/components/Page';
import { RankNav } from '@/components/RankNav';
import { Button, Card, Field, Txt } from '@/components/ui';
import { useApi } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import type { School } from '@/lib/types';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

type Data = { data: (School & { rank: number })[]; stats: { totalSchools: number; averageParticipation: number; totalStudents: number; growthRates: { schools: number; participation: number; students: number } } };
const PAGE = 20;
const uniq = (list: string[]) => [...new Set(list)].sort().map((v): [string, string] => [v, v]);

export default function SchoolsScreen() {
  const { t: dict, locale } = useI18n();
  const { ranks: t, nav, learn } = dict;
  const { colors } = useTheme();
  const q = useApi<Data>('/api/leaderboard/schools');
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [state, setState] = useState('');
  const [district, setDistrict] = useState('');
  const [shown, setShown] = useState(PAGE);
  const growth = (n: number) => (n ? t.growth(n) : undefined);
  return (
    <Page title={nav.leaderboard}>
      <RankNav active="schools" />
      <Loaded query={q} count={5}>
        {({ data, stats }) => {
          const inState = data.filter((s) => !state || s.state === state);
          const found = inState.filter((s) => (!type || s.type === type) && (!district || s.district === district) && s.name.toLowerCase().includes(search.trim().toLowerCase()));
          return (
            <>
              <Stats items={[
                { label: t.totalSchools, value: stats.totalSchools.toLocaleString(locale), note: growth(stats.growthRates.schools) },
                { label: t.participation, value: `${stats.averageParticipation.toFixed(1)}%`, note: growth(stats.growthRates.participation) },
                { label: t.totalStudents, value: stats.totalStudents.toLocaleString(locale), note: growth(stats.growthRates.students) },
              ]} />
              <Card>
                <Field accessibilityLabel={t.searchSchools} placeholder={t.searchSchools} value={search} onChangeText={setSearch} />
                <Select label={t.allTypes} value={type} options={[['', t.allTypes], ...uniq(data.map((s) => s.type))]} onChange={setType} />
                <Select label={t.allStates} value={state} options={[['', t.allStates], ...uniq(data.map((s) => s.state))]} onChange={(v) => { setState(v); setDistrict(''); }} />
                {state ? <Select label={t.allDistricts} value={district} options={[['', t.allDistricts], ...uniq(inState.map((s) => s.district))]} onChange={setDistrict} /> : null}
              </Card>
              {found.slice(0, shown).map((s) => (
                <Card key={s.id} accessibilityLabel={`${t.rankOf(s.rank)}, ${s.name}`} onPress={() => router.navigate(`/schools/${s.id}` as never)} style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Txt testID="school" weight="bold" tabular style={{ width: 36, textAlign: 'center' }}>{['🥇', '🥈', '🥉'][s.rank - 1] ?? s.rank}</Txt>
                  <View style={{ flex: 1, gap: space.xs }}>
                    <Txt weight="bold">{s.name}</Txt>
                    <Txt size="small" tone="muted">{`${s.type} · ${s.district}, ${s.state}`}</Txt>
                    <Bar value={s.participationRate} label={`${t.participation} ${s.participationRate}%`} />
                    <Txt size="xsmall" tone="muted">{`${t.averageScore} ${s.averageScore.toFixed(1)}% · ${t.participation} ${s.participationRate}%`}</Txt>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={colors.textFaint} />
                </Card>
              ))}
              {found.length ? null : <Txt tone="muted">{t.noSchools}</Txt>}
              {found.length > shown ? <Button label={learn.showMore} variant="outline" onPress={() => setShown(shown + PAGE)} /> : null}
            </>
          );
        }}
      </Loaded>
    </Page>
  );
}
