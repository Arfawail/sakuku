import { SPREADSHEET_TITLE } from '../config/google';
import { CategoryType, Transaction, TransactionType } from '../types/finance';
import { EXPENSE_CATEGORIES } from '../constans/theme';
import { authService } from './authService';

const SHEETS_API = 'https://sheets.googleapis.com/v4/spreadsheets';
const DRIVE_API = 'https://www.googleapis.com/drive/v3/files';

const TX_TAB = 'Transaksi';
const SETTINGS_TAB = 'Pengaturan';
const TX_HEADER = ['ID', 'Tanggal', 'Waktu', 'Tipe', 'Kategori', 'Keterangan', 'Nominal'];
const BUDGET_LABEL = 'Anggaran Bulanan';

export class SheetError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'SheetError';
    this.status = status;
  }
}

export interface RemoteTransaction extends Transaction {
  /** Nomor baris di sheet (1-based). Dipakai untuk menghapus. */
  row: number;
}

export interface RemoteData {
  budget: number | null;
  transactions: RemoteTransaction[];
}

export interface SheetInfo {
  spreadsheetId: string;
  txSheetId: number;
}

/** Request ke Google API + retry sekali jika token kedaluwarsa (401). */
async function api<T>(url: string, init: RequestInit = {}): Promise<T> {
  const doFetch = async (token: string) =>
    fetch(url, {
      ...init,
      headers: {
        Accept: 'application/json',
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        ...(init.headers ?? {}),
        Authorization: `Bearer ${token}`,
      },
    });

  let token = await authService.getAccessToken();
  let res = await doFetch(token);

  if (res.status === 401) {
    await authService.invalidateToken(token);
    token = await authService.getAccessToken();
    res = await doFetch(token);
  }

  if (!res.ok) {
    let detail = '';
    try {
      const body = await res.json();
      detail = body?.error?.message ?? '';
    } catch {
      /* body kosong */
    }
    throw new SheetError(detail || `Google API error (${res.status})`, res.status);
  }
  return (res.status === 204 ? ({} as T) : ((await res.json()) as T));
}

// ---------- Konversi sel <-> transaksi ----------

const pad = (n: number) => String(n).padStart(2, '0');

/** Sheets bisa mengubah "2026-12-09" menjadi serial tanggal bila diedit manual. */
function normalizeDate(v: unknown): string {
  if (typeof v === 'number') {
    const d = new Date(Date.UTC(1899, 11, 30) + Math.round(v) * 86_400_000);
    return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
  }
  const s = String(v ?? '').trim();
  const m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  return m ? `${m[1]}-${pad(Number(m[2]))}-${pad(Number(m[3]))}` : s;
}

function normalizeTime(v: unknown): string {
  if (typeof v === 'number') {
    const mins = Math.round((v % 1) * 24 * 60);
    return `${pad(Math.floor(mins / 60) % 24)}:${pad(mins % 60)}`;
  }
  const m = String(v ?? '').trim().match(/^(\d{1,2}):(\d{2})/);
  return m ? `${pad(Number(m[1]))}:${m[2]}` : '00:00';
}

function parseType(v: unknown): TransactionType {
  return /pemasukan|income/i.test(String(v)) ? 'income' : 'expense';
}

function parseCategory(v: unknown, type: TransactionType): CategoryType {
  if (type === 'income') return 'Pemasukan';
  const s = String(v ?? '').trim();
  return (EXPENSE_CATEGORIES as string[]).includes(s) ? (s as CategoryType) : 'Belanja';
}

function toRow(t: Transaction): (string | number)[] {
  return [
    t.id,
    t.date,
    t.time,
    t.type === 'income' ? 'Pemasukan' : 'Pengeluaran',
    t.category,
    t.title,
    t.amount,
  ];
}

// ---------- Operasi ----------

async function fetchSheetMeta(spreadsheetId: string): Promise<SheetInfo> {
  const meta = await api<{
    sheets?: { properties: { sheetId: number; title: string } }[];
  }>(`${SHEETS_API}/${spreadsheetId}?fields=sheets.properties(sheetId,title)`);

  const tabs = meta.sheets ?? [];
  const missing = [TX_TAB, SETTINGS_TAB].filter(
    (t) => !tabs.some((s) => s.properties.title === t)
  );

  let list = tabs;
  if (missing.length) {
    // Tab hilang (mis. terhapus manual): buat ulang.
    await api(`${SHEETS_API}/${spreadsheetId}:batchUpdate`, {
      method: 'POST',
      body: JSON.stringify({
        requests: missing.map((title) => ({ addSheet: { properties: { title } } })),
      }),
    });
    const again = await api<{
      sheets: { properties: { sheetId: number; title: string } }[];
    }>(`${SHEETS_API}/${spreadsheetId}?fields=sheets.properties(sheetId,title)`);
    list = again.sheets;
  }

  const tx = list.find((s) => s.properties.title === TX_TAB);
  if (!tx) throw new SheetError('Tab "Transaksi" tidak ditemukan.', 404);

  // Pastikan header ada.
  const head = await api<{ values?: string[][] }>(
    `${SHEETS_API}/${spreadsheetId}/values/${encodeURIComponent(`${TX_TAB}!A1:G1`)}`
  );
  if (!head.values?.[0]?.length) {
    await api(
      `${SHEETS_API}/${spreadsheetId}/values/${encodeURIComponent(`${TX_TAB}!A1:G1`)}?valueInputOption=RAW`,
      { method: 'PUT', body: JSON.stringify({ values: [TX_HEADER] }) }
    );
  }

  return { spreadsheetId, txSheetId: tx.properties.sheetId };
}

