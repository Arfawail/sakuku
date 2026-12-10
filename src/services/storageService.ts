import AsyncStorage from '@react-native-async-storage/async-storage';
import { Transaction } from '../types/finance';

const KEYS = {
  TRANSACTIONS: '@sakuku_transactions',
  BUDGET: '@sakuku_budget',
  BUDGET_DIRTY: '@sakuku_budget_dirty',
  PENDING_DELETES: '@sakuku_pending_deletes',
  SHEET_ID: '@sakuku_sheet_id',
  LAST_SYNC: '@sakuku_last_sync',
};

export const DEFAULT_BUDGET = 7_500_000;

async function readJSON<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export const storageService = {
  getTransactions: () => readJSON<Transaction[]>(KEYS.TRANSACTIONS, []),
  saveTransactions: (data: Transaction[]) =>
    AsyncStorage.setItem(KEYS.TRANSACTIONS, JSON.stringify(data)),

  async getBudget(): Promise<number> {
    const raw = await AsyncStorage.getItem(KEYS.BUDGET);
    const n = raw ? Number(raw) : NaN;
    return Number.isFinite(n) && n > 0 ? n : DEFAULT_BUDGET;
  },
  saveBudget: (amount: number) => AsyncStorage.setItem(KEYS.BUDGET, String(amount)),

  async getBudgetDirty(): Promise<boolean> {
    return (await AsyncStorage.getItem(KEYS.BUDGET_DIRTY)) === '1';
  },
  saveBudgetDirty: (dirty: boolean) =>
    dirty
      ? AsyncStorage.setItem(KEYS.BUDGET_DIRTY, '1')
      : AsyncStorage.removeItem(KEYS.BUDGET_DIRTY),

  getPendingDeletes: () => readJSON<string[]>(KEYS.PENDING_DELETES, []),
  savePendingDeletes: (ids: string[]) =>
    AsyncStorage.setItem(KEYS.PENDING_DELETES, JSON.stringify(ids)),

  getSheetId: () => AsyncStorage.getItem(KEYS.SHEET_ID),
  saveSheetId: (id: string | null) =>
    id ? AsyncStorage.setItem(KEYS.SHEET_ID, id) : AsyncStorage.removeItem(KEYS.SHEET_ID),

  async getLastSync(): Promise<number | null> {
    const raw = await AsyncStorage.getItem(KEYS.LAST_SYNC);
    return raw ? Number(raw) : null;
  },
  saveLastSync: (ts: number) => AsyncStorage.setItem(KEYS.LAST_SYNC, String(ts)),

  /** Dipakai saat keluar akun: hapus data milik akun tersebut dari perangkat. */
  async clearAccountData(): Promise<void> {
    await AsyncStorage.multiRemove([
      KEYS.TRANSACTIONS,
      KEYS.BUDGET_DIRTY,
      KEYS.PENDING_DELETES,
      KEYS.SHEET_ID,
      KEYS.LAST_SYNC,
    ]);
  },
};
