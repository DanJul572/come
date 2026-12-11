# Arsitektur

> Status: Draf v1 · 7 Desember 2026

## 1. Stack

| Lapisan | Teknologi |
|---|---|
| Bahasa | TypeScript (frontend, backend, shared) |
| Frontend | Next.js (App Router), TanStack Query, React Hook Form + Zod, Tailwind CSS, shadcn/ui |
| Backend | Express.js |
| Database | PostgreSQL + Prisma (ORM & migrasi) |
| Validasi | Zod, skema ditulis sekali di `packages/shared` |
| Login admin | Session cookie (httpOnly) dengan `express-session` + store PostgreSQL (`connect-pg-simple`); password di-hash bcrypt (`bcryptjs`) |
| Gambar | multer (upload) + sharp (kompres WebP, resize) |
| CSV | csv-parse (backend, import tamu); CSV unduhan dibuat dengan `toCsv()` di `packages/shared` |
| Package manager | pnpm workspace (monorepo) |
| Deployment | VPS + Docker Compose + Nginx + Let's Encrypt |

## 2. Gambaran Sistem

```
                        ┌───────────────────────── VPS ─────────────────────────┐
                        │                                                       │
 Browser ── HTTPS ──▶  Nginx ──┬── /api/*      ──▶  api (Express, :4000) ──▶ PostgreSQL
                        │      ├── /uploads/*  ──▶  folder uploads (file statis)  │
                        │      └── /*          ──▶  web (Next.js, :3000)          │
                        │                              │                        │
                        │                              └── fetch server-side ──▶ api
                        └───────────────────────────────────────────────────────┘
```

- **Satu domain** untuk semuanya. Frontend memanggil `/api/...` dari browser tanpa masalah CORS, dan cookie session berlaku di domain yang sama.
- **Halaman publik undangan dirender di server** (SSR) agar meta tag Open Graph (judul, deskripsi, gambar) muncul saat link dikirim di WhatsApp.
- **Tanpa cache halaman undangan.** Admin menyimpan, lalu refresh langsung menampilkan data terbaru.
- **Gambar dilayani langsung oleh Nginx** dari folder `uploads`, tidak lewat Express. Sampai Nginx dibuat, Express menyajikan `/uploads` (env `SERVE_UPLOADS`) dan Next.js meneruskan `/uploads/*` ke API, sama seperti `/api/*` ([fitur 05](features/05-media.md) aturan 10).

## 3. Struktur Monorepo

```
come/
├── apps/
│   ├── web/                  # Next.js
│   └── api/                  # Express.js
├── packages/
│   └── shared/               # tipe, skema Zod, definisi kategori, registry template
├── docker/
│   ├── nginx/
│   └── ...
├── docs/
├── docker-compose.yml
├── pnpm-workspace.yaml
└── package.json
```

### 3.1 `packages/shared`

Sumber tunggal untuk aturan yang dipakai frontend **dan** backend.

```
packages/shared/src/
├── categories/
│   ├── index.ts                  # registry semua kategori
│   ├── types.ts                  # kontrak CategoryDefinition
│   └── pernikahan/
│       ├── sections.ts           # skema Zod per section
│       ├── defaults.ts           # konten awal & pesan WA default
│       ├── summary.ts            # getTitle(), getEventDate() dari konten
│       └── index.ts
├── templates/
│   └── registry.ts               # metadata template: slug, nama, kategori, urutan section
├── invitation/
│   ├── status.ts                 # getEffectiveStatus()
│   └── slug.ts                   # aturan slug + daftar slug terlarang
├── guest/
│   └── phone.ts                  # normalizePhone()
├── whatsapp/
│   ├── variables.ts              # WA_MESSAGE_VARIABLES, waMessageField
│   └── message.ts                # renderMessage(), buildWaLink()
├── schemas/                      # skema Zod untuk request API (dipakai form & validasi)
├── types/
└── constants/
```

