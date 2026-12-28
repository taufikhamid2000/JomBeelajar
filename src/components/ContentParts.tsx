import { router } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';
import { Record, Records, useDelete } from '@/components/Admin';
import { Select } from '@/components/Bits';
import { Sheet } from '@/components/Sheet';
import { Button, Field } from '@/components/ui';
import { Refused, useAction } from '@/lib/action';
import type { TreeSubject } from '@/lib/admin';
import { createNode, deleteNode, newNode, nodes, type Kind, type Node } from '@/lib/contentTree';
import { space } from '@/theme/tokens';

export const ONE: { [k in Kind]: string } = { subjects: 'subject', chapters: 'chapter', topics: 'topic' };
const CHILD: { [k in Kind]: string } = { subjects: 'chapters', chapters: 'topics', topics: 'quizzes' };
export const parentKind = (kind: Kind): Kind | null => (kind === 'chapters' ? 'subjects' : kind === 'topics' ? 'chapters' : null);
export const parentOptions = (tree: TreeSubject[], kind: Kind): [string, string][] => {
  const parent = parentKind(kind);
  return parent ? nodes(tree, parent).map((n) => [n.id, n.parent ? `${n.name} (${n.parent}, Form ${n.form})` : n.name]) : [];
};

export function NodeList({ list, kind }: { list: Node[]; kind: Kind }) {
  const remove = useDelete();
  const forms = [...new Set(list.map((n) => n.form).filter((f) => f !== undefined))].sort((a, b) => a - b);
  return (
    <Records items={list} text={(n) => `${n.name} ${n.parent ?? ''}`} empty={`No ${kind} yet.`}
      filters={forms.map((f) => ({ id: String(f), label: `Form ${f}`, test: (n: Node) => n.form === f }))}
      sorts={[{ id: 'order', label: 'Display order', by: (a, b) => (a.parent ?? '').localeCompare(b.parent ?? '') || (a.form ?? 0) - (b.form ?? 0) || a.order - b.order }, { id: 'name', label: 'Name', by: (a, b) => a.name.localeCompare(b.name) }]}
      render={(n) => (
        <Record key={n.id} title={n.name} detail={[n.parent, n.form ? `Form ${n.form}` : null, `${n.children} ${CHILD[kind]}`].filter(Boolean).join(' · ')}
          actions={[
            { label: 'Edit', icon: 'create-outline', onPress: () => router.navigate(`/admin/content/${kind}/${n.id}` as never) },
            { label: 'Delete', icon: 'trash-outline', danger: true, onPress: () => void remove(n.name, () => deleteNode(kind, n.id)) },
          ]} />
      )} />
  );
}

export function NewNodeSheet({ tree, kind, parentId = '', visible, onClose }: { tree: TreeSubject[]; kind: Kind; parentId?: string; visible: boolean; onClose: () => void }) {
  const blank = { name: '', description: '', parentId, form: '4' };
  const [v, setV] = useState(blank);
  const { busy, act } = useAction();
  const save = async () => {
    const ok = await act(async () => {
      const made = newNode(tree, kind, { ...v, form: Number(v.form) });
      if ('error' in made) throw new Refused(null, made.error);
      await createNode(kind, made.body);
    }, 'Created');
    if (!ok) return;
    setV(blank);
    onClose();
  };
  return (
    <Sheet visible={visible} onClose={onClose} title={`New ${ONE[kind]}`} footer={<Button label="Create" loading={busy} onPress={() => void save()} />}>
      <View style={{ gap: space.lg, padding: space.sm }}>
        <Field label="Name" maxLength={120} value={v.name} onChangeText={(name) => setV({ ...v, name })} />
        {parentKind(kind) ? <Select label={ONE[parentKind(kind)!]} value={v.parentId} options={parentOptions(tree, kind)} onChange={(p) => setV({ ...v, parentId: p })} /> : null}
        {kind === 'chapters' ? <Field label="Form" inputMode="numeric" value={v.form} onChangeText={(form) => setV({ ...v, form })} /> : null}
        {kind === 'topics' ? null : <Field label="Description (optional)" maxLength={1000} multiline value={v.description} onChangeText={(description) => setV({ ...v, description })} />}
      </View>
    </Sheet>
  );
}
