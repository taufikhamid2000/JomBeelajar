import React, { useState } from 'react';
import { View } from 'react-native';
import { Labelled } from '@/components/fields';
import { Page } from '@/components/Page';
import { Banner, Button, Card, Chip, Field, Txt } from '@/components/ui';
import { subjectMapping } from '@/lib/content/careers';
import { useT } from '@/lib/i18n';
import { toast } from '@/lib/toast';
import { space } from '@/theme/tokens';

const SUBJECTS = [...new Set(Object.values(subjectMapping).map((s) => s.name))].sort();
type Level = 'must' | 'should' | 'can';

export default function ContributeCareer() {
  const { explore: t } = useT();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [picked, setPicked] = useState<Record<string, Level>>({});
  const toggle = (name: string, level: Level) => setPicked(({ [name]: old, ...rest }) => (old === level ? rest : { ...rest, [name]: level }));
  const submit = () => {
    if (!title.trim() || !description.trim()) return toast.error(t.needBasics);
    if (!Object.values(picked).includes('must')) return toast.error(t.needMust);
    toast.info(t.demoDone);
  };
  return (
    <Page title={t.contributeCareer} back="/career-guidance">
      <Banner tone="info"><Txt size="small">{t.demoNotice}</Txt></Banner>
      <Card>
        <Field label={t.careerTitle} value={title} onChangeText={setTitle} />
        <Field label={t.description} multiline value={description} onChangeText={setDescription} />
        {(['must', 'should', 'can'] as Level[]).map((level) => (
          <Labelled key={level} label={t[level]} hint={t.pickSubjects}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
              {SUBJECTS.filter((s) => !picked[s] || picked[s] === level).map((s) => <Chip key={s} label={s} selected={picked[s] === level} onPress={() => toggle(s, level)} />)}
            </View>
          </Labelled>
        ))}
        <Field label={t.notes} multiline value={notes} onChangeText={setNotes} />
        <Button label={t.submit} onPress={submit} />
      </Card>
    </Page>
  );
}
