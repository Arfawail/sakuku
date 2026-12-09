export type TransactionType = 'expense' | 'income';

export type CategoryType =
  | 'Makanan'
  | 'Transportasi'
  | 'Tagihan'
  | 'Belanja'
  | 'Tabungan'
  | 'Pemasukan';

export interface Transaction {
  id: string;
  title: string;
  category: CategoryType;
  amount: number;
  type: TransactionType;
  date: string; // Format YYYY-MM-DD
  time: string; // Format HH:mm
}

export type SyncStatus = 'local' | 'syncing' | 'connected' | 'error';