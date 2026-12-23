import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useRef, useState } from 'react';
import { Linking, ScrollView, View } from 'react-native';
import { Comments } from '@/components/Comments';
import { Page } from '@/components/Page';
import { PathwayForm } from '@/components/PathwayForm';
import { Group } from '@/components/settings/parts';
import { StatusPill } from '@/components/StatusPill';
import { Button, Card, Field, Heading, Txt } from '@/components/ui';
import { pathwayData, type EducationPathway } from '@/lib/content/pathways';
import { useI18n } from '@/lib/i18n';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

function useSalary() {
  const { t, locale } = useI18n();
  return (p: EducationPathway) => t.explore.salary(p.careerOutlook.salaryRange.min.toLocaleString(locale), p.careerOutlook.salaryRange.max.toLocaleString(locale));
}

export default function PathwayScreen() {
  const { explore: t, nav, common } = useI18n().t;
  const { colors } = useTheme();
  const salary = useSalary();
  const [q, setQ] = useState('');
  const [view, setView] = useState<string | null>(null);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const open = (next: string | null) => {
    setView(next);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };
  const pathway = pathwayData.find((p) => p.id === view);
  const found = pathwayData.filter((p) => `${p.career} ${p.description}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <Page title={nav.pathway} scrollRef={scroll}>
      {view ? <Button label={common.back} icon="chevron-back" variant="ghost" size="small" style={{ alignSelf: 'flex-start' }} onPress={() => open(null)} /> : null}
      {view === 'new' ? <PathwayForm onClose={() => open(null)} /> : pathway ? <Details pathway={pathway} /> : (
        <>
          <Txt tone="muted">{t.pathwayIntro}</Txt>
          <Field accessibilityLabel={t.searchPathways} placeholder={t.searchPathways} value={q} onChangeText={setQ} />
          {found.map((p) => (
            <Card key={p.id} accessibilityLabel={p.career} onPress={() => open(p.id)} style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View testID="pathway" style={{ flex: 1, gap: space.xs }}>
                <Txt weight="bold">{p.career}</Txt>
                <Txt size="small" tone="muted">{p.description}</Txt>
                <Txt size="small" weight="semibold">{salary(p)}</Txt>
                <StatusPill status={p.careerOutlook.demand} label={t.demand[p.careerOutlook.demand]} />
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textFaint} />
            </Card>
          ))}
          {found.length ? null : <Txt tone="muted">{t.noPathways}</Txt>}
          <Button label={t.seeCareer} variant="outline" icon="compass-outline" onPress={() => router.navigate('/career-guidance' as never)} />
          <Card>
            <Txt weight="bold">{t.contributeBody}</Txt>
            <Button label={t.contributePathway} variant="outline" onPress={() => open('new')} />
          </Card>
        </>
      )}
    </Page>
  );
}

function Points({ title, items }: { title: string; items?: string[] }) {
  if (!items?.length) return null;
  return (
    <View style={{ gap: space.xs }}>
      <Txt size="small" weight="bold">{title}</Txt>
      {items.map((x) => <Txt key={x} size="small" tone="muted">{`• ${x}`}</Txt>)}
    </View>
  );
}

function Details({ pathway: p }: { pathway: EducationPathway }) {
  const { explore: t } = useI18n().t;
  const salary = useSalary();
  return (
    <>
      <Heading level={3}>{p.career}</Heading>
      <Txt tone="muted">{p.description}</Txt>
      <Card>
        <StatusPill status={p.careerOutlook.demand} label={t.demand[p.careerOutlook.demand]} />
        <Txt weight="bold">{salary(p)}</Txt>
        <Txt size="small" tone="muted">{p.careerOutlook.growthOutlook}</Txt>
      </Card>
      {p.pathways.map((step) => (
        <View key={step.title} style={{ gap: space.md }}>
          <Heading level={4}>{`${step.title} (${step.duration})`}</Heading>
          <Txt size="small" tone="muted">{step.description}</Txt>
          {step.options.map((o) => (
            <Group key={o.name} title={o.name} icon="school-outline">
              <Txt>{o.description}</Txt>
              <Points title={t.institutions} items={o.institutions} />
              <Points title={t.advantages} items={o.advantages} />
              <Points title={t.challenges} items={o.challenges} />
              <Points title={t.requirements} items={o.requirements} />
              {o.link ? <Button label={t.learnMore} endIcon="open-outline" variant="outline" size="small" onPress={() => Linking.openURL(o.link!)} /> : null}
            </Group>
          ))}
        </View>
      ))}
      <Comments key={p.id} kind="pathway" about={p.id} />
    </>
  );
}
