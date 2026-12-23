import { Ionicons } from '@expo/vector-icons';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Image, Linking, Platform, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { KeyboardScroll } from '@/components/Keyboard';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Heading, Button, Divider, Field, FadeIn, Txt } from '@/components/ui';
import { Brand, LanguageButton } from '@/components/Brand';
import { useAuth } from '@/lib/auth';
import { useT } from '@/lib/i18n';
import { JOM_ID_FORGOT_URL, jomIdContinueHref, jomIdSignupHref, safePostLoginPath } from '@/lib/jomId';
import { checkSignup, type Errors } from '@/lib/forms';
import { isConfigured, PORTFOLIO_URL } from '@/lib/supabase';
import { useTheme } from '@/theme/ThemeProvider';
import { display, elevation, radius, space, SPLIT, TAP } from '@/theme/tokens';

function Signature({ color }: { color: string }) {
  const t = useT();
  return (
    <Txt size="xsmall" style={{ color, opacity: 0.75 }}>
      {t.auth.signature}{' '}
      <Txt
        size="xsmall"
        accessibilityRole="link"
        style={{ color, textDecorationLine: 'underline' }}
        onPress={() => Linking.openURL(PORTFOLIO_URL)}
      >
        Muhammad Taufik →
      </Txt>
    </Txt>
  );
}

