export function formatRupiah(amount: number): string {
  const abs = Math.abs(Math.round(amount));
  return 'Rp ' + abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function formatShortRupiah(amount: number): string {
  if (amount >= 1_000_000) {
    return `Rp ${(amount / 1_000_000).toFixed(2).replace('.', ',')}jt`;
  }
  if (amount >= 1_000) {
    return `Rp ${Math.round(amount / 1_000)}rb`;
  }
  return `Rp ${amount}`;
}

/** Format angka untuk input: "1500000" -> "1.500.000" */
export function formatInputNumber(raw: string): string {
  const digits = raw.replace(/[^0-9]/g, '');
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function parseInputNumber(raw: string): number {
  return Number(raw.replace(/[^0-9]/g, '')) || 0;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Tanggal HARI INI menurut zona waktu perangkat (bukan UTC). */
export function getTodayDateString(): string {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function getCurrentTimeString(): string {
  const now = new Date();
  return `${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

/** "2026-12" untuk bulan berjalan menurut zona waktu perangkat. */
export function getCurrentMonthKey(): string {
  return getTodayDateString().slice(0, 7);
}

const MONTHS = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

export function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-');
  return `${MONTHS[Number(m) - 1] ?? ''} ${y}`;
}

export function formatTimeAgo(ts: number | null): string {
  if (!ts) return 'belum pernah';
  const sec = Math.max(0, Math.round((Date.now() - ts) / 1000));
  if (sec < 10) return 'baru saja';
  if (sec < 60) return `${sec} dtk lalu`;
  const min = Math.round(sec / 60);
  if (min < 60) return `${min} mnt lalu`;
  return `${Math.round(min / 60)} jam lalu`;
}
