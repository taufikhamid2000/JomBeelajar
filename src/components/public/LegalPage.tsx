import Head from 'expo-router/head';
import React from 'react';
import { ScrollView } from 'react-native';
import { Header } from '@/components/Header';
import { Screen } from '@/components/Screen';
import { Heading, Txt } from '@/components/ui';
import { privacy, terms } from '@/lib/content/legal';
import { useLayout } from '@/theme/layout';
import { space } from '@/theme/tokens';
import { SITE_NAME, SITE_URL } from './site';

const PAGES = { privacy: ['Privacy Policy', privacy], terms: ['Terms of Service', terms] } as const;

export function LegalPage({ page }: { page: keyof typeof PAGES }) {
  const [title, blocks] = PAGES[page];
  const { gutter } = useLayout();
  return (
    <Screen>
      <Head>
        <title>{`${title} · ${SITE_NAME}`}</title>
        <link rel="canonical" href={`${SITE_URL}/${page}`} />
      </Head>
      <Header title={title} />
      <ScrollView contentContainerStyle={{ padding: gutter, paddingBottom: space.xxxl, gap: space.md }}>
        {blocks.map(([kind, text]) =>
          kind === 'h2' || kind === 'h3' ? <Heading key={text} level={kind === 'h2' ? 3 : 4}>{text}</Heading> : <Txt key={text} tone="muted">{kind === 'li' ? `• ${text}` : text}</Txt>,
        )}
      </ScrollView>
    </Screen>
  );
}
