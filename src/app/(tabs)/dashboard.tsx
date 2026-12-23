import { router } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Bar, Icon } from '@/components/Bits';
import { Brand } from '@/components/Brand';
import { HeroSurface } from '@/components/HeroSurface';
import { Loaded } from '@/components/Loaded';
import { Columns } from '@/components/Page';
import { useDate } from '@/components/QuizList';
import { Screen } from '@/components/Screen';
import { StatusPill } from '@/components/StatusPill';
import { Button, Card, Chip, EmptyState, Field, Heading, IconButton, Txt } from '@/components/ui';
import { useAction, useRefreshOnFocus } from '@/lib/action';
import { api, useApi } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useT } from '@/lib/i18n';
import type { Subject } from '@/lib/types';
import { useLayout } from '@/theme/layout';
import { DASHBOARD_WIDTH, ink, SIDEBAR, space, SPLIT } from '@/theme/tokens';

type Dashboard = { user: { email: string; display_name?: string; streak: number; xp: number; level: number }; subjects: Subject[]; categories: string[] };
type UserStats = {
  weeklyProgress: { quizzesCompleted: number; quizzesTotal: number; averageScore: number };
  achievements: { title: string; description: string; earned?: boolean }[];
  recentActivity?: { type: string; title: string; description: string; date: string; score?: number }[];
};
type Summary = { subjects: { slug: string; percent: number }[]; last: { subjectSlug: string } | null };

const XP_PER_LEVEL = 100;
const PAGE = 9;

export default function DashboardScreen() {
  const { learn: t, nav } = useT();
  const { gutter, width } = useLayout();
  const { session } = useAuth();
  const dash = useApi<Dashboard>('/api/dashboard');
  const stats = useApi<UserStats>(session ? '/api/user-stats' : null);
  const progress = useApi<Summary>(session ? '/api/me/progress/summary' : null);
  useRefreshOnFocus(dash.refresh, stats.refresh, progress.refresh);
  const { busy, act } = useAction();
  const desktop = width >= SIDEBAR;
  const user = session ? dash.data?.user : undefined;
  const percent = (slug: string) => Math.max(0, Math.min(100, Math.round(progress.data?.subjects?.find((s) => s.slug === slug)?.percent ?? 0)));
  const last = dash.data?.subjects.find((s) => s.slug === progress.data?.last?.subjectSlug);
  const name = user && (user.display_name || user.email.split('@')[0]);
  const random = (kind: 'quizzes' | 'topics') =>
    act(async () => {
      const r = await api<{ subject_slug: string; topic_id: string; quiz_id?: string }>(`/api/${kind}/random`);
      router.navigate(`/quiz/${r.subject_slug}/${r.topic_id}${r.quiz_id ? `/play/${r.quiz_id}` : ''}` as never);
    });

  return (
    <Screen style={width >= SPLIT ? { maxWidth: DASHBOARD_WIDTH } : undefined}>
      <View style={[styles.top, { paddingHorizontal: gutter, paddingTop: desktop ? space.lg : space.xs }]}>
        <View style={{ flex: 1 }}>{desktop ? <Heading level={2}>{name ? t.welcome(name) : nav.learn}</Heading> : <Brand compact />}</View>
        <IconButton icon="settings-outline" label={nav.settings} onPress={() => router.navigate('/settings')} />
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: gutter, paddingTop: desktop ? space.lg : 0, paddingBottom: space.xxxl }}>
        <Columns
          main={
            <>
              <HeroSurface>
                <View style={{ padding: width >= 420 ? space.xl : space.lg, gap: space.md, alignItems: 'flex-start' }}>
                  <Heading level={2} style={{ color: ink.onSurface }}>{last ? last.name : !desktop && name ? t.welcome(name) : t.guestTitle}</Heading>
                  <Txt style={{ color: ink.muted }}>{last ? t.progressOf(t.continueLabel, percent(last.slug)) : user ? (user.streak > 0 ? t.streakOn(user.streak) : t.streakOff) : t.guestBody}</Txt>
                  <View style={styles.wrap}>
                    {last ? <Button label={t.continue} endIcon="arrow-forward" onPress={() => openSubject(last)} variant="dark" /> : null}
                    <Button label={t.randomQuiz} icon="shuffle-outline" variant={last ? 'plain' : 'dark'} loading={busy} onPress={() => random('quizzes')} />
                    <Button label={t.randomTopic} icon="compass-outline" variant="plain" disabled={busy} onPress={() => random('topics')} />
                  </View>
                </View>
              </HeroSurface>
              <Heading level={4}>{t.courses}</Heading>
              <Loaded query={dash} count={4}>{(d) => <Courses data={d} percent={percent} signedIn={!!session} />}</Loaded>
            </>
          }
          side={user ? <Side user={user} stats={stats.data} /> : null}
        />
      </ScrollView>
    </Screen>
  );
}

const openSubject = (s: Subject) => router.navigate(`/quiz/${s.slug}/chapters` as never);

