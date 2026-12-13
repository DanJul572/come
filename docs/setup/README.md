# Setup Proyek Datengin

Panduan menyiapkan dan menjalankan aplikasi, dipisah per proses. Kerjakan berurutan untuk mesin baru; setelah itu buka
bagian yang dibutuhkan saja.

| No | Dokumen | Isi | Kapan dibuka |
|---|---|---|---|
| 1 | [01-prasyarat.md](01-prasyarat.md) | Node.js 24, pnpm, Docker, Git | Sekali per mesin |
| 2 | [02-database.md](02-database.md) | PostgreSQL development (Docker), database test, migrasi | Sekali per mesin, lalu tiap ada migrasi baru |
| 3 | [03-konfigurasi-env.md](03-konfigurasi-env.md) | Isi `apps/api/.env` dan `apps/web/.env` | Sekali per mesin, lalu tiap ada env baru |
| 4 | [04-menjalankan-development.md](04-menjalankan-development.md) | `pnpm install`, menjalankan api + web, setelah `git pull` | Setiap hari |
| 5 | [05-akun-admin.md](05-akun-admin.md) | Membuat dan menonaktifkan akun admin | Sekali, lalu tiap ada admin baru |
| 6 | [06-midtrans-sandbox.md](06-midtrans-sandbox.md) | Kunci Midtrans Sandbox, URL notifikasi, uji bayar | Saat menguji pembayaran online |
| 7 | [07-test-dan-pengecekan.md](07-test-dan-pengecekan.md) | Test otomatis dan typecheck | Sebelum commit |
| 8 | [08-deploy-docker.md](08-deploy-docker.md) | Menjalankan di server dengan Docker Compose, Midtrans Production | Saat deploy |
| 9 | [09-deploy-vps-ubuntu.md](09-deploy-vps-ubuntu.md) | Spesifikasi VPS, instalasi Ubuntu dari nol, Cloudflare Tunnel / ngrok, webhook Midtrans, backup | Saat menyiapkan server baru |

**Ringkas (mesin yang sudah punya Node 24, pnpm, dan Docker):**

```bash
pnpm install
pnpm dev:db
cp apps/api/.env.example apps/api/.env      # isi SESSION_SECRET dan APP_KEY
cp apps/web/.env.example apps/web/.env
pnpm --filter @come/api db:deploy
pnpm --filter @come/api admin:create
pnpm dev:app                                # http://localhost:3000 dan http://localhost:3000/admin
```

Kebutuhan bisnis ada di [`../00-overview.md`](../00-overview.md), arsitektur di
[`../01-arsitektur.md`](../01-arsitektur.md).
