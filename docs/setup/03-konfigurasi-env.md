# 3. Konfigurasi Environment

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
```

File `.env` **tidak di-commit**. Contoh lengkap beserta komentarnya ada di file `.env.example` masing-masing.

## Membuat string acak
`SESSION_SECRET` dan `APP_KEY` wajib minimal 32 karakter acak dan **harus berbeda**:

```bash
openssl rand -base64 48
# tanpa openssl (Windows):
node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"
```

## `apps/api/.env`

| Variabel | Wajib | Development | Keterangan |
|---|---|---|---|
| `NODE_ENV` | ya | `development` | `production` di server |
| `PORT` | ya | `4000` | |
| `DATABASE_URL` | ya | `postgresql://come:come@localhost:5433/come` | lihat [02-database.md](02-database.md) |
| `TEST_DATABASE_URL` | tidak | bawaan `…/come_test` | database untuk `pnpm test` |
| `SESSION_SECRET` | ya | string acak | mengganti nilai ini membuat semua admin keluar |
| `APP_KEY` | ya | string acak lain | enkripsi PIN portal. **Jangan diganti setelah ada undangan aktif**: PIN lama tidak bisa dibaca lagi |
| `APP_URL` | ya | `http://localhost:3000` | alamat yang dibuka di browser, persis termasuk port (cek header `Origin`) |
| `TRUST_PROXY` | ya | `0` | `1` di belakang Nginx |
| `BCRYPT_COST` | ya | `12` | |
| `COOKIE_SECURE` | tidak | kosong | kosong = ikut `NODE_ENV` |
| `UPLOAD_DIR` | ya | `./uploads` | folder gambar unggahan |
| `SERVE_UPLOADS` | ya | `true` | `false` setelah Nginx yang menyajikan `/uploads` |
| `PAYMENT_GATEWAY` | tidak | kosong | kosong = `midtrans` jika kunci terisi, selain itu `mock` (simulasi). `mock` ditolak di produksi |
| `MIDTRANS_SERVER_KEY` | tidak | kosong | lihat [06-midtrans-sandbox.md](06-midtrans-sandbox.md) |
| `MIDTRANS_CLIENT_KEY` | tidak | kosong | |
| `MIDTRANS_IS_PRODUCTION` | tidak | `false` | `false` = Sandbox |

## `apps/web/.env`

| Variabel | Wajib | Development | Keterangan |
|---|---|---|---|
| `API_INTERNAL_URL` | ya | `http://localhost:4000` | alamat API dari sisi server Next.js |
| `APP_URL` | ya | `http://localhost:3000` | sama dengan `APP_URL` di API; dipakai untuk link preview WhatsApp |
| `CONTACT_WHATSAPP` | tidak | kosong | nomor WhatsApp admin di landing dan halaman Kontak. Kosong = tombol WhatsApp disembunyikan |
| `CONTACT_EMAIL` | tidak | kosong | email di halaman Kontak |

Web **tidak** butuh kunci Midtrans: client key dikirim API bersama data pesanan.

Setelah mengubah `.env`, restart api/web ([04-menjalankan-development.md](04-menjalankan-development.md)).
