import React from 'react';
import { AdminPage, Records } from '@/components/Admin';
import { CommentCard } from '@/components/Comments';
import { Loaded } from '@/components/Loaded';
import { useAuth } from '@/lib/auth';
import { useAllComments, useMyComments } from '@/lib/comments';
import { careerPathways } from '@/lib/content/careers';
import { pathwayData } from '@/lib/content/pathways';
import { Txt } from '@/components/ui';

export default function AdminComments() {
  const { session } = useAuth();
  const q = useAllComments();
  const mine = useMyComments(session?.user.id);
  const about = (kind: string, id: string) => (kind === 'career' ? careerPathways.find((c) => c.id === id)?.title : pathwayData.find((p) => p.id === id)?.career) ?? id;
  return (
    <AdminPage title="Comments">
      <Txt size="small" tone="muted">The database only lets people delete their own comments, so others’ can’t be removed from here yet.</Txt>
      <Loaded query={q}>
        {(list) => (
          <Records items={list} text={(c) => `${c.text} ${c.author}`} empty="No comments yet."
            filters={[{ id: 'career', label: 'Career guidance', test: (c) => c.kind === 'career' }, { id: 'pathway', label: 'Education pathway', test: (c) => c.kind === 'pathway' }]}
            render={(c) => <CommentCard key={`${c.kind}-${c.id}`} comment={c} source={about(c.kind, c.about)} mayDelete={!!mine.data?.includes(c.id)} />} />
        )}
      </Loaded>
    </AdminPage>
  );
}
