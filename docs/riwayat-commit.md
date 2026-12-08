# Riwayat Commit

Gambaran garis besar setiap commit: apa yang dibuat, di mana letaknya, dan hal yang masih terbuka. Detail kode dibaca langsung dari repository (`git show <hash>`). Kebutuhan bisnis ada di [`docs/features/`](features/).

Commit terbaru di atas. Setiap commit baru menambah satu entri dengan format yang sama.

---

## `f7e0044` — Template & template pertama Elegan 01 (fitur 03)

**Tanggal:** 8 Desember 2026 · **Kebutuhan:** [`features/03-template.md`](features/03-template.md)

**Garis besar**
- **Registry template di shared** (`packages/shared/src/templates/`): metadata template (slug, nama, kategori, urutan section) plus aturan yang diuji (`sectionOrder` lengkap, tanpa duplikat, cover pertama).
- **Database:** tabel `templates` (harga, status aktif, `isAvailable`) dengan 3 CHECK constraint; migrasi `20261208055857_templates`.
- **API** (`apps/api/src/features/template/`): `syncTemplates()` saat start (template baru → harga 0, nonaktif; template yang hilang dari kode → tidak tersedia & nonaktif), `GET /api/admin/templates?category=&active=`, `PUT /api/admin/templates/:slug` (aktivasi ditolak jika harga 0).
- **Inti renderer `_core`** (`apps/web/src/templates/_core/`): kontrak `TemplateModule`/`SectionProps`, `InvitationRenderer`, `CoverGate`, `MusicPlayer`, hook countdown/RSVP/salin, komponen dasar tanpa gaya.
- **Template Elegan 01** (`apps/web/src/templates/pernikahan/elegan-01/`): 12 section, tema gading & emas, CSS ter-scope `.tpl-elegan-01`; gambar di `apps/web/public/templates/elegan-01/`.
- **Halaman:** `/admin/template` (edit harga langsung, toggle aktif, salin link demo) dan `/demo/[template]` (sementara, memakai `demoContent` dari kode).
- **Pendukung:** skema RSVP di shared (untuk fitur 09), komponen `Switch`, hook `useCopyToClipboard`, `formatRupiah`, menu sidebar "Template", `templateCount` kategori kini dihitung dari registry, `pickEnabledSections()`, `Dockerfile` ikut menyalin `apps/web/public/`.

**Masih terbuka**
- `usedCount` selalu 0 dan halaman demo belum memakai undangan demo di database (menunggu fitur 04/07).
- Belum ada musik, Open Graph, dan endpoint RSVP publik (fitur 06, 07, 09).
- Halaman `/admin/template` dan perubahan `Dockerfile` belum diverifikasi manual (`docker compose up -d --build`, lalu buka `/templates/elegan-01/thumbnail.jpg`).

---

## `2f77928` — Kategori & section (fitur 02)

**Tanggal:** 8 Desember 2026 · **Kebutuhan:** [`features/02-kategori-section.md`](features/02-kategori-section.md)

**Garis besar**
- **Kontrak kategori di shared** (`packages/shared/src/categories/`): `defineSection`/`defineCategory` bertipe kuat (`ContentOf`), pembuat field, validasi konten mode draf & penuh dari satu `build(mode)`, serta `validateContent` untuk aturan lintas section (countdown ↔ acara).
- **Kategori Pernikahan:** 12 section, ringkasan, pesan WA default, konten demo.
- **Database:** tabel `category_settings` (pesan WA default + siapa yang mengubah); migrasi `20261208040401_category_settings`.
- **API** (`apps/api/src/features/category/`): `syncCategories()` saat start, 3 endpoint admin (daftar, detail, ubah pesan WA). Pesan WA maksimal 1000 karakter, tidak boleh kosong, wajib berisi `{link_undangan}`.
- **Fondasi API:** router `/api/admin` dengan satu `requireAdmin` untuk semua endpoint admin; `ApiErrorDetail.section`; unit test di paket shared.
- **Web:** halaman `/admin/kategori` dan `/admin/kategori/[code]`; layout admin dengan sidebar (fitur dashboard) menggantikan `AdminHeader`; komponen UI `textarea`, `table`, `badge`, `load-error`; helper `formatDateTime`.

**Masih terbuka**
- Undangan demo belum dibuat, tombol "Edit Demo" nonaktif (fitur 04).
- Validasi konten belum dipakai endpoint mana pun (fitur 04).

---

## `7d43f45` — Port PostgreSQL development 5433

**Tanggal:** 8 Desember 2026

**Garis besar**
- Port host PostgreSQL development diganti dari 5432 ke 5433 karena 5432 sudah dipakai proyek lain. Port di dalam container tetap 5432.
- File: `docker-compose.dev.yml`, `apps/api/.env.example`, `apps/api/vitest.config.ts`, `README.md`.
- `AdminHeader.tsx` (sudah tidak dipakai) ikut dihapus.

---

## `b623970` — Commit awal: dokumen kebutuhan, fondasi, auth admin, Docker

**Tanggal:** 7–8 Desember 2026 · **Kebutuhan:** [`features/01-auth-admin.md`](features/01-auth-admin.md)

**Garis besar**
- **Dokumen kebutuhan:** kuesioner, overview, arsitektur, model data, dan spesifikasi fitur 01–13 di `docs/`.
- **Monorepo pnpm:** `apps/api` (Express + Prisma + PostgreSQL), `apps/web` (Next.js), `packages/shared` (skema Zod, tipe, konstanta bersama).
- **Fondasi API:** konfigurasi env tervalidasi, `AppError` + error handler JSON, CSRF guard (cek header Origin), session di database (tabel `sessions`), test integrasi dengan database `come_test`.
- **Fondasi web:** HTTP client, React Query provider, komponen UI dasar, helper error form.
- **Auth admin** (fitur 01): login, logout, cek sesi, ganti password, rate limit login di memori; setiap request admin mengecek ulang admin masih aktif. Akun admin hanya dibuat lewat CLI (`admin:create`, `admin:deactivate`). Halaman `/admin/login` dan `/admin/akun`.
- **Docker:** satu image aplikasi, tiga container (`web`, `api`, `postgres`); `docker-compose.dev.yml` hanya untuk PostgreSQL development. Env `COOKIE_SECURE` agar login tetap jalan di container tanpa HTTPS.

**Masih terbuka**
- Nginx + SSL dan backup otomatis belum dibuat.
- Rate limiter di memori (reset saat restart, tidak cocok untuk banyak proses).
- Belum ada test komponen React.
