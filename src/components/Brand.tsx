import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { LANG_NAMES, useI18n } from '@/lib/i18n';
import { useDisplayFace, useTheme } from '@/theme/ThemeProvider';
import { display, space, TAP } from '@/theme/tokens';
import { LogoMark } from './LogoMark';
import { PressableScale } from './PressableScale';
import { Sheet, SheetOption } from './Sheet';
import { Txt } from './ui';

export function Brand({ compact = false }: { compact?: boolean }) {
  const { t } = useI18n();
  const face = useDisplayFace();
  return (
    <View style={styles.row}>
      <LogoMark size={compact ? 32 : 40} />
      <Txt style={[display.brand, compact && { fontSize: 20 }, face]}>{t.nav.brand}</Txt>
    </View>
  );
}

export function LanguageButton() {
  const { lang, setLang, t } = useI18n();
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={t.about.language}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(true)}
        style={styles.language}
      >
        <Ionicons name="globe-outline" size={18} color={colors.text} />
        <Txt weight="semibold" size="small">{lang === 'en' ? 'EN' : 'BM'}</Txt>
        <Ionicons name="chevron-down" size={14} color={colors.text} />
      </PressableScale>
      <Sheet title={t.about.language} visible={open} onClose={() => setOpen(false)}>
        {(['en', 'ms'] as const).map((code) => (
          <SheetOption key={code} label={LANG_NAMES[code]} selected={code === lang}
            onPress={() => { setLang(code); setOpen(false); }} />
        ))}
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  language: { minHeight: TAP, flexDirection: 'row', alignItems: 'center', gap: space.xs },
});
