import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState } from 'react-native';
import { SyncStatus, Transaction } from '../types/finance';
import { DEFAULT_BUDGET, storageService } from '../services/storageService';
import {
  googleSheetService,
  SheetError,
  SheetInfo,
} from '../services/googleSheetService';
import { POLL_INTERVAL_ERROR_MS, POLL_INTERVAL_MS } from '../config/google';
import { useAuth } from './AuthContext';

interface FinanceContextType {
  transactions: Transaction[];
  monthlyBudget: number;
  syncStatus: SyncStatus;
  syncError: string | null;
  lastSyncedAt: number | null;
  spreadsheetId: string | null;
  /** Perubahan lokal yang belum terkirim ke Google Sheets. */
  pendingCount: number;
  addTransaction: (tx: Omit<Transaction, 'id' | 'synced'>) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  updateBudget: (newBudget: number) => Promise<void>;
  syncNow: () => Promise<void>;
  /** Keluar dari Google dan menghapus data akun dari perangkat ini. */
  signOutAndClear: () => Promise<void>;
}

const FinanceContext = createContext<FinanceContextType | undefined>(undefined);

const genId = () =>
  `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

const sortTx = (list: Transaction[]) =>
  [...list].sort((a, b) =>
    `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`)
  );

function friendlyError(e: unknown): string {
  if (e instanceof SheetError) {
    if (e.status === 401) return 'Sesi Google berakhir. Silakan masuk lagi.';
    if (e.status === 403) return `Akses ditolak oleh Google: ${e.message}`;
    if (e.status === 429) return 'Terlalu banyak permintaan ke Google. Mencoba lagi nanti.';
    return e.message;
  }
  if (e instanceof TypeError) {
    return 'Tidak ada koneksi internet. Data aman di perangkat dan akan dikirim saat online.';
  }
  return e instanceof Error ? e.message : 'Sinkronisasi gagal.';
}

export const FinanceProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { user, signOut: googleSignOut } = useAuth();

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [monthlyBudget, setMonthlyBudget] = useState<number>(DEFAULT_BUDGET);
  const [pendingDeletes, setPendingDeletes] = useState<string[]>([]);
  const [syncStatus, setSyncStatusState] = useState<SyncStatus>('local');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const [spreadsheetId, setSpreadsheetId] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  // Ref = sumber kebenaran untuk proses sinkron (yang berjalan async),
  // supaya tidak membaca state basi.
  const txRef = useRef<Transaction[]>([]);
  const budgetRef = useRef<number>(DEFAULT_BUDGET);
  const budgetDirtyRef = useRef(false);
  const pendingDelRef = useRef<string[]>([]);
  const sheetInfoRef = useRef<SheetInfo | null>(null);
  const userRef = useRef(user);
  const hydratedRef = useRef(false);
  const syncingRef = useRef(false);
  const againRef = useRef(false);
  const statusRef = useRef<SyncStatus>('local');

  userRef.current = user;

  const setSyncStatus = useCallback((s: SyncStatus) => {
    statusRef.current = s;
    setSyncStatusState(s);
  }, []);

  // ---------- helper commit: ref + state + storage ----------
  const commitTx = useCallback((next: Transaction[]) => {
    txRef.current = next;
    setTransactions(next);
    storageService.saveTransactions(next).catch(() => {});
  }, []);

  const commitBudget = useCallback((n: number) => {
    budgetRef.current = n;
    setMonthlyBudget(n);
    storageService.saveBudget(n).catch(() => {});
  }, []);

  const commitBudgetDirty = useCallback((dirty: boolean) => {
    budgetDirtyRef.current = dirty;
    storageService.saveBudgetDirty(dirty).catch(() => {});
  }, []);

  const commitPendingDel = useCallback((ids: string[]) => {
    pendingDelRef.current = ids;
    setPendingDeletes(ids);
    storageService.savePendingDeletes(ids).catch(() => {});
  }, []);

  // ---------- muat data lokal ----------
  useEffect(() => {
    (async () => {
      const [tx, budget, dirty, pend, sheetId, last] = await Promise.all([
        storageService.getTransactions(),
        storageService.getBudget(),
        storageService.getBudgetDirty(),
        storageService.getPendingDeletes(),
        storageService.getSheetId(),
        storageService.getLastSync(),
      ]);
      const clean = tx.map((t) => ({ ...t, id: String(t.id), amount: Number(t.amount) }));
      txRef.current = clean;
      setTransactions(sortTx(clean));
      budgetRef.current = budget;
      setMonthlyBudget(budget);
      budgetDirtyRef.current = dirty;
      pendingDelRef.current = pend;
      setPendingDeletes(pend);
      if (sheetId) setSpreadsheetId(sheetId);
      setLastSyncedAt(last);
      hydratedRef.current = true;
      setHydrated(true);
    })();
  }, []);

  // ---------- inti sinkronisasi dua arah ----------
  const runSync = useCallback(async () => {
    if (!userRef.current) return;
    setSyncStatus('syncing');

    try {
      let info = sheetInfoRef.current;
      if (!info) {
        const cached = await storageService.getSheetId();
        info = await googleSheetService.connect(cached, budgetRef.current);
        sheetInfoRef.current = info;
        setSpreadsheetId(info.spreadsheetId);
        await storageService.saveSheetId(info.spreadsheetId);
      }

      const remote = await googleSheetService.fetchAll(info.spreadsheetId);

      // 1) Hapus di sheet apa yang dihapus lokal
      const delSnapshot = new Set(pendingDelRef.current);
      const rowsToDelete = remote.transactions
        .filter((t) => delSnapshot.has(t.id))
        .map((t) => t.row);
      await googleSheetService.deleteRows(info, rowsToDelete);
      const remoteTx = remote.transactions.filter((t) => !delSnapshot.has(t.id));

      // 2) Kirim transaksi lokal yang belum ada di sheet
      const remoteIds = new Set(remoteTx.map((t) => t.id));
      const toPush = txRef.current.filter(
        (t) => !t.synced && !remoteIds.has(t.id) && !delSnapshot.has(t.id)
      );
      await googleSheetService.appendTransactions(info.spreadsheetId, toPush);

      // 3) Anggaran: lokal menang jika baru diubah, selain itu ikut sheet
      let pushedBudget: number | null = null;
      if (budgetDirtyRef.current) {
        pushedBudget = budgetRef.current;
        await googleSheetService.updateBudget(info.spreadsheetId, pushedBudget);
      }

      // 4) Gabungkan hasil. Perubahan lokal yang terjadi SELAMA sinkron dipertahankan.
      const merged = new Map<string, Transaction>();
      remoteTx.forEach(({ row: _row, ...t }) => merged.set(t.id, { ...t, synced: true }));
      toPush.forEach((t) => merged.set(t.id, { ...t, synced: true }));
      txRef.current.forEach((t) => {
        if (!t.synced && !merged.has(t.id)) merged.set(t.id, t);
      });
      pendingDelRef.current.forEach((id) => merged.delete(id));
      commitTx(sortTx([...merged.values()]));

      commitPendingDel(pendingDelRef.current.filter((id) => !delSnapshot.has(id)));

      if (pushedBudget !== null) {
        if (budgetRef.current === pushedBudget) commitBudgetDirty(false);
      } else if (remote.budget !== null && !budgetDirtyRef.current) {
        commitBudget(remote.budget);
      }

      const now = Date.now();
      setLastSyncedAt(now);
      storageService.saveLastSync(now).catch(() => {});
      setSyncError(null);
      setSyncStatus('connected');
    } catch (e) {
      if (e instanceof SheetError && e.status === 404) {
        // Spreadsheet hilang: cari/buat ulang pada putaran berikutnya.
        sheetInfoRef.current = null;
        await storageService.saveSheetId(null);
        againRef.current = true;
      }
      setSyncError(friendlyError(e));
      setSyncStatus('error');
    }
  }, [commitBudget, commitBudgetDirty, commitPendingDel, commitTx, setSyncStatus]);

  const requestSync = useCallback(async () => {
    if (!userRef.current || !hydratedRef.current) return;
    if (syncingRef.current) {
      againRef.current = true;
      return;
    }
    syncingRef.current = true;
    try {
      let attempts = 0;
      do {
        againRef.current = false;
        await runSync();
      } while (againRef.current && ++attempts < 3);
    } finally {
      syncingRef.current = false;
    }
  }, [runSync]);

  // ---------- pemicu sinkron: login, polling "realtime", app kembali aktif ----------
  useEffect(() => {
    if (!hydrated) return;
    if (!user) {
      sheetInfoRef.current = null;
      setSyncError(null);
      setSyncStatus('local');
      return;
    }
    requestSync();

    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const schedule = () => {
      const delay =
        statusRef.current === 'error' ? POLL_INTERVAL_ERROR_MS : POLL_INTERVAL_MS;
      timer = setTimeout(async () => {
        if (AppState.currentState === 'active') await requestSync();
        if (!stopped) schedule();
      }, delay);
    };
    schedule();

    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') requestSync();
    });

    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
      sub.remove();
    };
  }, [hydrated, user, requestSync, setSyncStatus]);

  // ---------- aksi pengguna (optimistic: lokal dulu, sheet menyusul) ----------
  const addTransaction = useCallback(
    async (input: Omit<Transaction, 'id' | 'synced'>) => {
      const tx: Transaction = { ...input, id: genId(), synced: false };
      commitTx(sortTx([tx, ...txRef.current]));
      requestSync();
    },
    [commitTx, requestSync]
  );

  const deleteTransaction = useCallback(
    async (id: string) => {
      commitTx(txRef.current.filter((t) => t.id !== id));
      // Selalu catat saat login: transaksi bisa saja sedang terkirim ke sheet.
      if (userRef.current && !pendingDelRef.current.includes(id)) {
        commitPendingDel([...pendingDelRef.current, id]);
      }
      requestSync();
    },
    [commitPendingDel, commitTx, requestSync]
  );

  const updateBudget = useCallback(
    async (n: number) => {
      commitBudget(n);
      if (userRef.current) commitBudgetDirty(true);
      requestSync();
    },
    [commitBudget, commitBudgetDirty, requestSync]
  );

  const syncNow = useCallback(async () => {
    await requestSync();
  }, [requestSync]);

  const signOutAndClear = useCallback(async () => {
    await requestSync(); // upayakan kirim sisa perubahan
    await googleSignOut();
    sheetInfoRef.current = null;
    await storageService.clearAccountData();
    commitTx([]);
    commitPendingDel([]);
    commitBudgetDirty(false);
    commitBudget(DEFAULT_BUDGET);
    setSpreadsheetId(null);
    setLastSyncedAt(null);
    setSyncError(null);
    setSyncStatus('local');
  }, [commitBudget, commitBudgetDirty, commitPendingDel, commitTx, googleSignOut, requestSync, setSyncStatus]);

  const pendingCount = useMemo(
    () => transactions.filter((t) => !t.synced).length + pendingDeletes.length,
    [transactions, pendingDeletes]
  );

  const value = useMemo<FinanceContextType>(
    () => ({
      transactions,
      monthlyBudget,
      syncStatus,
      syncError,
      lastSyncedAt,
      spreadsheetId,
      pendingCount,
      addTransaction,
      deleteTransaction,
      updateBudget,
      syncNow,
      signOutAndClear,
    }),
    [
      transactions, monthlyBudget, syncStatus, syncError, lastSyncedAt,
      spreadsheetId, pendingCount, addTransaction, deleteTransaction,
      updateBudget, syncNow, signOutAndClear,
    ]
  );

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
};

export const useFinance = () => {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error('useFinance must be used inside FinanceProvider');
  return ctx;
};
