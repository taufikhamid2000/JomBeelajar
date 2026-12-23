import { router } from 'expo-router';
import React, { useState } from 'react';
import { AdminPage } from '@/components/Admin';
import { NewNodeSheet, NodeList, ONE } from '@/components/ContentParts';
import { Loaded } from '@/components/Loaded';
import { Choice } from '@/components/settings/parts';
import { Button } from '@/components/ui';
import { useTree } from '@/lib/admin';
import { nodes, type Kind } from '@/lib/contentTree';

export default function Content() {
  return <AdminPage title="Content" need="staff"><Body /></AdminPage>;
}

function Body() {
  const tree = useTree();
  const [kind, setKind] = useState<Kind>('subjects');
  const [adding, setAdding] = useState(false);
  return (
    <>
      <Choice<Kind | 'quizzes'> options={[['subjects', 'Subjects'], ['chapters', 'Chapters'], ['topics', 'Topics'], ['quizzes', 'Quizzes']]} value={kind} onChange={(k) => (k === 'quizzes' ? router.navigate('/admin/quizzes' as never) : setKind(k))} />
      <Loaded query={tree}>
        {(t) => (
          <>
            <Button label={`New ${ONE[kind]}`} icon="add" style={{ alignSelf: 'flex-start' }} onPress={() => setAdding(true)} />
            <NodeList key={kind} list={nodes(t, kind)} kind={kind} />
            <NewNodeSheet key={`new-${kind}`} tree={t} kind={kind} visible={adding} onClose={() => setAdding(false)} />
          </>
        )}
      </Loaded>
    </>
  );
}