export default function AuthScreen() {
  const { colors } = useTheme();
  const { session, signIn, signUp, signInDemo } = useAuth();
  const t = useT();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const wide = width >= SPLIT;
  const { mode: initialMode, redirect } = useLocalSearchParams<{ mode?: string; redirect?: string }>();
  const returnTo = safePostLoginPath(redirect);
  // Web only: the session cookie is shared with the other Jom apps, so Jom ID can hand you back signed in.
  const onWeb = Platform.OS === 'web' && typeof window !== 'undefined';

  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode === 'signup' ? 'signup' : 'signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [invalid, setInvalid] = useState<Errors<'fullName' | 'email' | 'password'>>({});
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState<'form' | 'demo' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    setNotice(null);
    const signingUp = mode === 'signup';
    if (!signingUp && (!email.trim() || !password)) return setError(t.auth.needBoth);
    const problems = signingUp ? checkSignup({ fullName, email, password }) : {};
    setInvalid(problems);
    if (Object.keys(problems).length) return;
    setBusy('form');
    const err = mode === 'signin' ? await signIn(email, password) : await signUp(email, password, fullName);
    setBusy(null);
    if (err?.startsWith('notice:')) setNotice(t.auth.confirmEmail);
    else if (err) setError(err.includes('Invalid login credentials') ? t.auth.invalid : err.includes('Email not confirmed') ? t.auth.notConfirmed : signingUp ? err : t.auth.failed);
  };

  const demo = async () => {
    setError(null);
    setBusy('demo');
    const err = await signInDemo();
    setBusy(null);
    if (err) setError(t.auth.demoFailed);
  };

  const sceneWidth = width * 0.84;
  // Covers a finished sign-in and anyone who opens this page already signed in.
  if (session) return <Redirect href={returnTo as never} />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.sky }}>
      <View style={[styles.nav, { paddingTop: insets.top + space.sm }]}>
        <Pressable accessibilityRole="link" accessibilityLabel={t.common.back}
          style={[styles.row, { minHeight: TAP }]} onPress={() => router.canGoBack() ? router.back() : router.replace('/about')}>
          <Ionicons name="arrow-back" size={20} color={colors.text} />
          <Brand compact={!wide} />
        </Pressable>
        <LanguageButton />
      </View>
      <View style={{ flex: 1, flexDirection: 'row' }}>
        {wide && (
          <View style={[styles.panel, { paddingHorizontal: width * 0.055 }]}>
            <Heading level={1} style={display.title}>{t.auth.tagline}</Heading>
            {height > 740 && <Txt tone="muted" size="large">{t.about.subtitle}</Txt>}
            <Image accessible={false} source={require('../../../assets/kuala-lumpur.png')}
              style={{ position: 'absolute', bottom: 0, right: 0, width: sceneWidth, height: Math.min(height * 0.55, sceneWidth * 0.45) }}
              resizeMode="stretch" />
          </View>
        )}
        <View style={{ flex: 1 }}>
          <KeyboardScroll
            contentContainerStyle={[styles.formWrap, { paddingTop: space.lg, paddingBottom: insets.bottom + space.xl }]}
            keyboardShouldPersistTaps="handled"
          >
            <FadeIn style={[styles.card, { backgroundColor: colors.card }, elevation(colors, 'medium')]}>
              <Heading level={2} style={{ marginBottom: -space.sm }}>
                {mode === 'signin' ? t.auth.signIn : t.auth.createTitle}
              </Heading>
              <Txt size="small" tone="muted">
                {mode === 'signin' ? t.auth.signInSub : t.auth.signUpSub}
              </Txt>

              {!isConfigured ? (
                <Txt size="small" tone="danger" accessibilityRole="alert">
                  {t.auth.notConfigured}
                </Txt>
              ) : null}

              {mode === 'signup' ? <Field label={t.auth.fullName} value={fullName} onChangeText={setFullName} autoComplete="name" textContentType="name" error={invalid.fullName && t.errors[invalid.fullName]} /> : null}
              <Field
                label={t.auth.email}
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                autoComplete="email"
                keyboardType="email-address"
                textContentType="emailAddress"
                placeholder="you@example.com"
                error={invalid.email && t.errors[invalid.email]}
              />
              <Field
                label={t.auth.password}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!show}
                autoCapitalize="none"
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                textContentType={mode === 'signin' ? 'password' : 'newPassword'}
                onSubmitEditing={submit}
                error={(invalid.password && t.errors[invalid.password]) ?? error}
                right={
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={show ? t.auth.hidePassword : t.auth.showPassword}
                    onPress={() => setShow((s) => !s)}
                    style={{ width: TAP, height: TAP, alignItems: 'center', justifyContent: 'center' }}
                  >
                    <Ionicons name={show ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.textMuted} />
                  </Pressable>
                }
              />
              {mode === 'signin' ? (
                <Txt size="small" tone="primary" accessibilityRole="link" style={{ alignSelf: 'flex-end' }} onPress={() => Linking.openURL(JOM_ID_FORGOT_URL)}>
                  {t.auth.forgotPassword}
                </Txt>
              ) : null}
              {notice ? (
                <Txt size="small" tone="primary" accessibilityRole="alert">
                  {notice}
                </Txt>
              ) : null}

              <Button
                label={busy === 'form' ? (mode === 'signin' ? t.auth.signingIn : t.auth.creating) : mode === 'signin' ? t.auth.signIn : t.auth.create}
                onPress={submit}
                loading={busy === 'form'}
                disabled={busy === 'demo'}
              />

              <View style={styles.or}>
                <View style={{ flex: 1 }}>
                  <Divider />
                </View>
                <Txt size="small" tone="faint">
                  {t.auth.or}
                </Txt>
                <View style={{ flex: 1 }}>
                  <Divider />
                </View>
              </View>

              {onWeb ? (
                <Button
                  label={mode === 'signin' ? t.auth.continueWithJomId : t.auth.signUpWithJomId}
                  variant="outline"
                  icon="id-card-outline"
                  onPress={() => window.location.assign((mode === 'signin' ? jomIdContinueHref : jomIdSignupHref)(window.location.origin, returnTo))}
                  disabled={busy !== null}
                />
              ) : null}
              <Button
                label={busy === 'demo' ? t.auth.startingDemo : t.auth.demo}
                variant="outline"
                icon="flash-outline"
                onPress={demo}
                loading={busy === 'demo'}
                disabled={busy === 'form'}
              />

              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setMode((m) => (m === 'signin' ? 'signup' : 'signin'));
                  setError(null);
                  setInvalid({});
                  setNotice(null);
                }}
                style={{ minHeight: TAP, alignItems: 'center', justifyContent: 'center' }}
              >
                <Txt size="small" tone="muted">
                  {mode === 'signin' ? t.auth.noAccount : t.auth.haveAccount}
                  <Txt size="small" weight="semibold" tone="primary">
                    {mode === 'signin' ? t.auth.signUp : t.auth.signIn}
                  </Txt>
                </Txt>
              </Pressable>
            </FadeIn>
            <View style={{ marginTop: space.xl, alignItems: 'center', gap: space.sm }}>
              <Signature color={colors.textMuted} />
            </View>
          </KeyboardScroll>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.xl },
  panel: { width: '48%', paddingTop: '5%', gap: space.lg, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  formWrap: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.lg },
  card: { width: '100%', maxWidth: 440, borderRadius: radius.xl, padding: space.xl, gap: space.lg },
  or: { flexDirection: 'row', alignItems: 'center', gap: space.md },
});
