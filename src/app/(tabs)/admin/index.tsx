import { router } from 'expo-router';
import React from 'react';
import { AdminPage, day, Record } from '@/components/Admin';
import { Stats } from '@/components/Bits';
import { Loaded } from '@/components/Loaded';
import { Columns } from '@/components/Page';
import { Button, Card, Heading, Txt, type IconName } from '@/components/ui';
import type { AuditSummary } from '@/lib/admin';
import { useApi } from '@/lib/api';
import { useQuery } from '@/lib/query';
import { usePermissions } from '@/lib/role';
import { supabase } from '@/lib/supabase';

const go = (href: string) => router.navigate(href as never);
type Link = { href: string; label: string; icon: IconName; need?: 'staff' | 'admin' };
const LINKS: Link[] = [
  { href: '/admin/quizzes/pending', label: 'Review queue', icon: 'checkmark-done-outline' },
  { href: '/admin/quizzes', label: 'Quizzes', icon: 'help-circle-outline' },
  { href: '/admin/content', label: 'Content', icon: 'library-outline', need: 'staff' },
  { href: '/admin/achievements', label: 'Achievements', icon: 'ribbon-outline', need: 'staff' },
  { href: '/admin/users', label: 'Users', icon: 'people-outline', need: 'admin' },
  { href: '/admin/schools', label: 'Schools', icon: 'business-outline', need: 'admin' },
  { href: '/admin/comments', label: 'Comments', icon: 'chatbubbles-outline', need: 'admin' },
  { href: '/admin/analytics', label: 'Analytics', icon: 'bar-chart-outline', need: 'admin' },
  { href: '/admin/quizzes/stats', label: 'Quiz statistics', icon: 'stats-chart-outline', need: 'admin' },
  { href: '/admin/logs', label: 'Logs', icon: 'list-outline', need: 'admin' },
  { href: '/admin/settings', label: 'Site settings', icon: 'options-outline', need: 'admin' },
  { href: '/admin/make-admin', label: 'Make admin', icon: 'key-outline', need: 'admin' },
  { href: '/admin/migrations', label: 'Migrations', icon: 'server-outline', need: 'admin' },
];

export default function AdminHome() {
  return <AdminPage title="Admin" back={null} need="moderate"><Home /></AdminPage>;
}

const count = async (table: string) => {
  const { count: n, error } = await supabase.from(table).select('*', { count: 'exact', head: true });
  if (error) throw new Error(error.message);
  return n ?? 0;
};

function Home() {
  const role = usePermissions().data!;
  const audit = useApi<AuditSummary>('/api/admin/audit-summary');
  const totals = useQuery('admin-totals', async () => {
    const [users, quizzes, subjects] = await Promise.all([count('user_profiles'), count('quizzes'), count('subjects')]);
    return { users, quizzes, subjects };
  });
  return (
    <Columns
      main={
        <>
          <Loaded query={totals} count={1}>{(t) => <Stats items={[{ label: 'Users', value: t.users }, { label: 'Quizzes', value: t.quizzes }, { label: 'Subjects', value: t.subjects }]} />}</Loaded>
          <Loaded query={audit} count={2}>
            {({ summary: s, unverifiedQuizzes }) => (
              <>
                <Stats items={[
                  { label: 'Unverified', value: s.unverifiedQuizCount },
                  { label: 'Open comments', value: s.unresolvedQuizComments + s.unresolvedQuestionComments + s.unresolvedAnswerComments },
                  { label: 'Verified today', value: s.verifiedToday },
                  { label: 'Rejected today', value: s.rejectedToday },
                ]} />
                <Heading level={4}>Needs review</Heading>
                {unverifiedQuizzes.slice(0, 5).map((q) => (
                  <Record key={q.id} title={q.name} detail={`Created ${day(q.createdAt)}${q.unresolvedCommentCount ? ` · ${q.unresolvedCommentCount} open comments` : ''}`} actions={[{ label: 'Review', icon: 'eye-outline', onPress: () => go(`/admin/quizzes/${q.id}/audit`) }]} />
                ))}
                {unverifiedQuizzes.length ? null : <Txt tone="muted">Nothing to review.</Txt>}
              </>
            )}
          </Loaded>
        </>
      }
      side={
        <Card>
          <Heading level={4}>Manage</Heading>
          {LINKS.filter((l) => !l.need || (l.need === 'staff' ? role.isPlatformStaff : role.isAdmin)).map((l) => <Button key={l.href} label={l.label} icon={l.icon} variant="outline" onPress={() => go(l.href)} />)}
        </Card>
      }
    />
  );
}
