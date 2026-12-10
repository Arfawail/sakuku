/**
 * Client ID Google OAuth. Isi lewat file .env (lihat .env.example).
 * Variabel berawalan EXPO_PUBLIC_ ikut tertanam di bundle saat build.
 * Client ID bukan rahasia, tetapi JANGAN menaruh client secret di aplikasi.
 */
export const GOOGLE_WEB_CLIENT_ID =
  process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? '';
export const GOOGLE_IOS_CLIENT_ID =
  process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ?? '';

/**
 * drive.file = hanya file yang dibuat oleh aplikasi ini. Scope ini cukup untuk
 * Sheets API v4 dan tidak termasuk scope "sensitif", jadi tidak perlu proses
 * verifikasi Google yang panjang. Aplikasi tidak bisa melihat file Drive lain.
 */
export const GOOGLE_SCOPES = ['https://www.googleapis.com/auth/drive.file'];

export const SPREADSHEET_TITLE = 'SakuKu Keuangan';

/** Jeda polling "realtime" (ms) saat aplikasi aktif. */
export const POLL_INTERVAL_MS = 10_000;
export const POLL_INTERVAL_ERROR_MS = 30_000;