### 3.2 `apps/api` — struktur per fitur

```
apps/api/src/
├── features/
│   ├── auth/
│   │   ├── auth.routes.ts        # definisi endpoint
│   │   ├── auth.controller.ts    # terima request, panggil service, kirim response
│   │   ├── auth.service.ts       # logika bisnis
│   │   ├── auth.repository.ts    # query database (Prisma)
│   │   ├── auth.schema.ts        # validasi input (re-export dari shared)
│   │   ├── auth.types.ts
│   │   └── index.ts              # pintu keluar fitur (router)
│   ├── category/
│   ├── template/
│   ├── invitation/
│   ├── media/
│   ├── music/
│   ├── guest/
│   ├── rsvp/
│   ├── whatsapp/
│   ├── customer-portal/
│   ├── public-invitation/
│   ├── payment/
│   ├── dashboard/
│   └── order/                    # pesanan online & gateway Midtrans (fitur 16, rencana)
├── shared/
│   ├── middlewares/              # errorHandler, csrfGuard (middleware yang tidak bergantung pada fitur)
│   ├── lib/                      # prisma, logger, config (env), session
│   └── utils/
├── scripts/
│   ├── admin-create.ts           # CLI: tambah admin
│   └── admin-deactivate.ts       # CLI: nonaktifkan admin
├── app.ts                        # merakit middleware & router semua fitur
└── server.ts                     # menjalankan server
prisma/
├── schema.prisma
└── migrations/
```

**Aturan per fitur (backend):**
- Fitur lain hanya boleh mengimpor dari `index.ts` atau `*.service.ts` sebuah fitur, bukan dari repository-nya.
- Fitur yang dipakai oleh admin **dan** portal customer (misalnya `guest`, `rsvp`, `whatsapp`) punya satu service dan dua file routes: `guest.admin.routes.ts` dan `guest.portal.routes.ts`. Logikanya sama, hanya cara otorisasinya yang berbeda.
- Controller tidak berisi logika bisnis. Repository tidak berisi aturan bisnis.

### 3.3 `apps/web` — struktur per fitur

```
apps/web/src/
├── app/                              # HANYA routing; halaman tipis yang memanggil fitur
│   ├── (site)/                       # route group: landing `/` + syarat-ketentuan, kebijakan-refund, kontak (fitur 14)
│   ├── robots.ts  sitemap.ts         # fitur 14
│   ├── pesan/[template]/page.tsx     # checkout (fitur 16, rencana)
│   ├── pesanan/[token]/page.tsx      # status pesanan (fitur 16, rencana)
│   ├── [slug]/page.tsx               # undangan publik
│   ├── demo/[template]/page.tsx      # demo template
│   ├── preview/[token]/page.tsx      # preview customer
│   ├── kelola/[token]/page.tsx       # portal customer
│   └── admin/
│       ├── login/page.tsx
│       └── (protected)/              # route group (tidak masuk URL): AdminGuard + AdminLayout
│           ├── layout.tsx
│           ├── page.tsx              # ringkasan dashboard (fitur 13)
│           ├── undangan/...
│           ├── template/page.tsx
│           ├── kategori/...
│           ├── musik/page.tsx
│           └── akun/page.tsx
│
├── features/
│   ├── auth/
│   │   ├── api/                      # fungsi pemanggil API
│   │   ├── queries/                  # hook TanStack Query: useLogin, useMe, ...
│   │   ├── hooks/                    # hook logika UI
│   │   ├── components/               # komponen khusus fitur
│   │   ├── schemas/                  # skema form (re-export/turunan dari shared)
│   │   ├── types.ts
│   │   └── index.ts                  # pintu keluar fitur
│   ├── dashboard/                    # AdminLayout, Sidebar, halaman ringkasan
│   ├── category/
│   ├── template/
│   ├── invitation/                   # form konten & pengaturan undangan (admin)
│   ├── invitation-view/              # render undangan: publik, demo, preview
│   ├── landing/                      # landing page, katalog, halaman info, bilah demo (fitur 14)
│   ├── media/
│   ├── music/
│   ├── guest/
│   ├── rsvp/
│   ├── whatsapp/
│   ├── customer-portal/
│   └── payment/
│
├── templates/                        # desain undangan (lihat features/03-template.md)
│   ├── _core/
│   └── pernikahan/
│       └── <slug-template>/
│
└── shared/
    ├── ui/                           # komponen shadcn/ui
    ├── lib/                          # http client, format tanggal/rupiah
    └── utils/
```

