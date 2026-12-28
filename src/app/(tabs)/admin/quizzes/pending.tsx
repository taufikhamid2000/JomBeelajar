import { router } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';
import { AdminPage, day, Record } from '@/components/Admin';
import { Loaded } from '@/components/Loaded';
import { Button, EmptyState, Field } from '@/components/ui';
import { useAction } from '@/lib/action';
import { useAdminQuizzes, type AdminQuiz } from '@/lib/admin';
import { setVerified } from '@/lib/audit';
import { useQuery, unwrap } from '@/lib/query';
import { supabase } from '@/lib/supabase';
import { space } from '@/theme/tokens';

export default function Pending() {
  const q = useAdminQuizzes();
  const [done, setDone] = useState<string[]>([]);
  const list = q.data?.filter((x) => !x.verified && !done.includes(x.id));
  return (
    <AdminPage title="Review queue" need="moderate">
      <Loaded query={{ ...q, data: list }}>
        {(items) => items.length ? items.map((x) => <Review key={x.id} quiz={x} onDone={() => setDone((d) => [...d, x.id])} />) : <EmptyState icon="checkmark-done-outline" title="All caught up" body="No quizzes are waiting for review." />}
      </Loaded>
    </AdminPage>
  );
}

function Review({ quiz: x, onDone }: { quiz: AdminQuiz; onDone: () => void }) {
  const { busy, act } = useAction();
  const [feedback, setFeedback] = useState('');
  const author = useQuery(`name:${x.created_by}`, async () => unwrap(await supabase.from('user_profiles').select('display_name').eq('id', x.created_by).limit(1))[0]?.display_name ?? '');
  const decide = async (ok: boolean) => {
    if (await act(() => setVerified(x.id, ok ? 'verify' : 'reject', feedback), ok ? 'Quiz approved' : 'Quiz rejected')) onDone();
  };
  return (
    <Record title={x.name} detail={[x.subject, x.chapter, x.topic, `${x.questions} questions`, `by ${author.data || 'unknown'}`, day(x.created_at)].filter(Boolean).join(' · ')}
      actions={[{ label: 'Audit', icon: 'eye-outline', onPress: () => router.navigate(`/admin/quizzes/${x.id}/audit` as never) }]}>
      <Field label="Feedback (optional)" maxLength={500} value={feedback} onChangeText={setFeedback} />
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <Button label="Approve" icon="checkmark" size="small" loading={busy} onPress={() => void decide(true)} />
        <Button label="Reject" icon="close" size="small" variant="danger" disabled={busy} onPress={() => void decide(false)} />
      </View>
    </Record>
  );
}
