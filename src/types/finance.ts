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
  date: string; // Format YYYY-MM-DD (waktu lokal)
  time: string; // Format HH:mm
  /** true jika sudah ada di Google Sheets. undefined/false = belum terkirim. */
  synced?: boolean;
}

/**
 * local     : belum masuk akun Google (data hanya di perangkat)
 * syncing   : sedang sinkron
 * connected : tersinkron dengan Google Sheets
 * error     : gagal sinkron (akan dicoba ulang otomatis)
 */
export type SyncStatus = 'local' | 'syncing' | 'connected' | 'error';

export interface GoogleUser {
  id: string;
  name: string | null;
  email: string;
  photo: string | null;
}