**Aturan per fitur (frontend):**
- File di `app/` hanya mengambil parameter route lalu merender komponen dari `features/*`.
- Fitur lain hanya boleh mengimpor dari `index.ts` sebuah fitur.
- Data dari API hanya diambil lewat hook di `queries/`, tidak lewat `fetch` di dalam komponen. Pengecualiannya halaman SSR publik, yang memakai fungsi di `api/` secara langsung dari server component (`features/invitation-view/api/`, dibungkus React `cache()` agar `generateMetadata` dan halaman berbagi satu panggilan per request).
- 404 seluruh situs memakai `app/not-found.tsx` (halaman netral "Undangan tidak ditemukan").

## 4. Konvensi API

- Prefix: `/api`.
  - `/api/auth/*`: login admin
  - `/api/admin/*`: wajib session admin
  - `/api/portal/:token/*`: wajib session portal (PIN)
  - `/api/public/*`: tanpa login
- Format JSON, nama field `camelCase`.
- Respons sukses: `{ "data": ... }`. Untuk daftar: `{ "data": [...], "meta": { "page", "pageSize", "total" } }`.
- Respons gagal: `{ "error": { "code": "VALIDATION_ERROR", "message": "...", "details": [...] } }`.
- Kode error umum: `INVALID_JSON` (400), `UNAUTHENTICATED` (401), `FORBIDDEN` (403), `NOT_FOUND` (404), `CONFLICT` (409), `PAYLOAD_TOO_LARGE` (413), `UNSUPPORTED_MEDIA_TYPE` (415), `VALIDATION_ERROR` (422), `RATE_LIMITED` (429), `INTERNAL_ERROR` (500). Portal customer: `INVALID_PIN` (401), `PORTAL_CLOSED` (403), `LOCKED` (429); keterangan tambahan (sisa percobaan, waktu buka kunci) ada di `error.meta`.
- Middleware yang bergantung pada fitur tertentu (misalnya `requireAdmin` yang memakai `authService`) tinggal di folder fitur itu, bukan di `shared/`. Kode `shared/` tidak boleh mengimpor dari `features/`.
- Gambaran tiap commit: [`docs/riwayat-commit.md`](riwayat-commit.md). Detail implementasi dibaca langsung dari kode.
- Waktu disimpan sebagai `timestamptz` (UTC) dan ditampilkan dalam zona **Asia/Jakarta**.
- Nominal uang disimpan sebagai **integer rupiah** (tanpa desimal).

## 5. Keamanan

