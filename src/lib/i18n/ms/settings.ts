import type { settings as en } from '../en/settings';

export const settings: typeof en = {
  groupGeneral: 'Umum',
  groupAccount: 'Akaun',
  theme: 'Tema',
  themeSystem: 'Sistem',
  themeLight: 'Cerah',
  themeDark: 'Gelap',
  language: 'Bahasa',
  signedInAs: (email) => `Log masuk sebagai ${email}`,
  signedOut: 'Anda melayari tanpa akaun.',
  demoAccount: 'Anda menggunakan demo. Daftar untuk menyimpan kemajuan anda.',
  manageJomId: 'Urus Jom ID anda',
  version: 'Versi',
};
