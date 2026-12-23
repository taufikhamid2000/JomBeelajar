import { router } from 'expo-router';
import React from 'react';
import { Choice } from '@/components/settings/parts';
import { useT } from '@/lib/i18n';

export function RankNav({ active }: { active: 'students' | 'schools' }) {
  const { ranks: t } = useT();
  return <Choice options={[['students', t.students], ['schools', t.schools]]} value={active} onChange={(v) => router.navigate((v === 'schools' ? '/leaderboard/schools' : '/leaderboard') as never)} />;
}
