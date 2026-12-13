# 8. Deploy dengan Docker Compose

> Langkah lengkap di VPS Ubuntu (spesifikasi, Docker, Cloudflare Tunnel / ngrok, webhook Midtrans, backup):
> [09-deploy-vps-ubuntu.md](09-deploy-vps-ubuntu.md).

`docker-compose.yml` menjalankan 3 container dari 1 image aplikasi: `web` (port 3000, meneruskan `/api/*` dan
`/uploads/*` ke `api`), `api` (menerapkan migrasi lalu start), dan `postgres` (tidak dibuka ke luar).

## Langkah

```bash
cp .env.example .env                 # di root proyek
# isi POSTGRES_PASSWORD, SESSION_SECRET, APP_KEY, APP_URL (lihat 03-konfigurasi-env.md untuk string acak)
docker compose up -d --build
docker compose exec api node dist/scripts/admin-create.js
# buka <APP_URL>/admin
```

## Variabel `.env` root

| Variabel | Wajib | Keterangan |
|---|---|---|
| `POSTGRES_PASSWORD` | ya | password database di container |
| `SESSION_SECRET`, `APP_KEY` | ya | string acak berbeda; `APP_KEY` **jangan diganti** setelah ada undangan aktif |
| `APP_URL` | ya | alamat yang dibuka di browser, persis (contoh `https://undangan.example.com`) |
| `WEB_PORT` | tidak | port web di host, bawaan 3000 |
| `COOKIE_SECURE` | tidak | `false` selama diakses lewat http; `true` setelah HTTPS |
| `CONTACT_WHATSAPP`, `CONTACT_EMAIL` | tidak | kontak di landing dan halaman Kontak |
| `MIDTRANS_SERVER_KEY`, `MIDTRANS_CLIENT_KEY` | tidak | tanpa kunci, pemesanan online mati (tombol Pesan ke WhatsApp) |
| `MIDTRANS_IS_PRODUCTION` | tidak | `true` untuk pembayaran sungguhan |

Container `api` selalu berjalan dengan `NODE_ENV=production`, sehingga gateway simulasi tidak bisa dipakai di sini.
Untuk uji Sandbox di server staging, isi kunci Sandbox dengan `MIDTRANS_IS_PRODUCTION=false`.

**Midtrans Production:** setelah HTTPS aktif, isi Notification URL di dashboard Production dengan
`https://<domain>/api/public/payments/midtrans/notification` ([06-midtrans-sandbox.md](06-midtrans-sandbox.md) §5).

## Update aplikasi

```bash
git pull
docker compose up -d --build         # migrasi baru diterapkan otomatis saat api start
```

## Data dan backup
- Database di volume `pgdata`, gambar unggahan di volume `uploads`. **Keduanya** harus di-backup.
- Media yatim dibersihkan otomatis setiap 24 jam; manual: `docker compose exec api node dist/scripts/media-cleanup.js`.

## Belum dibuat
Nginx + SSL Let's Encrypt (lalu `COOKIE_SECURE=true`, `SERVE_UPLOADS=false`), batas request halaman undangan di Nginx,
dan backup otomatis harian. Rencananya ada di [`../01-arsitektur.md`](../01-arsitektur.md) bagian deployment.
