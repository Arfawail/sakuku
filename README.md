# SakuKu — Pencatat Pengeluaran Harian (React Native + Google Sheets)

Aplikasi pencatat keuangan harian berbasis **React Native (Expo + TypeScript)** dengan arsitektur *offline-first* dan sinkronisasi *real-time* dua arah ke **Google Sheets** melalui Google Apps Script.

## Fitur Utama
- Ringkasan sisa anggaran bulanan dengan indikator persentase & *progress bar* dinamis.
- Pencatatan pengeluaran & pemasukan cepat (*optimistic UI* + penyimpanan lokal `AsyncStorage`).
- Grafik donut distribusi pengeluaran per kategori (*Makanan, Tagihan, Transportasi, Belanja, Tabungan*).
- Filter riwayat transaksi berdasarkan kategori.
- Sinkronisasi cloud ke Google Sheets via Google Apps Script Web App API.

## Teknologi
- **Frontend:** React Native, Expo SDK, TypeScript
- **State & Storage:** React Context API, AsyncStorage
- **UI & Visual:** Lucide React Native, React Native SVG
- **Backend & Database:** Google Apps Script, Google Sheets

## Menjalankan Proyek Secara Lokal
1. Instal dependensi:
   ```bash
   npm install