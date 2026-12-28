import React, { useState } from 'react';
import { View } from 'react-native';
import { day } from '@/components/Admin';
import { Loaded } from '@/components/Loaded';
import { Choice } from '@/components/settings/parts';
import { StatusPill } from '@/components/StatusPill';
import { Button, Field, Txt } from '@/components/ui';
import { useAction } from '@/lib/action';
import type { AuditComment, CommentType } from '@/lib/admin';
import { useApi } from '@/lib/api';
import { addAuditComment, commentsPath, resolveAuditComment, type AuditTarget } from '@/lib/audit';
import { space } from '@/theme/tokens';

const TYPES: [CommentType, string][] = [['suggestion', 'Suggestion'], ['issue', 'Issue'], ['approved', 'Approved'], ['rejected', 'Rejected']];

/** Review comments on a quiz, a question or an answer, with a form to add one. */
export function AuditComments({ target, id }: { target: AuditTarget; id: string }) {
  const list = useApi<AuditComment[]>(commentsPath(target, id));
  const { busy, act } = useAction();
  const [text, setText] = useState('');
  const [type, setType] = useState<CommentType>('suggestion');
  const add = async () => {
    if (await act(() => addAuditComment(target, id, text.trim(), type), 'Comment added')) setText('');
  };
  return (
    <View style={{ gap: space.md }}>
      <Loaded query={list} count={1}>
        {(all) => all.length ? all.map((c) => (
          <View key={c.id} style={{ gap: space.xs }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <StatusPill status={c.commentType} label={c.commentType} />
              <Txt size="xsmall" tone="muted" style={{ flex: 1 }}>{`${day(c.createdAt)}${c.isResolved ? ' · resolved' : ''}`}</Txt>
              {c.isResolved ? null : <Button label="Resolve" size="small" variant="ghost" disabled={busy} onPress={() => void act(() => resolveAuditComment(target, id, c.id), 'Resolved')} />}
            </View>
            <Txt>{c.commentText}</Txt>
          </View>
        )) : <Txt size="small" tone="muted">No comments yet.</Txt>}
      </Loaded>
      <Choice<CommentType> options={TYPES} value={type} onChange={setType} />
      <Field accessibilityLabel="Comment" maxLength={1000} placeholder="Comment" value={text} onChangeText={setText} multiline style={{ minHeight: 72 }} />
      <Button label="Add comment" size="small" variant="outline" loading={busy} disabled={!text.trim()} onPress={() => void add()} style={{ alignSelf: 'flex-start' }} />
    </View>
  );
}
