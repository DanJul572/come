# 2. Database (PostgreSQL)

## Pilihan A — container bawaan proyek (disarankan)

```bash
pnpm dev:db        # docker compose -f docker-compose.dev.yml up -d
```

- PostgreSQL 17 di **port host 5433** (5432 sering sudah dipakai proyek lain), user/password `come`/`come`.
- Database `come` (development) dan `come_test` (test otomatis) dibuat otomatis saat volume pertama kali dibuat
  (`docker/postgres/init-test-db.sql`).
- Data tersimpan di volume Docker `pgdata`, tetap ada setelah container dimatikan.

Cocok dengan nilai bawaan `DATABASE_URL` di `apps/api/.env.example`, jadi tidak perlu mengubah apa pun.

## Pilihan B — container PostgreSQL yang sudah ada
Buat user dan kedua database-nya, lalu arahkan `DATABASE_URL` dan `TEST_DATABASE_URL` di `apps/api/.env` ke container
itu:

```bash
docker exec -i postgres psql -U postgres <<'SQL'
CREATE ROLE come LOGIN PASSWORD 'come' CREATEDB;
CREATE DATABASE come OWNER come;
CREATE DATABASE come_test OWNER come;
SQL
```

## Migrasi
Setelah `apps/api/.env` terisi ([03-konfigurasi-env.md](03-konfigurasi-env.md)):

```bash
pnpm --filter @come/api db:deploy      # terapkan semua migrasi yang belum jalan
```

Jalankan lagi setiap ada folder baru di `apps/api/prisma/migrations/` (biasanya setelah `git pull`).

| Perintah | Kapan |
|---|---|
| `pnpm --filter @come/api db:deploy` | Menerapkan migrasi yang sudah ada. Dipakai semua orang dan di server. |
| `pnpm --filter @come/api db:migrate` | Developer **membuat** migrasi baru setelah mengubah `schema.prisma`. |
| `pnpm --filter @come/api db:generate` | Membuat ulang Prisma Client (otomatis saat `pnpm install`). |

Database test (`come_test`) tidak perlu dimigrasi manual: test menyiapkannya sendiri
([07-test-dan-pengecekan.md](07-test-dan-pengecekan.md)).

## Data kategori dan template
Kategori dan template didefinisikan di kode (`packages/shared`), lalu disinkronkan ke database saat API start. Musik
latar diunggah admin dari menu **Musik**. Tidak ada seed yang perlu dijalankan.
