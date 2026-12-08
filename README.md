# Come — Aplikasi Manajemen Undangan Digital

Monorepo: `apps/web` (Next.js), `apps/api` (Express + Prisma + PostgreSQL), `packages/shared` (tipe & skema bersama).

## Mulai Cepat

```bash
pnpm install
pnpm dev:db                                    # PostgreSQL (Docker, port host 5433)
cp apps/api/.env.example apps/api/.env         # isi SESSION_SECRET
cp apps/web/.env.example apps/web/.env
pnpm --filter @come/api db:deploy
pnpm --filter @come/api admin:create
pnpm dev:api                                   # http://localhost:4000
pnpm dev:web                                   # http://localhost:3000/admin
```

## Menjalankan dengan Docker (web + api + postgres)

```bash
cp .env.example .env                 # isi POSTGRES_PASSWORD dan SESSION_SECRET
docker compose up -d --build
docker compose exec api node dist/scripts/admin-create.js
# buka http://localhost:3000/admin
```

## Dokumentasi

- Kebutuhan bisnis: [`docs/00-overview.md`](docs/00-overview.md)
- Penjelasan teknis kode (per fitur, berversi): [`docs/teknis/`](docs/teknis/README.md)
