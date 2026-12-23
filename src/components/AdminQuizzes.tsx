import { router } from 'expo-router';
import React from 'react';
import { AdminPage, day, Record, Records, useDelete } from '@/components/Admin';
import { Loaded } from '@/components/Loaded';
import { Button, Txt } from '@/components/ui';
import { write } from '@/lib/action';
import { useAdminQuizzes } from '@/lib/admin';
import { invalidate } from '@/lib/query';
import { supabase } from '@/lib/supabase';

const go = (href: string) => router.navigate(href as never);

export const deleteQuiz = (id: string) => write(supabase.from('quizzes').delete().eq('id', id).select('id'), 'Only the person who made a quiz can delete it, and only while nobody has played it.');

export function AdminQuizzes() {
  const q = useAdminQuizzes();
  const remove = useDelete();
  return (
    <AdminPage title="Quizzes" need="moderate" right={<Button label="New quiz" icon="add" size="small" onPress={() => go('/admin/quizzes/new')} />}>
      <Loaded query={q}>
        {(list) => (
          <Records items={list} text={(x) => `${x.name} ${x.subject} ${x.topic}`} empty="No quizzes yet."
            filters={[{ id: 'verified', label: 'Verified', test: (x) => x.verified }, { id: 'unverified', label: 'Unverified', test: (x) => !x.verified }, ...['beginner', 'intermediate', 'advanced'].map((d) => ({ id: d, label: d[0].toUpperCase() + d.slice(1), test: (x: (typeof list)[number]) => x.difficulty === d }))]}
            sorts={[{ id: 'new', label: 'Newest', by: (a, b) => b.created_at.localeCompare(a.created_at) }, { id: 'name', label: 'Name', by: (a, b) => a.name.localeCompare(b.name) }, { id: 'subject', label: 'Subject', by: (a, b) => a.subject.localeCompare(b.subject) }]}
            render={(x) => (
              <Record key={x.id} title={x.name} status={x.verified ? 'verified' : 'unverified'} detail={[x.subject, x.topic, x.difficulty, `${x.questions} questions`, day(x.created_at)].filter(Boolean).join(' · ')}
                actions={[
                  { label: 'Audit', icon: 'shield-checkmark-outline', onPress: () => go(`/admin/quizzes/${x.id}/audit`) },
                  { label: 'Questions', icon: 'list-outline', onPress: () => go(`/admin/quizzes/${x.id}/questions`) },
                  { label: 'Delete', icon: 'trash-outline', danger: true, onPress: () => void remove(x.name, () => deleteQuiz(x.id), () => invalidate('admin-quizzes')) },
                ]}>
                {x.verification_feedback ? <Txt size="small">{`Feedback: ${x.verification_feedback}`}</Txt> : null}
              </Record>
            )} />
        )}
      </Loaded>
    </AdminPage>
  );
}
