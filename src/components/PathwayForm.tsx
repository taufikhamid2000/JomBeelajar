import React, { useState } from 'react';
import { Labelled } from '@/components/fields';
import { Choice } from '@/components/settings/parts';
import { Banner, Button, Card, Field, Heading, Txt } from '@/components/ui';
import { useT } from '@/lib/i18n';
import { toast } from '@/lib/toast';

const GROUPS = ['preUniversity', 'bachelor', 'advanced', 'certifications'] as const;
type GroupId = (typeof GROUPS)[number];
type Option = { name: string; description: string; duration: string; institutions: string; advantages: string; challenges: string; requirements: string };
const blank: Option = { name: '', description: '', duration: '', institutions: '', advantages: '', challenges: '', requirements: '' };
const LISTS = ['institutions', 'advantages', 'challenges', 'requirements'] as const;

export function PathwayForm({ onClose }: { onClose: () => void }) {
  const { explore: t, common } = useT();
  const [form, setForm] = useState({ career: '', description: '', outlook: '', min: '', max: '', notes: '' });
  const [demand, setDemand] = useState('medium');
  const [options, setOptions] = useState<Record<GroupId, Option[]>>({ preUniversity: [], bachelor: [], advanced: [], certifications: [] });
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));
  const edit = (g: GroupId, at: number, patch: Partial<Option>) => setOptions((o) => ({ ...o, [g]: o[g].map((x, i) => (i === at ? { ...x, ...patch } : x)) }));
  const submit = () => {
    if (!form.career.trim() || !form.description.trim()) return toast.error(t.needBasics);
    if (![options.preUniversity, options.bachelor].every((list) => list.some((o) => o.name.trim()))) return toast.error(t.needOptions);
    if (Number(form.max) > 0 && Number(form.min) > Number(form.max)) return toast.error(t.needSalary);
    toast.info(t.demoDone);
  };
  return (
    <>
      <Banner tone="info"><Txt size="small">{t.demoNotice}</Txt></Banner>
      <Card>
        <Field label={t.careerTitle} value={form.career} onChangeText={set('career')} />
        <Field label={t.description} multiline value={form.description} onChangeText={set('description')} />
        <Labelled label={t.marketDemand}><Choice options={['high', 'medium', 'low'].map((d): [string, string] => [d, t.demand[d]])} value={demand} onChange={setDemand} /></Labelled>
        <Field label={t.outlook} value={form.outlook} onChangeText={set('outlook')} />
        <Field label={t.minSalary} inputMode="numeric" value={form.min} onChangeText={set('min')} />
        <Field label={t.maxSalary} inputMode="numeric" value={form.max} onChangeText={set('max')} />
      </Card>
      {GROUPS.map((g) => (
        <Card key={g}>
          <Heading level={4}>{t.groups[g]}</Heading>
          {options[g].map((o, i) => (
            <React.Fragment key={i}>
              <Field label={t.optionName} value={o.name} onChangeText={(name) => edit(g, i, { name })} />
              <Field label={t.description} value={o.description} onChangeText={(description) => edit(g, i, { description })} />
              <Field label={t.duration} value={o.duration} onChangeText={(duration) => edit(g, i, { duration })} />
              {LISTS.map((k) => <Field key={k} label={t[k]} hint={t.onePerLine} multiline style={{ minHeight: 72 }} value={o[k]} onChangeText={(v) => edit(g, i, { [k]: v })} />)}
              <Button label={t.remove} variant="ghost" size="small" icon="trash-outline" onPress={() => setOptions((all) => ({ ...all, [g]: all[g].filter((_, j) => j !== i) }))} />
            </React.Fragment>
          ))}
          <Button label={t.addOption} icon="add" variant="outline" size="small" onPress={() => setOptions((all) => ({ ...all, [g]: [...all[g], blank] }))} />
        </Card>
      ))}
      <Card>
        <Field label={t.notes} multiline value={form.notes} onChangeText={set('notes')} />
        <Button label={t.submit} onPress={submit} />
        <Button label={common.cancel} variant="outline" onPress={onClose} />
      </Card>
    </>
  );
}
