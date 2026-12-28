import type { errors as en } from '../en/errors';

export const errors: typeof en = {
  name: 'Gunakan sekurang-kurangnya 2 aksara.',
  email: 'Masukkan e-mel yang sah.',
  password: 'Gunakan sekurang-kurangnya 8 aksara, dengan huruf dan nombor.',
  signedOut: 'Sila log masuk semula.',
  generic: 'Ada masalah. Sila cuba lagi.',
  loadTitle: 'Tidak dapat dimuatkan',
  loadBody: 'Semak sambungan anda, kemudian cuba lagi.',
  slow: 'Masih memuatkan. Ini mengambil masa lebih lama daripada biasa.',
  retry: 'Cuba lagi',
  notFound: 'Tidak dijumpai',
  notFoundBody: 'Mungkin sudah dipindahkan atau dibuang.',
  goHome: 'Pergi ke kursus',
};
