import React from 'react';
import { View } from 'react-native';
import { Avatar, Bar, Icon, Stats } from '@/components/Bits';
import { useDate } from '@/components/QuizList';
import { Card, EmptyState, Heading, Txt } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { Achievement, Profile } from '@/lib/types';
import { space } from '@/theme/tokens';

export function ProfileCard({ user }: { user: Profile }) {
  const { t, locale } = useI18n();
  const date = useDate();
  const into = Math.max(0, user.xp) % 100;
  const name = user.display_name || t.profile.anonymous;
  return (
    <>
      <Card tone="hero">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
          <Avatar name={name} url={user.avatar_url} size={64} />
          <View style={{ flex: 1 }}>
            <Heading level={3}>{name}</Heading>
            <Txt size="small" tone="muted">{t.profile.member(date(user.created_at))}</Txt>
            {user.school && user.is_school_visible ? <Txt size="small" tone="muted">{user.school.name}</Txt> : null}
          </View>
        </View>
        <Bar value={into} label={t.learn.toNext(100 - into)} />
        <Txt size="small" tone="muted">{`${t.learn.level} ${user.level} · ${t.learn.toNext(100 - into)}`}</Txt>
      </Card>
      <Stats items={[
        { label: t.profile.totalXp, value: user.xp.toLocaleString(locale) },
        { label: t.learn.streak, value: t.learn.days(user.streak ?? 0) },
        { label: t.learn.level, value: user.level },
      ]} />
      <Txt size="small" tone="muted">{user.last_quiz_date ? t.profile.lastQuiz(date(user.last_quiz_date)) : t.profile.noActivity}</Txt>
    </>
  );
}

export function Achievements({ list }: { list: Achievement[] }) {
  const { profile: t } = useI18n().t;
  const date = useDate();
  if (!list.length) return <EmptyState icon="ribbon-outline" title={t.noAchievements} body={t.noAchievementsBody} />;
  return list.map((a) => (
    <Card key={a.id} style={{ flexDirection: 'row' }}>
      <Icon value={a.icon} fallback="🏆" />
      <View style={{ flex: 1, gap: space.xs }}>
        <Txt weight="bold">{a.title}</Txt>
        <Txt size="small" tone="muted">{a.description}</Txt>
        {a.progress !== undefined && a.max_progress ? <Bar value={(a.progress / a.max_progress) * 100} label={`${a.progress}/${a.max_progress}`} /> : null}
        <Txt size="xsmall" tone="muted">{t.earnedOn(date(a.earned_at))}</Txt>
      </View>
    </Card>
  ));
}