async function findExistingSpreadsheet(): Promise<string | null> {
  const queries = [
    "appProperties has { key='app' and value='sakuku' } and trashed=false",
    `name='${SPREADSHEET_TITLE}' and mimeType='application/vnd.google-apps.spreadsheet' and trashed=false`,
  ];
  for (const q of queries) {
    const res = await api<{ files?: { id: string }[] }>(
      `${DRIVE_API}?q=${encodeURIComponent(q)}&orderBy=createdTime&pageSize=1&fields=files(id)`
    );
    if (res.files?.length) return res.files[0].id;
  }
  return null;
}

async function createSpreadsheet(initialBudget: number): Promise<string> {
  const created = await api<{ spreadsheetId: string }>(SHEETS_API, {
    method: 'POST',
    body: JSON.stringify({
      properties: { title: SPREADSHEET_TITLE, locale: 'id_ID' },
      sheets: [
        { properties: { title: TX_TAB, gridProperties: { frozenRowCount: 1 } } },
        { properties: { title: SETTINGS_TAB } },
      ],
    }),
  });
  const id = created.spreadsheetId;

  await api(`${SHEETS_API}/${id}/values:batchUpdate`, {
    method: 'POST',
    body: JSON.stringify({
      valueInputOption: 'RAW',
      data: [
        { range: `${TX_TAB}!A1:G1`, values: [TX_HEADER] },
        { range: `${SETTINGS_TAB}!A1:B1`, values: [[BUDGET_LABEL, initialBudget]] },
      ],
    }),
  });

  // Penanda supaya file tetap ditemukan di perangkat lain walau namanya diubah.
  try {
    await api(`${DRIVE_API}/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ appProperties: { app: 'sakuku' } }),
    });
  } catch {
    /* opsional */
  }
  return id;
}

export const googleSheetService = {
  /** Cari (atau buat) spreadsheet SakuKu milik akun yang sedang login. */
  async connect(cachedId: string | null, initialBudget: number): Promise<SheetInfo> {
    if (cachedId) {
      try {
        return await fetchSheetMeta(cachedId);
      } catch (e) {
        if (!(e instanceof SheetError) || (e.status !== 404 && e.status !== 403)) throw e;
        // File sudah dihapus / tidak bisa diakses: cari atau buat ulang.
      }
    }
    const existing = await findExistingSpreadsheet();
    const id = existing ?? (await createSpreadsheet(initialBudget));
    return fetchSheetMeta(id);
  },

  async fetchAll(spreadsheetId: string): Promise<RemoteData> {
    const params = new URLSearchParams({ valueRenderOption: 'UNFORMATTED_VALUE' });
    params.append('ranges', `${TX_TAB}!A2:G`);
    params.append('ranges', `${SETTINGS_TAB}!A1:B1`);

    const res = await api<{ valueRanges?: { values?: unknown[][] }[] }>(
      `${SHEETS_API}/${spreadsheetId}/values:batchGet?${params.toString()}`
    );

    const rows = res.valueRanges?.[0]?.values ?? [];
    const settings = res.valueRanges?.[1]?.values?.[0] ?? [];

    const transactions: RemoteTransaction[] = [];
    const seen = new Set<string>();
    rows.forEach((r, i) => {
      const id = String(r[0] ?? '').trim();
      const amount = Number(r[6]);
      // Lewati baris kosong / tanpa ID / nominal tidak valid / ID ganda.
      if (!id || !Number.isFinite(amount) || seen.has(id)) return;
      seen.add(id);
      const type = parseType(r[3]);
      transactions.push({
        id,
        date: normalizeDate(r[1]),
        time: normalizeTime(r[2]),
        type,
        category: parseCategory(r[4], type),
        title: String(r[5] ?? ''),
        amount,
        synced: true,
        row: i + 2,
      });
    });

    const b = Number(settings[1]);
    return { budget: Number.isFinite(b) && b > 0 ? b : null, transactions };
  },

  async appendTransactions(spreadsheetId: string, txs: Transaction[]): Promise<void> {
    if (!txs.length) return;
    await api(
      `${SHEETS_API}/${spreadsheetId}/values/${encodeURIComponent(`${TX_TAB}!A:G`)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
      { method: 'POST', body: JSON.stringify({ values: txs.map(toRow) }) }
    );
  },

  /** Hapus baris (nomor baris 1-based). Dihapus dari bawah agar indeks tidak bergeser. */
  async deleteRows(info: SheetInfo, rows: number[]): Promise<void> {
    if (!rows.length) return;
    const sorted = [...new Set(rows)].sort((a, b) => b - a);
    await api(`${SHEETS_API}/${info.spreadsheetId}:batchUpdate`, {
      method: 'POST',
      body: JSON.stringify({
        requests: sorted.map((row) => ({
          deleteDimension: {
            range: {
              sheetId: info.txSheetId,
              dimension: 'ROWS',
              startIndex: row - 1,
              endIndex: row,
            },
          },
        })),
      }),
    });
  },

  async updateBudget(spreadsheetId: string, budget: number): Promise<void> {
    await api(
      `${SHEETS_API}/${spreadsheetId}/values/${encodeURIComponent(`${SETTINGS_TAB}!A1:B1`)}?valueInputOption=RAW`,
      { method: 'PUT', body: JSON.stringify({ values: [[BUDGET_LABEL, budget]] }) }
    );
  },

  sheetUrl(spreadsheetId: string): string {
    return `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`;
  },
};
