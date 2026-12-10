import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { GoogleUser } from '../types/finance';
import { authService } from '../services/authService';

type AuthStatus = 'loading' | 'signedOut' | 'signedIn';

interface AuthContextType {
  user: GoogleUser | null;
  status: AuthStatus;
  isBusy: boolean;
  error: string | null;
  /** Login Google bisa dipakai (bukan Expo Go). */
  available: boolean;
  signIn: () => Promise<boolean>;
  /** Hanya keluar dari Google. Pembersihan data lokal ada di FinanceContext. */
  signOut: () => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<GoogleUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      const restored = await authService.restore();
      if (!alive) return;
      setUser(restored);
      setStatus(restored ? 'signedIn' : 'signedOut');
    })();
    return () => {
      alive = false;
    };
  }, []);

  const signIn = useCallback(async () => {
    setIsBusy(true);
    setError(null);
    const res = await authService.signIn();
    setIsBusy(false);
    if (res.ok) {
      setUser(res.user);
      setStatus('signedIn');
      return true;
    }
    if (!res.cancelled) setError(res.message);
    return false;
  }, []);

  const signOut = useCallback(async () => {
    await authService.signOut();
    setUser(null);
    setStatus('signedOut');
  }, []);

  const clearError = useCallback(() => setError(null), []);

  const value = useMemo(
    () => ({
      user,
      status,
      isBusy,
      error,
      available: authService.isAvailable,
      signIn,
      signOut,
      clearError,
    }),
    [user, status, isBusy, error, signIn, signOut, clearError]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
