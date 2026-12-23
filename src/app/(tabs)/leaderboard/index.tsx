import { router, useIsFocused } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { Avatar } from '@/components/Bits';
import { Loaded } from '@/components/Loaded';
import { Page } from '@/components/Page';
import { PressableScale } from '@/components/PressableScale';
import { RankNav } from '@/components/RankNav';
import { Choice, Group } from '@/components/settings/parts';
import { Button, Card, Divider, EmptyState, Heading, Txt } from '@/components/ui';
import { useApi } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useT } from '@/lib/i18n';
import { REWARDS, type TimeFrame } from '@/lib/rewards';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

type Row = { id: string; display_name: string | null; avatar_url: string | null; xp: number; weeklyXp: number; level: number };
const REFRESH_MS = 60_000;

export default function LeaderboardScreen() {
  const { ranks: t, rewards, nav } = useT();
  const { colors } = useTheme();
  const { session } = useAuth();
  const [frame, setFrame] = useState<TimeFrame>('allTime');
  const q = useApi<{ data: Row[]; currentUserRank: number | null }>(`/api/leaderboard?timeFrame=${frame}`);
  const focused = useIsFocused();
  const refresh = useRef(q.refresh);
  refresh.current = q.refresh;
  useEffect(() => {
    if (!focused) return;
    const timer = setInterval(() => refresh.current(), REFRESH_MS);
    return () => clearInterval(timer);
  }, [focused]);
  const rank = q.data?.currentUserRank;
  return (
    <Page title={nav.leaderboard}>
      <RankNav active="students" />
      {rank ? (
        <Card tone="hero">
          <Txt size="small" tone="muted">{t.yourRank}</Txt>
          <Heading level={1}>{`#${rank}`}</Heading>
          <Txt>{rank <= 10 ? t.top10 : rank <= 50 ? t.top50 : t.keepGoing}</Txt>
        </Card>
      ) : null}
      <Choice<TimeFrame> options={[['daily', t.daily], ['weekly', t.weekly], ['allTime', t.allTime]]} value={frame} onChange={setFrame} />
      <Loaded query={q} count={5}>
        {({ data }) => data.length ? (
          <Card style={{ gap: 0, paddingVertical: space.sm }}>
            {data.map((u, i) => {
              const name = u.display_name || t.anonymous;
              return (
                <View key={u.id}>
                  {i ? <Divider /> : null}
                  <PressableScale accessibilityRole="link" accessibilityLabel={`${t.rankOf(i + 1)}, ${name}, ${t.level(u.level)}`} scaleTo={0.99} onPress={() => router.navigate(`/profile/${u.id}` as never)}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 60, ...(u.id === session?.user.id ? { backgroundColor: colors.primarySoft } : {}) }}>
                    <Txt testID="rank" weight="bold" tabular style={{ width: 32, textAlign: 'center' }}>{['🥇', '🥈', '🥉'][i] ?? i + 1}</Txt>
                    <Avatar name={name} url={u.avatar_url} />
                    <View style={{ flex: 1 }}>
                      <Txt weight="semibold" numberOfLines={1}>{name}</Txt>
                      <Txt size="small" tone="muted">{t.level(u.level)}</Txt>
                    </View>
                    <Txt size="small" weight="semibold" tabular>{`${(frame === 'weekly' ? u.weeklyXp : u.xp) ?? 0} XP`}</Txt>
                  </PressableScale>
                </View>
              );
            })}
          </Card>
        ) : <EmptyState icon="trophy-outline" title={t.empty} body={t.emptyBody} />}
      </Loaded>
      <Group title={t.pool} icon="gift-outline">
        {REWARDS[frame].map((r) => (
          <View key={r.tier} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Txt>{rewards.tiers[r.tier]}</Txt>
            <Txt weight="bold" tabular>{`RM ${r.amount}`}</Txt>
          </View>
        ))}
        <Button label={t.seeRewards} variant="outline" endIcon="arrow-forward" onPress={() => router.navigate('/rewards' as never)} />
      </Group>
    </Page>
  );
}
