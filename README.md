# Datengin — Aplikasi Manajemen Undangan Digital

Monorepo: `apps/web` (Next.js), `apps/api` (Express + Prisma + PostgreSQL), `packages/shared` (tipe & skema bersama).

## Mulai Cepat

Panduan lengkap per proses (prasyarat, database, env, admin, Midtrans Sandbox, test, deploy) ada di
[`docs/setup/`](docs/setup/README.md). Ringkasnya:

Butuh **Node.js 24** (lihat `.nvmrc` / `.node-version`) dan pnpm (versi dari `packageManager`).
`pnpm install` menolak berjalan di versi Node lain.

```bash
fnm use                                        # atau: nvm use (nvm-windows: nvm use 24)
pnpm install
pnpm dev:db                                    # PostgreSQL (Docker, port host 5433)
cp apps/api/.env.example apps/api/.env         # isi SESSION_SECRET dan APP_KEY
cp apps/web/.env.example apps/web/.env
pnpm --filter @come/api db:deploy
pnpm --filter @come/api admin:create
pnpm dev:app                                   # api (http://localhost:4000) + web (http://localhost:3000/admin)
```

`pnpm dev:app` menjalankan api dan web sekaligus; untuk menjalankannya terpisah pakai `pnpm dev:api` dan `pnpm dev:web`.
PostgreSQL development cukup di Docker (tidak perlu memasang PostgreSQL di host). Jika sudah ada container PostgreSQL lain, `pnpm dev:db` tidak perlu dipakai: buat user dan database-nya, lalu arahkan `DATABASE_URL` dan `TEST_DATABASE_URL` di `apps/api/.env` ke container itu.

```bash
docker exec -i postgres psql -U postgres <<'SQL'
CREATE ROLE come LOGIN PASSWORD 'come' CREATEDB;
CREATE DATABASE come OWNER come;
CREATE DATABASE come_test OWNER come;
SQL
```
Setelah `git pull`, jalankan lagi `pnpm install` dan `pnpm --filter @come/api db:deploy` bila ada migrasi baru.

## Menjalankan dengan Docker (web + api + postgres)

```bash
cp .env.example .env                 # isi POSTGRES_PASSWORD, SESSION_SECRET, dan APP_KEY (lihat docs/setup/08-deploy-docker.md)
docker compose up -d --build
docker compose exec api node dist/scripts/admin-create.js
# buka http://localhost:3000/admin
```

Gambar yang diunggah disimpan di volume Docker `uploads` (development: `apps/api/uploads`). Ikutkan volume ini saat backup. Media yatim dibersihkan otomatis setiap 24 jam; untuk menjalankannya sekarang:

```bash
docker compose exec api node dist/scripts/media-cleanup.js   # development: pnpm --filter @come/api media:cleanup
```

## Dokumentasi

- Setup & menjalankan proyek: [`docs/setup/`](docs/setup/README.md)
- Kebutuhan bisnis: [`docs/00-overview.md`](docs/00-overview.md)
- Gambaran garis besar tiap commit: [`docs/riwayat-commit.md`](docs/riwayat-commit.md)
