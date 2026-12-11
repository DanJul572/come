# 7. Test dan Pengecekan

Jalankan sebelum commit:

```bash
pnpm typecheck     # semua paket
pnpm test          # semua paket
```

Per paket:

```bash
pnpm --filter @come/shared test
pnpm --filter @come/api test
pnpm --filter @come/web test
pnpm --filter @come/api typecheck
```

## Test API memakai database sungguhan
- Database: `come_test` (atau `TEST_DATABASE_URL`), **bukan** database development. Isinya dikosongkan di setiap test.
- Migrasi diterapkan otomatis sebelum test berjalan (`test/global-setup.ts`), jadi cukup pastikan PostgreSQL jalan
  (`pnpm dev:db`).
- File test berjalan satu per satu (tidak paralel) karena berbagi satu database.
- Pembayaran diuji dengan gateway simulasi dan gateway Midtrans dengan `fetch` palsu; test tidak pernah menghubungi
  Midtrans.

## Format kode
Tidak ada konfigurasi Prettier di repo. Kode ditulis manual dengan lebar baris sekitar 120 karakter; jangan
menjalankan formatter ke seluruh folder.
