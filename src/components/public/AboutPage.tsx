import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import Head from 'expo-router/head';
import React, { useRef, useState } from 'react';
import { Image, Linking, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { Brand, LanguageButton } from '@/components/Brand';
import { PressableScale } from '@/components/PressableScale';
import { Sheet, SheetOption } from '@/components/Sheet';
import { Button, Divider, Heading, IconButton, Txt } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { isJomSharedCookieHost, jomIdContinueHref } from '@/lib/jomId';
import { usePublicWidth } from '@/theme/layout';
import { useDisplayFace, useTheme } from '@/theme/ThemeProvider';
import { display, ink, radius, space, SPLIT, SPREAD_WIDTH, TAP } from '@/theme/tokens';
import { SampleQuestion } from './SampleQuestion';
import { AUTHOR_NAME, AUTHOR_URL, SITE_URL } from './site';

const onWeb = Platform.OS === 'web' && typeof window !== 'undefined';

function go(href: string, standalone?: boolean) {
  if (standalone && onWeb) window.location.assign(href);
  else router.push(href as never);
}

const featureIcons = ['flash-outline', 'flame-outline', 'trophy-outline', 'compass-outline', 'school-outline', 'create-outline'] as const;
const featureTints = [1, 4, 2, 0, 3, 5];

export function AboutPage({ standalone }: { standalone?: boolean }) {
  const { t, lang, setLang } = useI18n();
  const a = t.about;
  const { colors } = useTheme();
  const { session } = useAuth();
  const insets = useSafeAreaInsets();
  const face = useDisplayFace();
  const width = usePublicWidth();
  const wide = width >= SPLIT;
  const compact = width < 390;
  const tight = wide && width < 1180;
  const spread = Math.min(SPREAD_WIDTH, width);
  const inset = wide ? spread * 0.075 : compact ? space.lg : space.xl;
  const sceneHeight = wide ? Math.max(560, spread * 0.45) : Math.min(480, width * 0.96);
  const sceneWidth = wide ? width : sceneHeight * 2.18;
  const fontSize = wide ? spread * 0.058 : Math.min(width * 0.12, 68);
  const headlineSize = lang === 'ms' ? fontSize * 0.84 : fontSize;
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const positions = useRef<Record<string, number>>({});
  const reduce = useReducedMotion();
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [menu, setMenu] = useState(false);
  const sections = [a.featuresTitle, a.howTitle, a.faqTitle];
  const jump = (key: string) => {
    setMenu(false);
    scroll.current?.scrollTo({ y: positions.current[key] ?? 0, animated: !reduce });
  };
  const signIn = () => {
    if (session) return go('/dashboard', standalone);
    if (onWeb && isJomSharedCookieHost(window.location.hostname)) window.location.assign(jomIdContinueHref(window.location.origin, '/dashboard'));
    else go('/auth', standalone);
  };
  // Guests can play, so nobody has to sign in first.
  const start = () => go('/dashboard', standalone);
  const startText = session ? a.openApp : a.start;
  const wrap = [styles.wrap, { paddingHorizontal: inset }];
  return (
    <View style={{ flex: 1, backgroundColor: colors.sky, paddingTop: insets.top }}>
      <Head>
        <title>{a.title}</title>
        <meta name="description" content={a.metaDescription} />
        <link rel="canonical" href={standalone ? SITE_URL : `${SITE_URL}/about`} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={`${SITE_URL}/about`} />
        <meta property="og:title" content={a.title} />
        <meta property="og:description" content={a.metaDescription} />
        <meta property="og:image" content={`${SITE_URL}/og.png`} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:image" content={`${SITE_URL}/og.png`} />
        <meta httpEquiv="content-language" content={lang} />
      </Head>
      <ScrollView ref={scroll} style={{ backgroundColor: colors.card }}>
        <View style={{ backgroundColor: colors.sky }}>
          <View style={[wrap, styles.nav, { paddingVertical: wide ? space.xl : space.sm }]}>
            <Brand compact={!wide} />
            {wide && (
              <View style={[styles.row, { gap: space.xxl }]}>
                {sections.map((label, i) => (
                  <PressableScale key={label} accessibilityRole="button" style={styles.link} onPress={() => jump(String(i))}>
                    <Txt weight="semibold">{label}</Txt>
                  </PressableScale>
                ))}
              </View>
            )}
            <View style={[styles.row, { gap: wide ? space.xl : space.md }]}>
              {width >= 410 && <LanguageButton />}
              <Button label={session ? t.nav.learn : t.auth.signIn} onPress={signIn}
                size={wide ? 'standard' : 'small'} style={[styles.pill, wide && { paddingHorizontal: space.xl }]} />
              {!wide && <IconButton label={a.menu} icon="menu-outline" onPress={() => setMenu(true)} />}
            </View>
          </View>
          <View style={{ overflow: 'hidden', minHeight: sceneHeight, justifyContent: 'center' }}>
            <View pointerEvents="box-none" style={[wrap, { zIndex: 1 }, wide ? { paddingBottom: sceneHeight * (tight ? 0.24 : 0.19), paddingTop: space.sm } : { paddingTop: space.xl }]}>
              <View style={{ width: wide ? '50%' : '100%', alignItems: wide ? 'flex-start' : 'center' }}>
                <View style={styles.row}>
                  <MalaysiaFlag />
                  <Txt weight="bold" tone="primary" style={display.label}>{a.eyebrow.toUpperCase()}</Txt>
                </View>
                <View style={{ marginTop: wide ? space.lg : space.md, alignItems: wide ? 'flex-start' : 'center' }}>
                  <Txt accessibilityRole="header" style={[face, {
                    fontSize: headlineSize, lineHeight: headlineSize * 1.1, letterSpacing: -headlineSize * 0.041,
                    textAlign: wide ? 'left' : 'center',
                  }]}>
                    {a.heading}
                  </Txt>
                  <View style={{ alignSelf: 'flex-end', marginRight: headlineSize * 0.74 }}>
                    <Svg width={headlineSize * 2.9} height={headlineSize * 0.21} viewBox="0 0 290 21" aria-hidden>
                      <Path fill={ink.sun} d="M3 15Q116 -10 272 10L287 14Q295 19 273 17Q139 5 7 21Q-3 20 3 15Z" />
                    </Svg>
                  </View>
                </View>
                <Txt tone="muted" size={wide || width > 440 ? 'large' : 'standard'} style={[
                  { maxWidth: wide ? Math.min(width * 0.348, 490) : 490, textAlign: wide ? 'left' : 'center', marginTop: wide ? space.lg : space.md },
                  wide && width >= 1200 && { fontSize: 20, lineHeight: 30 },
                ]}>{a.subtitle}</Txt>
                <View style={[styles.row, { gap: wide && !tight ? space.lg : space.sm, flexWrap: 'wrap', marginTop: wide && !tight ? space.xxl : space.xl, justifyContent: 'center' }]}>
                  <Button label={startText} onPress={start} endIcon="arrow-forward"
                    size={compact || width < 410 && lang === 'ms' ? 'small' : 'standard'} style={[styles.pill, styles.action, compact && { paddingHorizontal: space.sm }, wide && !tight && styles.bigAction]} />
                </View>
              </View>
            </View>
            <View pointerEvents="box-none" style={[styles.scene, { height: sceneHeight }, wide && styles.behind]}>
              <Image pointerEvents="none" accessible={false} source={require('../../../assets/kuala-lumpur.png')} resizeMode="stretch"
                style={{ position: 'absolute', width: sceneWidth, height: sceneHeight, left: wide ? 0 : width / 2 - sceneWidth * 0.716 }} />
              <View style={wide ? { left: width * 0.216 } : { paddingHorizontal: inset, width: '100%', alignItems: 'center' }}>
                <SampleQuestion />
              </View>
            </View>
          </View>
        </View>
        <View onLayout={(e) => { positions.current[0] = e.nativeEvent.layout.y; }}
          style={[wrap, styles.features, { paddingVertical: wide ? space.xxxl : space.xxl }]}>
          {featureIcons.map((icon, i) => {
            const tint = colors.tiles[featureTints[i]];
            return (
              <View key={icon} style={[
                { width: wide ? '33.3%' : width >= 540 ? '50%' : '100%', gap: space.md, flexDirection: 'row', alignItems: 'center' },
              ]}>
                <View style={[styles.tile, { backgroundColor: tint.bg }]}>
                  <Ionicons name={icon} size={26} color={tint.fg} />
                </View>
                <View style={{ flex: 1, gap: space.xs, paddingRight: wide ? space.xl : space.md }}>
                  <Txt weight="bold">{a.features[i]}</Txt>
                </View>
              </View>
            );
          })}
        </View>
        <View onLayout={(e) => { positions.current[1] = e.nativeEvent.layout.y; }} style={{ backgroundColor: colors.heroBg }}>
          <View style={[wrap, styles.section, wide && styles.split]}>
            <View style={{ gap: space.lg, flex: wide ? 0.85 : undefined, alignItems: 'flex-start' }}>
              <Heading level={2} style={wide && display.title}>{a.howTitle}</Heading>
              <Button label={startText} endIcon="arrow-forward" style={styles.pill} onPress={start} />
            </View>
            <View style={{ flex: wide ? 1 : undefined }}>
              {a.how.map(([title, body], i) => (
                <View key={title}>
                  {i > 0 && <Divider />}
                  <View style={styles.step}>
                    <Txt tone="primary" weight="bold" size="large">0{i + 1}</Txt>
                    <View style={{ flex: 1, gap: space.xs }}>
                      <Txt weight="bold" size="large">{title}</Txt>
                      <Txt tone="muted">{body}</Txt>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          </View>
        </View>
        <View style={[wrap, styles.section, wide && styles.split]}>
          <View style={{ flex: 1, gap: space.md }}>
            <Heading level={3}>{a.missionTitle}</Heading>
            <Txt tone="muted">{a.mission}</Txt>
            <Heading level={3}>{a.storyTitle}</Heading>
            <Txt tone="muted">{a.story}</Txt>
            <Heading level={3}>{a.whoTitle}</Heading>
            {a.who.map((x) => <Txt key={x} tone="muted">{`• ${x}`}</Txt>)}
            <Button label={a.research} variant="outline" icon="document-text-outline" style={[styles.pill, { alignSelf: 'flex-start' }]} onPress={() => Linking.openURL('/docs/JomBeelajar%20Research.pdf')} />
          </View>
          <View style={{ flex: 1, gap: space.md }}>
            <Heading level={3}>{a.roadmapTitle}</Heading>
            {a.roadmap.map(([title, body], i) => (
              <View key={title} style={[styles.row, { alignItems: 'flex-start' }]}>
                <Txt tone="primary" weight="bold">{i + 1}</Txt>
                <Txt style={{ flex: 1 }}><Txt weight="bold">{title}</Txt>{`: ${body}`}</Txt>
              </View>
            ))}
          </View>
        </View>
        <Divider />
        <View nativeID="faq" onLayout={(e) => { positions.current[2] = e.nativeEvent.layout.y; }} style={[wrap, styles.section, wide && styles.split]}>
          <View style={{ flex: wide ? 0.85 : undefined }}>
            <Heading level={2} style={wide && display.title}>{a.faqTitle}</Heading>
          </View>
          <View style={{ flex: wide ? 1 : undefined }}>
            {a.faq.map(({ q, a: answer }, i) => (
              <View key={q}>
                <PressableScale accessibilityRole="button" accessibilityState={{ expanded: openFaq === i }}
                  onPress={() => setOpenFaq(openFaq === i ? null : i)} style={styles.question}>
                  <Txt weight="semibold" style={{ flex: 1 }}>{q}</Txt>
                  <Ionicons name={openFaq === i ? 'remove' : 'add'} size={22} color={colors.primaryText} />
                </PressableScale>
                {openFaq === i && <Txt tone="muted" style={{ paddingBottom: space.lg }}>{answer}</Txt>}
                <Divider />
              </View>
            ))}
          </View>
        </View>
        <Divider />
        <View style={[wrap, styles.footer, { paddingBottom: insets.bottom + space.xl }]}>
          <Brand compact />
          {([['/privacy', t.nav.privacy], ['/terms', t.nav.terms], ['/api-docs', t.nav.apiDocs]] as const).map(([href, label]) => <Button key={href} label={label} variant="ghost" size="small" onPress={() => go(href, standalone)} />)}
          <Txt size="small" tone="muted" accessibilityRole="link" onPress={() => Linking.openURL(AUTHOR_URL)}>© {AUTHOR_NAME}</Txt>
          <IconButton label={t.nav.brand} icon="arrow-up" onPress={() => jump('top')} />
        </View>
      </ScrollView>
      <Sheet visible={menu} onClose={() => setMenu(false)} title={a.menu}>
        {width < 410 && (
          <SheetOption icon="globe-outline" label={lang === 'en' ? 'Bahasa Melayu' : 'English'}
            onPress={() => { setLang(lang === 'en' ? 'ms' : 'en'); setMenu(false); }} />
        )}
        {sections.map((label, i) => <SheetOption key={label} label={label} onPress={() => jump(String(i))} />)}
      </Sheet>
    </View>
  );
}

function MalaysiaFlag() {
  return (
    <Svg width={26} height={16} viewBox="0 0 26 16" aria-hidden>
      <Path fill="white" d="M0 0H26V16H0Z" />
      <Path stroke="#d62e38" strokeWidth={1.15} d="M0 .6H26M0 2.9H26M0 5.2H26M0 7.5H26M0 9.8H26M0 12.1H26M0 14.4H26" />
      <Path fill="#153b87" d="M0 0H13V9.2H0Z" />
      <Path fill="#ffdc45" d="M6.6 1.8a3.2 3.2 0 1 0 0 5.6a2.9 2.9 0 1 1 0-5.6M8.60 1.50L8.92 3.19L9.95 1.81L9.50 3.47L11.02 2.67L9.91 3.97L11.62 3.91L10.05 4.60L11.62 5.29L9.91 5.23L11.02 6.53L9.50 5.73L9.95 7.39L8.92 6.01L8.60 7.70L8.28 6.01L7.25 7.39L7.70 5.73L6.18 6.53L7.29 5.23L5.58 5.29L7.15 4.60L5.58 3.91L7.29 3.97L6.18 2.67L7.70 3.47L7.25 1.81L8.28 3.19Z" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%', maxWidth: SPREAD_WIDTH, alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  nav: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  link: { minHeight: TAP, justifyContent: 'center' },
  pill: { borderRadius: radius.pill },
  action: { minHeight: TAP },
  bigAction: { paddingHorizontal: space.xl, minHeight: TAP + space.sm },
  scene: { width: '100%', alignItems: 'center', justifyContent: 'center', marginTop: space.lg },
  behind: { position: 'absolute', bottom: 0, marginTop: 0 },
  features: { flexDirection: 'row', flexWrap: 'wrap', rowGap: space.xl },
  tile: { width: TAP, height: TAP, borderRadius: radius.panel, alignItems: 'center', justifyContent: 'center' },
  section: { paddingVertical: space.huge, gap: space.xl },
  split: { flexDirection: 'row', gap: space.huge },
  step: { flexDirection: 'row', gap: space.lg, paddingVertical: space.lg, alignItems: 'baseline' },
  question: { flexDirection: 'row', alignItems: 'center', gap: space.lg, minHeight: space.huge, paddingVertical: space.md },
  footer: { flexDirection: 'row', gap: space.md, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', paddingTop: space.xl },
});
