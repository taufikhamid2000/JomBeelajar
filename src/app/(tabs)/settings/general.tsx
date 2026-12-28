import React from 'react';
import { Choice } from '@/components/settings/parts';
import { SettingsPage } from '@/components/SettingsPage';
import { SectionLabel } from '@/components/ui';
import { LANG_NAMES, useI18n, type Lang } from '@/lib/i18n';
import { useTheme, type ThemeMode } from '@/theme/ThemeProvider';

export default function GeneralSettings() {
  const { t, lang, setLang } = useI18n();
  const ts = t.settings;
  const { mode, setMode } = useTheme();
  return (
    <SettingsPage title={ts.groupGeneral}>
      <SectionLabel>{ts.theme}</SectionLabel>
      <Choice<ThemeMode> options={[['system', ts.themeSystem], ['light', ts.themeLight], ['dark', ts.themeDark]]} value={mode} onChange={setMode} />
      <SectionLabel>{ts.language}</SectionLabel>
      <Choice<Lang> options={(Object.keys(LANG_NAMES) as Lang[]).map((l) => [l, LANG_NAMES[l]])} value={lang} onChange={setLang} />
    </SettingsPage>
  );
}
