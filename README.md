# SakuKu — Pencatat Keuangan Harian (React Native + Google Sheets)

Aplikasi pencatat keuangan berbasis **Expo + TypeScript**, *offline-first*, dengan login **Google**
dan sinkronisasi dua arah ke **Google Sheets** milik pengguna sendiri (tanpa Apps Script).

## Fitur
- Sisa anggaran **bulan berjalan**, progress bar, ringkasan pemasukan/pengeluaran.
- Catat pemasukan & pengeluaran cepat (tersimpan lokal dulu, lalu menyusul ke Sheets).
- Grafik donut per kategori + filter riwayat.
- **Responsif**: satu kolom di HP, dua kolom (ringkasan | riwayat) di tablet, foldable, landscape,
  dan split-screen. Layout mengikuti lebar/tinggi jendela, bukan jenis perangkat.
- **Login Google**: spreadsheet "SakuKu Keuangan" dibuat otomatis di Drive pengguna
  (tab `Transaksi` dan `Pengaturan`) dan ditemukan lagi di perangkat lain.
- **Sinkron near-realtime**: polling tiap 10 detik saat aplikasi aktif, langsung saat aplikasi
  dibuka kembali, dan tarik-untuk-segarkan. Perubahan yang dibuat langsung di Google Sheets
  ikut muncul di aplikasi. Perubahan offline masuk antrean dan dikirim saat online.

## Setup Login Google (sekali saja)
1. [Google Cloud Console](https://console.cloud.google.com) → buat project.
2. **APIs & Services → Library**: aktifkan **Google Sheets API** dan **Google Drive API**.
3. **OAuth consent screen**: isi data aplikasi, tambahkan akun Anda di *Test users*.
   Scope yang dipakai hanya `drive.file` (non-sensitif: aplikasi hanya melihat file buatannya sendiri).
4. **Credentials → Create OAuth client ID**:
   - **Web application** → salin Client ID (wajib, dipakai library untuk Android & iOS).
   - **Android**: package `com.faaaaaaa2777.sakukumobile` + SHA-1 keystore.
     Buat satu untuk tiap keystore (debug/development build dan EAS production).
     SHA-1 dari EAS: `npx eas-cli credentials`.
   - **iOS** (jika perlu): bundle ID Anda → salin Client ID dan *iOS URL scheme*.
5. Salin `.env.example` menjadi `.env`, isi `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`
   (dan `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` bila memakai iOS).
6. iOS saja: ganti `iosUrlScheme` di `app.json` (bagian plugins) dengan URL scheme milik Anda,
   dan tambahkan `ios.bundleIdentifier`.

> Library login memakai kode native, jadi **tidak jalan di Expo Go**. Gunakan development build:
> `npx eas-cli build --profile development --platform android`, lalu `npx expo start --dev-client`.
> Di Expo Go aplikasi tetap berjalan dalam mode lokal.

## Menjalankan
```bash
npm install
npx expo start --dev-client
npx tsc --noEmit   # typecheck
```

## Struktur penting
```
src/hooks/useLayout.ts            breakpoint & ukuran adaptif
src/services/authService.ts       login Google + token
src/services/googleSheetService.ts Sheets/Drive API v4
src/context/AuthContext.tsx       status login
src/context/FinanceContext.tsx    state, antrean offline, mesin sinkron + polling
src/components/ModalShell.tsx     modal bottom-sheet (sempit) / dialog (lebar)
```

## Catatan
- Sheets tidak menyediakan push ke aplikasi mobile tanpa server perantara, jadi "realtime" di sini
  adalah polling (jeda 10 dtk). Kuota Sheets API cukup untuk pemakaian pribadi.
- Baris yang Anda tambah manual di Sheets harus punya nilai di kolom `ID` agar terbaca.
- Keluar dari akun menghapus data lokal; data tetap aman di Google Sheets.
