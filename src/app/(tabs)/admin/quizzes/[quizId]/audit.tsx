import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { AdminPage, day, Record } from '@/components/Admin';
import { AuditComments } from '@/components/AuditComments';
import { Loaded } from '@/components/Loaded';
import { Columns } from '@/components/Page';
import { Button, Card, Field, Heading, Txt } from '@/components/ui';
import { useAction } from '@/lib/action';
import { useApi } from '@/lib/api';
import { setVerified } from '@/lib/audit';
import { quizLine, useAuditQuiz } from '@/lib/quizDetail';

export default function Audit() {
  const { quizId } = useLocalSearchParams<{ quizId: string }>();
  return <AdminPage title="Quiz audit" back="/admin/quizzes" need="moderate"><Body key={quizId} id={quizId} /></AdminPage>;
}

function Body({ id }: { id: string }) {
  const quiz = useAuditQuiz(id);
  const log = useApi<{ id: string; action: string; reason: string | null; createdAt: string }[]>(`/api/quiz/${id}/verification-log`);
  const { busy, act } = useAction();
  const [reason, setReason] = useState('');
  const go = (page: string) => router.navigate(`/admin/quizzes/${id}/${page}` as never);
  return (
    <Loaded query={quiz}>
      {(q) => (
        <Columns
          main={
            <>
              <Record title={q.name} status={q.verified ? 'verified' : 'unverified'} detail={`${quizLine(q)} · ${day(q.created_at)}`}
                actions={[{ label: 'Review questions', icon: 'list-outline', onPress: () => go('questions') }, { label: 'Preview', icon: 'eye-outline', onPress: () => go('preview') }]} />
              <Card>
                <Heading level={4}>{q.verified ? 'Unverify' : 'Verify'}</Heading>
                <Txt size="small" tone="muted">{q.verified ? 'Students will stop earning XP from it.' : 'Students will start earning XP from it.'}</Txt>
                <Field label="Reason (optional)" maxLength={500} value={reason} onChangeText={setReason} />
                <Button label={q.verified ? 'Unverify quiz' : 'Verify quiz'} variant={q.verified ? 'danger' : 'primary'} icon={q.verified ? 'close' : 'checkmark'} loading={busy}
                  onPress={async () => { if (await act(() => setVerified(id, q.verified ? 'unverify' : 'verify', reason), q.verified ? 'Quiz unverified' : 'Quiz verified')) { setReason(''); quiz.refresh(); } }} />
              </Card>
            </>
          }
          side={
            <>
              <Card><Heading level={4}>Comments</Heading><AuditComments target="quiz" id={id} /></Card>
              {log.data?.length ? (
                <Card>
                  <Heading level={4}>History</Heading>
                  {log.data.map((x) => <Txt key={x.id} size="small">{`${day(x.createdAt)}: ${x.action}${x.reason ? `, ${x.reason}` : ''}`}</Txt>)}
                </Card>
              ) : null}
            </>
          }
        />
      )}
    </Loaded>
  );
}