| Area | Aturan |
|---|---|
| Session admin | Cookie `httpOnly`, `secure`, `sameSite=lax`, berlaku 7 hari |
| Session portal | Cookie `come_portal` bertanda tangan HMAC dengan path `/api/portal/<token>` (terpisah per undangan, tanpa tabel), berlaku 30 hari sejak terakhir dipakai, batal otomatis saat PIN dibuat ulang (`portal_pin_version`) |
| CSRF | Endpoint yang mengubah data hanya menerima `application/json` (kecuali upload) dan memeriksa header `Origin` |
| Rate limit | Login admin, PIN portal, kirim RSVP (10 per menit per IP + slug), upload (60 per menit per admin). Limiter per IP membaca IP asli dari `X-Forwarded-For`, sehingga env `TRUST_PROXY` (jumlah proxy di depan API, misalnya `1` untuk Nginx) **wajib diisi di server produksi**; jika `0`, semua tamu terbaca memakai IP Nginx dan berbagi satu kuota. Halaman undangan publik (120 per menit per IP) dibatasi di **Nginx**, karena API publik dipanggil server Next.js sehingga di API semua tamu terlihat dengan satu IP ([fitur 07](features/07-tampilan-undangan.md) aturan 11) |
| Input teks | Semua teks dari admin/customer/tamu dirender sebagai teks biasa, tidak sebagai HTML |
| Gambar | Tipe dicek dari isi file; maksimal 5 MB dan 50 megapiksel; data EXIF (termasuk lokasi GPS) dihapus saat kompres; nama file UUID acak |
| Token | Token preview, token portal, dan kode tamu dibuat dengan generator acak yang aman (crypto) |

## 6. Deployment

> **Kondisi saat ini:** `docker-compose.yml` menjalankan 3 container dari 1 image aplikasi: `web` (dibuka di port 3000, meneruskan `/api/*` dan `/uploads/*` ke `api`), `api` (menyimpan dan menyajikan gambar di volume `uploads`), dan `postgres`. Nginx + SSL dan backup otomatis di bawah ini belum dibuat. File: `Dockerfile`, `docker-compose.yml`.

```yaml
# docker-compose.yml (gambaran)
services:
  web:       # Next.js (build produksi), port 3000
  api:       # Express, port 4000, menjalankan `prisma migrate deploy` saat start
  postgres:  # PostgreSQL 16, volume pgdata
  nginx:     # reverse proxy + SSL Let's Encrypt, melayani /uploads
volumes:
  pgdata:
  uploads:   # dipakai bersama oleh api (tulis) & nginx (baca)
```

- **Nginx (nanti):** `location /uploads/` membaca volume `uploads` dengan header cache panjang, `client_max_body_size 6m` (upload maksimal 5 MB + data form), lalu API dijalankan dengan `SERVE_UPLOADS=false`. Halaman undangan (`/<slug>`, `/preview/*`, `/demo/*`) dibatasi `limit_req` 120 request per menit per IP ([fitur 07](features/07-tampilan-undangan.md) aturan 11).
- **Backup:** `pg_dump` harian lewat cron di VPS, simpan 14 hari terakhir. Folder `uploads` juga ikut di-backup.
- **Variabel lingkungan API:** `DATABASE_URL`, `SESSION_SECRET`, `APP_KEY` (enkripsi PIN), `APP_URL`, `UPLOAD_DIR` (folder gambar, wajib bisa ditulis), `SERVE_UPLOADS` (Express menyajikan `/uploads`, default `true`), `TZ=Asia/Jakarta`.
- **Variabel lingkungan web:** `API_INTERNAL_URL` (alamat API dari server Next.js) dan `APP_URL` (sama dengan API; dipakai untuk URL absolut `og:image`/`og:url`, [fitur 07](features/07-tampilan-undangan.md) aturan 4). Divalidasi saat server Next.js start (`src/instrumentation.ts`).

## 7. Saat Aplikasi API Dijalankan

1. Menjalankan migrasi database.
2. **Sinkronisasi template:** membaca `packages/shared/templates/registry.ts`, lalu membuat baris baru di tabel `templates` untuk template yang belum ada (harga 0, nonaktif). Template yang tidak lagi ada di registry ditandai `isAvailable = false`.
3. **Sinkronisasi kategori:** untuk setiap kategori di registry, membuat baris `category_settings` (pesan WA default) dan **undangan demo** jika belum ada.
4. **Folder upload:** memastikan `UPLOAD_DIR` ada dan bisa ditulis; jika tidak, API berhenti dengan pesan jelas.
5. **Pembersihan media yatim:** dijadwalkan 5 menit setelah start, lalu setiap 24 jam ([fitur 05](features/05-media.md) aturan 15).
