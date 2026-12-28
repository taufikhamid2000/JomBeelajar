import React, { useState } from 'react';
import { View } from 'react-native';
import { useConfirm } from '@/components/ConfirmDialog';
import { Loaded } from '@/components/Loaded';
import { useDate } from '@/components/QuizList';
import { Choice } from '@/components/settings/parts';
import { Button, Card, Field, Heading, Txt } from '@/components/ui';
import { useLeaveGuard } from '@/components/useLeaveGuard';
import { useAction, write } from '@/lib/action';
import { useAuth } from '@/lib/auth';
import { addComment, deleteComment, useComments, useMyComments, type Comment, type CommentKind } from '@/lib/comments';
import { useT } from '@/lib/i18n';
import { invalidate } from '@/lib/query';
import { space } from '@/theme/tokens';

const PAGE = 5;

export function CommentCard({ comment: c, source, mayDelete }: { comment: Comment; source?: string; mayDelete: boolean }) {
  const { explore: t } = useT();
  const date = useDate();
  const confirm = useConfirm();
  const { busy, act } = useAction();
  const remove = async () => {
    if (!(await confirm({ title: t.deleteTitle, message: t.deleteBody, confirmLabel: t.delete }))) return;
    if (await act(() => write(deleteComment(c), t.notDeleted), t.deleted)) invalidate('comments');
  };
  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <View style={{ flex: 1 }}>
          <Txt size="small" weight="bold">{c.anonymous ? t.anonymous : c.author}</Txt>
          <Txt size="xsmall" tone="muted">{[source, date(c.at)].filter(Boolean).join(' · ')}</Txt>
        </View>
        {mayDelete ? <Button label={t.delete} icon="trash-outline" size="small" variant="ghost" loading={busy} onPress={() => void remove()} /> : null}
      </View>
      <Txt>{c.text}</Txt>
    </Card>
  );
}

export function Comments({ kind, about }: { kind: CommentKind; about: string }) {
  const { explore: t, learn } = useT();
  const { session } = useAuth();
  const list = useComments(kind, about);
  const mine = useMyComments(session?.user.id);
  const { busy, act } = useAction();
  const [text, setText] = useState('');
  const [anonymous, setAnonymous] = useState(false);
  const [order, setOrder] = useState<'newest' | 'oldest'>('newest');
  const [shown, setShown] = useState(PAGE);
  useLeaveGuard(!!text.trim());
  const user = session?.user;
  const author = user?.user_metadata?.name || user?.user_metadata?.full_name || t.guest;
  const post = async () => {
    if (!(await act(() => write(addComment(kind, about, { text: text.trim(), anonymous, author, userId: user?.id }), t.notDeleted), t.posted))) return;
    setText('');
    invalidate('comments');
  };
  return (
    <>
      <Heading level={4}>{t.comments}</Heading>
      <Card>
        <Field label={t.write} multiline value={text} onChangeText={setText} maxLength={1000} style={{ minHeight: 80 }} hint={session ? undefined : t.guestNote} />
        {session ? <Choice options={[['name', t.myName], ['anon', t.anonymously]]} value={anonymous ? 'anon' : 'name'} onChange={(v) => setAnonymous(v === 'anon')} /> : null}
        <Button label={t.post} loading={busy} disabled={!text.trim()} onPress={() => void post()} />
      </Card>
      <Loaded query={list} count={1}>
        {(all) => all.length ? (
          <View style={{ gap: space.md }}>
            {all.length > 1 ? <Choice options={[['newest', learn.newest], ['oldest', learn.oldest]]} value={order} onChange={setOrder} /> : null}
            {(order === 'newest' ? all : [...all].reverse()).slice(0, shown).map((c) => <CommentCard key={c.id} comment={c} mayDelete={!!mine.data?.includes(c.id)} />)}
            {all.length > shown ? <Button label={learn.showMore} variant="outline" onPress={() => setShown(shown + PAGE)} /> : null}
          </View>
        ) : <Txt tone="muted">{t.noComments}</Txt>}
      </Loaded>
    </>
  );
}
