import {
  GOOGLE_IOS_CLIENT_ID,
  GOOGLE_SCOPES,
  GOOGLE_WEB_CLIENT_ID,
} from '../config/google';
import { GoogleUser } from '../types/finance';

type GoogleSigninModule = typeof import('@react-native-google-signin/google-signin');

/**
 * Modul native tidak ada di Expo Go. Dimuat dengan aman supaya aplikasi tetap
 * bisa berjalan dalam mode lokal; login Google butuh development build.
 */
let GS: GoogleSigninModule | null = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  GS = require('@react-native-google-signin/google-signin');
} catch {
  GS = null;
}

let configured = false;

export type SignInResult =
  | { ok: true; user: GoogleUser }
  | { ok: false; cancelled?: boolean; message: string };

function toUser(u: {
  id: string;
  name: string | null;
  email: string;
  photo: string | null;
}): GoogleUser {
  return { id: u.id, name: u.name, email: u.email, photo: u.photo };
}

export const authService = {
  /** false di Expo Go atau jika Client ID belum diisi. */
  get isAvailable(): boolean {
    return GS !== null;
  },

  get missingConfig(): boolean {
    return !GOOGLE_WEB_CLIENT_ID;
  },

  configure(): void {
    if (!GS || configured) return;
    GS.GoogleSignin.configure({
      webClientId: GOOGLE_WEB_CLIENT_ID || undefined,
      iosClientId: GOOGLE_IOS_CLIENT_ID || undefined,
      scopes: GOOGLE_SCOPES,
    });
    configured = true;
  },

  /** Pulihkan sesi tanpa interaksi (dipanggil saat aplikasi dibuka). */
  async restore(): Promise<GoogleUser | null> {
    if (!GS) return null;
    this.configure();
    try {
      const res = await GS.GoogleSignin.signInSilently();
      return res.type === 'success' ? toUser(res.data.user) : null;
    } catch {
      return null;
    }
  },

  async signIn(): Promise<SignInResult> {
    if (!GS) {
      return {
        ok: false,
        message:
          'Login Google tidak tersedia di Expo Go. Gunakan development build (eas build --profile development).',
      };
    }
    if (!GOOGLE_WEB_CLIENT_ID) {
      return {
        ok: false,
        message: 'EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID belum diisi di file .env.',
      };
    }
    this.configure();
    try {
      await GS.GoogleSignin.hasPlayServices({
        showPlayServicesUpdateDialog: true,
      });
      const res = await GS.GoogleSignin.signIn();
      if (res.type === 'success') return { ok: true, user: toUser(res.data.user) };
      return { ok: false, cancelled: true, message: 'Login dibatalkan.' };
    } catch (e) {
      if (GS.isErrorWithCode(e)) {
        if (e.code === GS.statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
          return { ok: false, message: 'Google Play Services tidak tersedia.' };
        }
        if (e.code === GS.statusCodes.IN_PROGRESS) {
          return { ok: false, message: 'Proses login masih berjalan.' };
        }
      }
      return {
        ok: false,
        message: e instanceof Error ? e.message : 'Login Google gagal.',
      };
    }
  },

  async signOut(): Promise<void> {
    if (!GS) return;
    try {
      await GS.GoogleSignin.signOut();
    } catch {
      /* abaikan */
    }
  },

  /** Access token segar; library yang mengurus refresh di balik layar. */
  async getAccessToken(): Promise<string> {
    if (!GS) throw new Error('Login Google tidak tersedia.');
    this.configure();
    const { accessToken } = await GS.GoogleSignin.getTokens();
    return accessToken;
  },

  /** Dipanggil saat API membalas 401 supaya token cache dibuang. */
  async invalidateToken(token: string): Promise<void> {
    if (!GS) return;
    try {
      await GS.GoogleSignin.clearCachedAccessToken(token);
    } catch {
      /* abaikan */
    }
  },
};
