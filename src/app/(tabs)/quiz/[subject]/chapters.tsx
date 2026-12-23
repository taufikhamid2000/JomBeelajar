import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Linking, View } from 'react-native';
import { Loaded } from '@/components/Loaded';
import { Page } from '@/components/Page';
import { PressableScale } from '@/components/PressableScale';
import { Button, Card, Divider, EmptyState, Heading, Txt } from '@/components/ui';
import { useApi } from '@/lib/api';
import { useT } from '@/lib/i18n';
import type { Chapter, Subject } from '@/lib/types';
import { useTheme } from '@/theme/ThemeProvider';
import { space, TAP } from '@/theme/tokens';

export default function ChaptersScreen() {
  const { subject } = useLocalSearchParams<{ subject: string }>();
  return <Chapters key={subject} slug={subject} />;
}

export const chatGpt = (prompt: string) => Linking.openURL(`https://chatgpt.com/?prompt=${encodeURIComponent(prompt)}`);

function Chapters({ slug }: { slug: string }) {
  const { learn: t, nav } = useT();
  const q = useApi<{ subject: Subject; chapters: Chapter[] }>(`/api/subjects/${encodeURIComponent(slug)}/chapters-with-topics`);
  return (
    <Page title={q.data?.subject.name ?? nav.learn} back="/dashboard">
      <Loaded query={q} count={5}>
        {({ subject, chapters }) => (
          <>
            <Txt tone="muted">{t.chaptersIntro}</Txt>
            <Button label={t.chatgpt} icon="open-outline" variant="outline" onPress={() => chatGpt(`Generate a quiz for the subject '${subject.name}' based on the KSSM syllabus.`)} style={{ alignSelf: 'flex-start' }} />
            {chapters.length ? [...new Set(chapters.map((c) => c.form))].sort((a, b) => a - b).map((form) => (
              <View key={form} style={{ gap: space.md }}>
                <Heading level={4}>{t.form(form)}</Heading>
                {chapters.filter((c) => c.form === form).map((c) => <ChapterCard key={c.id} chapter={c} slug={slug} />)}
              </View>
            )) : <EmptyState icon="book-outline" title={t.noChapters} body={t.noChaptersBody} />}
          </>
        )}
      </Loaded>
    </Page>
  );
}

function ChapterCard({ chapter, slug }: { chapter: Chapter; slug: string }) {
  const { learn: t } = useT();
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const topics = chapter.topics ?? [];
  return (
    <Card style={{ gap: 0, paddingVertical: space.sm }}>
      <PressableScale accessibilityRole="button" accessibilityLabel={`${chapter.name}, ${t.topicCount(topics.length)}`} accessibilityState={{ expanded: open }} scaleTo={0.99} onPress={() => setOpen(!open)}
        style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: TAP }}>
        <View testID="chapter" style={{ flex: 1 }}>
          <Txt weight="bold">{chapter.name}</Txt>
          <Txt size="small" tone="muted">{t.topicCount(topics.length)}</Txt>
        </View>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={20} color={colors.textMuted} />
      </PressableScale>
      {open && !topics.length ? <Txt size="small" tone="muted" style={{ paddingVertical: space.md }}>{t.noTopics}</Txt> : null}
      {open ? topics.map((topic) => (
        <View key={topic.id}>
          <Divider />
          <PressableScale accessibilityRole="link" accessibilityLabel={topic.name} scaleTo={0.99} onPress={() => router.navigate(`/quiz/${slug}/${topic.id}` as never)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: TAP, paddingVertical: space.md }}>
            <View testID="topic" style={{ flex: 1, gap: 2 }}>
              <Txt weight="semibold">{topic.name}</Txt>
              {topic.description ? <Txt size="small" tone="muted" numberOfLines={2}>{topic.description}</Txt> : null}
              <Txt size="xsmall" tone="muted">{[topic.difficulty_level ? t.difficulty(topic.difficulty_level) : null, topic.time_estimate_minutes ? t.minutes(topic.time_estimate_minutes) : null].filter(Boolean).join(' · ')}</Txt>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textFaint} />
          </PressableScale>
        </View>
      )) : null}
    </Card>
  );
}
