import { Redirect, router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { AdminPage, day, Record, useDelete } from '@/components/Admin';
import { deleteQuiz } from '@/components/AdminQuizzes';
import { Icon, Select } from '@/components/Bits';
import { NewNodeSheet, NodeList, ONE, parentKind, parentOptions } from '@/components/ContentParts';
import { Loaded } from '@/components/Loaded';
import { Columns } from '@/components/Page';
import { Button, Card, Field, Heading, Txt } from '@/components/ui';
import { Refused, useAction } from '@/lib/action';
import { useTree, type TreeSubject } from '@/lib/admin';
import { isKind, nodes, updateNode, type Kind } from '@/lib/contentTree';
import { unwrap, useQuery } from '@/lib/query';
import { supabase } from '@/lib/supabase';

type Row = { id: string; name: string; description: string | null; icon?: string | null; form?: number; order_index: number | null; subject_id?: string; chapter_id?: string; created_at: string; updated_at: string | null };

export default function ContentItem() {
  const { kind, id } = useLocalSearchParams<{ kind: string; id: string }>();
  // Quizzes are reviewed in the audit screens; old links to edit one land there.
  if (!isKind(kind)) return <Redirect href={(kind === 'quizzes' ? `/admin/quizzes/${id}/audit` : '/admin/content') as never} />;
  return <Item key={`${kind}/${id}`} kind={kind} id={id} />;
}

function Item({ kind, id }: { kind: Kind; id: string }) {
  const row = useQuery<Row | null>(`content:${kind}:${id}`, async () => (unwrap(await supabase.from(kind).select('*').eq('id', id).limit(1)) as Row[])[0] ?? null);
  const tree = useTree();
  const parent = parentKind(kind);
  const parentId = row.data?.subject_id ?? row.data?.chapter_id;
  return (
    <AdminPage title={row.data?.name ?? `Edit ${ONE[kind]}`} back={parent && parentId ? `/admin/content/${parent}/${parentId}` : '/admin/content'} need="staff">
      <Loaded query={row}>
        {(r) => <Loaded query={tree}>{(t) => <Columns main={<Form row={r} kind={kind} tree={t} />} side={kind === 'topics' ? <Quizzes topic={id} /> : <Children tree={t} kind={kind === 'subjects' ? 'chapters' : 'topics'} parentId={id} />} />}</Loaded>}
      </Loaded>
    </AdminPage>
  );
}

function Form({ row, kind, tree }: { row: Row; kind: Kind; tree: TreeSubject[] }) {
  const { busy, act } = useAction();
  const [v, setV] = useState({ name: row.name, description: row.description ?? '', icon: row.icon ?? '', form: String(row.form ?? ''), order: String(row.order_index ?? 0), parent: row.subject_id ?? row.chapter_id ?? '' });
  const set = (k: keyof typeof v) => (x: string) => setV((o) => ({ ...o, [k]: x }));
  const save = () =>
    act(async () => {
      if (!v.name.trim()) throw new Refused(null, 'Enter a name.');
      const [form, orderIndex] = [Number(v.form), Number(v.order)];
      if (kind !== 'subjects' && !(Number.isInteger(orderIndex) && orderIndex >= 0)) throw new Refused(null, 'Display order must be 0 or more.');
      if (kind === 'chapters' && !(form >= 1 && form <= 6)) throw new Refused(null, 'Enter a form from 1 to 6.');
      const base = { name: v.name.trim(), description: v.description.trim() };
      await updateNode(kind, row.id, kind === 'subjects' ? { ...base, icon: v.icon.trim() || undefined } : kind === 'chapters' ? { ...base, subjectId: v.parent, form, orderIndex } : { ...base, chapterId: v.parent, orderIndex });
    }, 'Saved');
  const parent = parentKind(kind);
  return (
    <Card>
      <Field label="Name" maxLength={120} value={v.name} onChangeText={set('name')} />
      <Field label="Description" maxLength={1000} multiline value={v.description} onChangeText={set('description')} />
      {kind === 'subjects' ? <Field label="Icon" hint="An emoji or a link to an image" value={v.icon} onChangeText={set('icon')} right={<Icon value={v.icon} />} /> : null}
      {parent ? <Select label={ONE[parent]} value={v.parent} options={parentOptions(tree, kind)} onChange={set('parent')} /> : null}
      {kind === 'chapters' ? <Field label="Form" inputMode="numeric" value={v.form} onChangeText={set('form')} /> : null}
      {kind === 'subjects' ? null : <Field label="Display order" hint="Lower numbers come first" inputMode="numeric" value={v.order} onChangeText={set('order')} />}
      <Button label="Save changes" loading={busy} onPress={() => void save()} />
      <Txt size="xsmall" tone="muted">{`Created ${day(row.created_at)}${row.updated_at ? `, updated ${day(row.updated_at)}` : ''}`}</Txt>
    </Card>
  );
}

function Children({ tree, kind, parentId }: { tree: TreeSubject[]; kind: Kind; parentId: string }) {
  const [adding, setAdding] = useState(false);
  return (
    <>
      <Heading level={4}>{kind === 'chapters' ? 'Chapters' : 'Topics'}</Heading>
      <Button label={`New ${ONE[kind]}`} icon="add" size="small" variant="outline" style={{ alignSelf: 'flex-start' }} onPress={() => setAdding(true)} />
      <NodeList list={nodes(tree, kind).filter((n) => n.parentId === parentId)} kind={kind} />
      <NewNodeSheet tree={tree} kind={kind} parentId={parentId} visible={adding} onClose={() => setAdding(false)} />
    </>
  );
}

function Quizzes({ topic }: { topic: string }) {
  const q = useQuery(`admin-quizzes:topic:${topic}`, async () => unwrap(await supabase.from('quizzes').select('id, name, verified, created_at').eq('topic_id', topic).order('created_at', { ascending: false })));
  const remove = useDelete();
  return (
    <>
      <Heading level={4}>Quizzes</Heading>
      <Loaded query={q} count={1}>
        {(list) => list.length ? list.map((x) => (
          <Record key={x.id} title={x.name} status={x.verified ? 'verified' : 'unverified'} detail={day(x.created_at)}
            actions={[{ label: 'Audit', onPress: () => router.navigate(`/admin/quizzes/${x.id}/audit` as never) }, { label: 'Delete', danger: true, icon: 'trash-outline', onPress: () => void remove(x.name, () => deleteQuiz(x.id), q.refresh) }]} />
        )) : <Txt tone="muted">No quizzes for this topic yet.</Txt>}
      </Loaded>
    </>
  );
}