function Courses({ data, percent, signedIn }: { data: Dashboard; percent: (slug: string) => number; signedIn: boolean }) {
  const { learn: t } = useT();
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('all');
  const [shown, setShown] = useState(PAGE);
  const needle = q.trim().toLowerCase();
  const found = data.subjects.filter((s) => (category === 'all' || s.category === category) && `${s.name} ${s.description ?? ''}`.toLowerCase().includes(needle));
  return (
    <>
      <Field accessibilityLabel={t.searchCourses} placeholder={t.searchCourses} value={q} onChangeText={(v) => { setQ(v); setShown(PAGE); }} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
        {data.categories.map((c) => <Chip key={c} label={c === 'all' ? t.allCategories : c} selected={c === category} onPress={() => { setCategory(c); setShown(PAGE); }} />)}
      </ScrollView>
      {found.length ? (
        <View style={styles.grid}>
          {found.slice(0, shown).map((s) => {
            const pct = percent(s.slug);
            return (
              <Card key={s.id} accessibilityLabel={signedIn ? t.progressOf(s.name, pct) : s.name} onPress={() => openSubject(s)} style={styles.course}>
                <View testID="course" style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                  <Icon value={s.icon} />
                  <Txt weight="bold" style={{ flex: 1 }}>{s.name}</Txt>
                </View>
                {s.description ? <Txt size="small" tone="muted" numberOfLines={2}>{s.description}</Txt> : null}
                {signedIn ? <Bar value={pct} label={t.progressOf(s.name, pct)} /> : null}
              </Card>
            );
          })}
        </View>
      ) : <EmptyState icon="search-outline" title={t.noCourses} body={t.noCoursesBody} />}
      {found.length > shown ? <Button label={t.showMore} variant="outline" onPress={() => setShown(shown + PAGE)} /> : null}
    </>
  );
}

function Side({ user, stats }: { user: Dashboard['user']; stats?: UserStats | null }) {
  const { learn: t } = useT();
  const date = useDate();
  const into = Math.max(0, user.xp) % XP_PER_LEVEL;
  const week = stats?.weeklyProgress;
  return (
    <>
      <Card>
        <View style={styles.between}>
          <Txt weight="bold">{`${t.level} ${user.level}`}</Txt>
          <Txt size="small" tone="muted" tabular>{`${user.xp} XP`}</Txt>
        </View>
        <Bar value={(into / XP_PER_LEVEL) * 100} label={t.toNext(XP_PER_LEVEL - into)} />
        <View style={styles.between}>
          <Txt size="small" tone="muted">{t.toNext(XP_PER_LEVEL - into)}</Txt>
          <Txt size="small" weight="semibold">{`🔥 ${t.days(user.streak)}`}</Txt>
        </View>
        {user.display_name ? null : <Button label={t.setName} variant="outline" size="small" onPress={() => router.navigate('/profile?tab=edit' as never)} />}
      </Card>
      {week ? (
        <Card>
          <Heading level={4}>{t.weekly}</Heading>
          <Txt size="small">{t.weeklyQuizzes(week.quizzesCompleted, week.quizzesTotal)}</Txt>
          <Bar value={(week.quizzesCompleted / (week.quizzesTotal || 1)) * 100} label={t.weeklyQuizzes(week.quizzesCompleted, week.quizzesTotal)} />
          <View style={styles.between}>
            <Txt size="small" tone="muted">{t.averageScore}</Txt>
            <Txt size="small" weight="semibold" tabular>{`${week.averageScore}%`}</Txt>
          </View>
          <Button label={t.seeRank} variant="ghost" size="small" endIcon="arrow-forward" onPress={() => router.navigate('/leaderboard')} />
        </Card>
      ) : null}
      {stats?.achievements.length ? (
        <Card>
          <Heading level={4}>{t.badges}</Heading>
          {stats.achievements.map((a) => (
            <View key={a.title} style={styles.between}>
              <View style={{ flex: 1 }}>
                <Txt size="small" weight="semibold">{a.title}</Txt>
                <Txt size="xsmall" tone="muted">{a.description}</Txt>
              </View>
              <StatusPill status={a.earned ? 'completed' : 'none'} label={a.earned ? t.earned : t.notEarned} />
            </View>
          ))}
        </Card>
      ) : null}
      {stats?.recentActivity?.some((a) => a.type === 'quiz_completed') ? (
        <Card>
          <Heading level={4}>{t.recent}</Heading>
          {stats.recentActivity.filter((a) => a.type === 'quiz_completed').map((a) => (
            <View key={a.date + a.title} style={styles.between}>
              <View style={{ flex: 1 }}>
                <Txt size="small" weight="semibold">{a.title.replace(/^Completed /, '')}</Txt>
                <Txt size="xsmall" tone="muted">{`${a.description} · ${date(a.date)}`}</Txt>
              </View>
              {a.score === undefined ? null : <Txt size="small" weight="bold" tabular>{`${a.score}%`}</Txt>}
            </View>
          ))}
        </Card>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: space.xs, minHeight: 56 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  course: { flexGrow: 1, flexBasis: 240 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
});
