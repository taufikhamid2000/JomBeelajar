import { router } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import { Page } from '@/components/Page';
import { StatusPill } from '@/components/StatusPill';
import { Banner, Button, Card, Heading, Txt } from '@/components/ui';
import { useApi } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useT } from '@/lib/i18n';
import { qualifies, REWARDS, type TimeFrame } from '@/lib/rewards';

export default function RewardsScreen() {
  const { rewards: t, ranks, nav, auth } = useT();
  const { session } = useAuth();
  const rank = useApi<{ currentUserRank: number | null }>(session ? '/api/leaderboard?timeFrame=allTime' : null).data?.currentUserRank ?? null;
  return (
    <Page title={nav.rewards}>
      <Txt tone="muted">{t.intro}</Txt>
      <Banner tone="info"><Txt weight="bold">{t.closedTitle}</Txt><Txt size="small">{t.closedBody}</Txt></Banner>
      {session ? null : <Button label={auth.signIn} variant="outline" accessibilityLabel={t.signIn} onPress={() => router.push('/auth?redirect=/rewards' as never)} />}
      {(['allTime', 'weekly', 'daily'] as TimeFrame[]).map((frame) => (
        <Card key={frame}>
          <Heading level={4}>{ranks[frame]}</Heading>
          {REWARDS[frame].map((r) => {
            const ok = frame === 'allTime' && qualifies(r, rank);
            return (
              <View key={r.tier} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Txt style={{ flex: 1 }}>{t.tiers[r.tier]}</Txt>
                {session && frame === 'allTime' ? <StatusPill status={ok ? 'completed' : 'none'} label={ok ? t.eligible : t.notEligible} /> : null}
                <Txt weight="bold" tabular>{`RM ${r.amount}`}</Txt>
              </View>
            );
          })}
        </Card>
      ))}
    </Page>
  );
}
