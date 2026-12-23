import Head from 'expo-router/head';
import React from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Header } from '@/components/Header';
import { Screen } from '@/components/Screen';
import { Banner, Card, Divider, Heading, Txt } from '@/components/ui';
import { ENDPOINTS } from '@/lib/content/endpoints';
import { useT } from '@/lib/i18n';
import { useLayout } from '@/theme/layout';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { SITE_NAME, SITE_URL } from './site';

const mono = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'ui-monospace, SFMono-Regular, Menlo, monospace' });

function Code({ children }: { children: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ backgroundColor: colors.fill, borderRadius: radius.md, padding: space.md }}>
      <Txt size="small" style={{ fontFamily: mono }} selectable>
        {children}
      </Txt>
    </View>
  );
}

export function ApiDocsPage() {
  const t = useT();
  const d = t.apiDocs;
  const { gutter } = useLayout();
  return (
    <Screen>
      <Head>
        <title>{`${d.title} · ${SITE_NAME}`}</title>
        <link rel="canonical" href={`${SITE_URL}/api-docs`} />
      </Head>
      <Header title={d.title} />
      <ScrollView contentContainerStyle={{ padding: gutter, paddingBottom: space.xxxl, gap: space.xl }}>
        <Txt>{d.intro}</Txt>
        <Banner tone="info">
          <Txt weight="bold">{d.noticeTitle}</Txt>
          <Txt size="small">{d.notice}</Txt>
        </Banner>
        <View style={{ gap: space.sm }}>
          <Heading level={3}>{d.authenticatingTitle}</Heading>
          <Txt>{d.authenticatingBody}</Txt>
          <Code>{`curl -H "Authorization: Bearer jb_..." ${SITE_URL}/api/v1/subjects`}</Code>
        </View>
        {ENDPOINTS.map(({ tag, live, list }) => (
          <View key={tag} style={{ gap: space.sm }}>
            <Heading level={4}>{tag}</Heading>
            <Card>
              {list.map(([method, path, description], i) => {
                return (
                  <View key={method + path} style={{ gap: space.sm }}>
                    {i > 0 ? <Divider /> : null}
                    <View style={styles.row}>
                      <Txt size="small" weight="bold" tone={method === 'DELETE' ? 'danger' : 'primary'} style={{ fontFamily: mono }}>
                        {method}
                      </Txt>
                      <Txt size="small" weight="semibold" style={{ fontFamily: mono, flex: 1 }} selectable>
                        {path}
                      </Txt>
                      <Txt size="xsmall" weight="bold" tone={live ? 'success' : 'faint'}>
                        {live ? d.live : d.planned}
                      </Txt>
                    </View>
                    <Txt size="small" tone="muted">
                      {description}
                    </Txt>
                  </View>
                );
              })}
            </Card>
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', gap: space.sm } });
