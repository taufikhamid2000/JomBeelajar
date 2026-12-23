import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Comments } from '@/components/Comments';
import { Page } from '@/components/Page';
import { PressableScale } from '@/components/PressableScale';
import { Banner, Button, Card, Field, Heading, Txt } from '@/components/ui';
import { useApi } from '@/lib/api';
import { careerPathways, subjectMapping, type CareerPathway } from '@/lib/content/careers';
import { useT } from '@/lib/i18n';
import type { Subject } from '@/lib/types';
import { useTheme } from '@/theme/ThemeProvider';
import { space, TAP } from '@/theme/tokens';

const ADVICE: Record<string, string> = {
  'software-engineer': 'Software engineering careers in Malaysia are growing quickly. Build practical coding skills through side projects alongside your SPM subjects, and look for university programmes with strong industry partnerships.',
  'medical-doctor': 'Medical education in Malaysia needs excellent results, especially in biology, chemistry and physics. Work on your communication skills too, and consider volunteering in healthcare.',
  'business-manager': 'Build analytical thinking through mathematics and communication through language subjects. Small business projects or internships add practical experience.',
};

export default function CareerScreen() {
  const { explore: t, nav } = useT();
  const { colors } = useTheme();
  const [q, setQ] = useState('');
  const [id, setId] = useState<string | null>(null);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const career = careerPathways.find((c) => c.id === id);
  const found = careerPathways.filter((c) => `${c.title} ${c.description}`.toLowerCase().includes(q.trim().toLowerCase()));
  const open = (next: string | null) => {
    setId(next);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };
  return (
    <Page title={nav.career} scrollRef={scroll}>
      {career ? <Details career={career} onBack={() => open(null)} /> : (
        <>
          <Txt tone="muted">{t.careerIntro}</Txt>
          <Field accessibilityLabel={t.searchCareers} placeholder={t.searchCareers} value={q} onChangeText={setQ} />
          {found.map((c) => (
            <Card key={c.id} accessibilityLabel={c.title} onPress={() => open(c.id)} style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View testID="career" style={{ flex: 1, gap: 2 }}>
                <Txt weight="bold">{c.title}</Txt>
                <Txt size="small" tone="muted">{c.description}</Txt>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textFaint} />
            </Card>
          ))}
          {found.length ? null : <Txt tone="muted">{t.noCareers}</Txt>}
          <Button label={t.seePathway} variant="outline" icon="school-outline" onPress={() => router.navigate('/education-pathway' as never)} />
          <Card>
            <Txt weight="bold">{t.contributeBody}</Txt>
            <Button label={t.contributeCareer} variant="outline" onPress={() => router.navigate('/career-guidance/contribute' as never)} />
          </Card>
        </>
      )}
    </Page>
  );
}

function Details({ career, onBack }: { career: CareerPathway; onBack: () => void }) {
  const { explore: t, common } = useT();
  const { colors } = useTheme();
  const subjects = useApi<Subject[]>('/api/subjects').data;
  const groups: [string, string[], string][] = [[t.must, career.mustLearnIds, colors.success], [t.should, career.shouldLearnIds, colors.accent], [t.can, career.canLearnIds, colors.textFaint]];
  return (
    <>
      <Button label={common.back} icon="chevron-back" variant="ghost" size="small" style={{ alignSelf: 'flex-start' }} onPress={onBack} />
      <Heading level={3}>{career.title}</Heading>
      <Txt tone="muted">{career.description}</Txt>
      <Banner tone="info"><Txt size="small">{t.spmNote}</Txt></Banner>
      {groups.map(([title, ids, color]) => (
        <Card key={title} style={{ gap: 0 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingBottom: space.sm }}>
            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color }} />
            <Heading level={4}>{title}</Heading>
          </View>
          {ids.filter((s) => subjectMapping[s]).map((s) => {
            const slug = subjects?.find((x) => x.id === s)?.slug;
            const { name, description } = subjectMapping[s];
            return (
              <PressableScale key={s} accessibilityRole="link" accessibilityLabel={t.openSubject(name)} disabled={!slug} scaleTo={0.99} onPress={() => router.navigate(`/quiz/${slug}/chapters` as never)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: TAP }}>
                <View style={{ flex: 1 }}>
                  <Txt weight="semibold">{name}</Txt>
                  {description ? <Txt size="small" tone="muted">{description}</Txt> : null}
                </View>
                {slug ? <Ionicons name="chevron-forward" size={18} color={colors.textFaint} /> : null}
              </PressableScale>
            );
          })}
        </Card>
      ))}
      {ADVICE[career.id] ? <Card><Heading level={4}>{t.advice}</Heading><Txt>{ADVICE[career.id]}</Txt></Card> : null}
      <Button label={t.startLearning} icon="book-outline" onPress={() => router.navigate('/dashboard' as never)} />
      <Button label={t.seePathway} variant="outline" icon="school-outline" onPress={() => router.navigate('/education-pathway' as never)} />
      <Comments key={career.id} kind="career" about={career.id} />
    </>
  );
}
