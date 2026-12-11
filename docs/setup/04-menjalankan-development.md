# 4. Menjalankan di Development

## Pertama kali

```bash
pnpm install
pnpm dev:db                                  # jika belum jalan (02-database.md)
pnpm --filter @come/api db:deploy
pnpm --filter @come/api admin:create         # 05-akun-admin.md
pnpm dev:app
```

## Setiap hari

```bash
pnpm dev:db       # pastikan PostgreSQL jalan (aman dijalankan berulang)
pnpm dev:app      # api + web sekaligus, dengan hot reload
```

Untuk menjalankan terpisah (misalnya di dua terminal): `pnpm dev:api` dan `pnpm dev:web`.

| Alamat | Isi |
|---|---|
| http://localhost:3000 | landing page dan katalog |
| http://localhost:3000/admin | panel admin |
| http://localhost:3000/demo/elegan-01 | demo template |
| http://localhost:3000/pesan/elegan-01 | checkout pemesanan online |
| http://localhost:4000/api/health | cek API langsung |

Browser cukup membuka port 3000: Next.js meneruskan `/api/*` dan `/uploads/*` ke API di port 4000, sehingga keduanya
terlihat satu origin (cookie session dan CSRF bekerja tanpa pengaturan CORS).

## Pembayaran online di development
Tanpa kunci Midtrans, API memakai gateway **simulasi** (`mock`). Di halaman pesanan muncul tombol *Simulasikan
lunas / gagal / kedaluwarsa*, sehingga seluruh alur bisa dicoba tanpa akun Midtrans. Untuk Midtrans Sandbox, lihat
[06-midtrans-sandbox.md](06-midtrans-sandbox.md).

## Setelah `git pull`

```bash
pnpm install                                 # dependency baru
pnpm --filter @come/api db:deploy            # migrasi baru
```

Bandingkan juga `.env.example` dengan `.env` Anda; variabel baru dicatat di [`../riwayat-commit.md`](../riwayat-commit.md).

## Lain-lain
- **Gambar unggahan** tersimpan di `apps/api/uploads`. Media yatim dibersihkan otomatis setiap 24 jam; untuk
  menjalankan sekarang: `pnpm --filter @come/api media:cleanup`.
- **Port sudah dipakai:** matikan proses lama di port 3000/4000, atau ubah `PORT` (api) bersama `API_INTERNAL_URL`
  (web).
