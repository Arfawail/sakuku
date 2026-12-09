import { Transaction } from '../types/finance';

interface SheetResponse {
  status: 'ok' | 'error';
  budget?: number;
  transactions?: Transaction[];
  message?: string;
}

export const googleSheetService = {
  async fetchAll(scriptUrl: string): Promise<SheetResponse> {
    const response = await fetch(scriptUrl, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) throw new Error('Gagal terhubung ke Google Sheets');
    return response.json();
  },

  async postAction(
    scriptUrl: string,
    payload: Record<string, unknown>
  ): Promise<void> {
    const response = await fetch(scriptUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw new Error('Gagal mengirim data ke Google Sheets');
  },
};