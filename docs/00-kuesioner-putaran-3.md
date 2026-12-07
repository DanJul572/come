# Kuesioner Putaran 3 (Terakhir)

> Jawaban putaran 2 sudah jelas. Ada dua perubahan besar:
> 1. **Stack berubah** menjadi Next.js + Express.js + PostgreSQL di VPS.
> 2. **Pembayaran sepenuhnya di luar aplikasi.** Admin yang mengaktifkan dan menonaktifkan undangan.
>
> Perubahan itu memunculkan beberapa pertanyaan baru, terutama soal teknis backend. Seperti sebelumnya,
> setiap pertanyaan disertai **rekomendasi**; cukup tulis *"setuju"* jika sependapat.
> Setelah putaran ini, saya langsung menulis dokumentasi per fitur.

---

## 1. Pembaruan Ringkasan Pemahaman

### Alur utama (versi revisi)

```
1. Customer menghubungi admin (di luar aplikasi)
2. Admin mengirim beberapa link demo: domain.com/demo/<slug-template>
   → konten contoh sama, template berbeda
3. Customer memilih template
4. Admin membuat undangan: pilih template, isi form, toggle section,
   tentukan slug URL dan tanggal berakhir
5. Admin mengirim link PREVIEW ke customer untuk dicek (undangan belum aktif)
6. Customer membayar di luar aplikasi dan mengirim bukti ke admin (WA/email/dll.)
7. Admin mengaktifkan undangan, lalu memberikan link kelola + PIN ke customer
8. Customer di halaman kelola: input tamu (manual/CSV), edit pesan WA,
   klik "Kirim" per tamu, melihat rekap kehadiran (RSVP)
9. Tamu membuka link personal → melihat undangan, mengisi RSVP, melihat amplop digital
10. Lewat tanggal berakhir → halaman "Undangan sudah berakhir".
    Admin masih bisa mengubah tanggal berakhir.
```

### Perubahan dari draf sebelumnya

| Topik | Sebelumnya | Sekarang |
|---|---|---|
| Backend | Laravel | **Express.js**, struktur per fitur seperti frontend |
| Database | SQLite | **PostgreSQL** |
| Hosting | Shared hosting | **VPS** |
| Pembayaran | Upload bukti di aplikasi / Midtrans | **Di luar aplikasi.** Di dashboard hanya ada harga per template dan tombol aktif/nonaktif. Midtrans ditunda. |
| Musik | Upload MP3 | Koleksi musik berupa **link file .mp3**, bisa ditambah admin |

**Jawaban (koreksi jika ada yang keliru):** ya.


---

## A. Aktivasi, Preview & Masa Aktif

### A1. Status undangan
Usulan status:

| Status | Arti | Link publik `domain.com/<slug>` | Link preview | Halaman kelola customer |
|---|---|---|---|---|
| **Draf** | Sedang disiapkan admin, belum dibayar | Tidak bisa dibuka (404) | Bisa, dengan tanda "PREVIEW" | Belum bisa |
| **Aktif** | Sudah dibayar dan diaktifkan admin | Bisa | Bisa | Bisa |
| **Nonaktif** | Dinonaktifkan manual oleh admin | Halaman "Undangan tidak aktif" | Bisa | Tidak bisa |
| **Berakhir** | Sudah lewat tanggal berakhir (otomatis) | Halaman "Undangan sudah berakhir" | Bisa | Hanya baca (lihat rekap RSVP, tidak bisa kirim/ubah) |

**Rekomendasi:** seperti tabel di atas.

**Jawaban:** ya.


### A2. Link preview untuk customer
**Rekomendasi:** link preview terpisah dari halaman kelola, berbentuk `domain.com/preview/<kode-acak>`, tanpa PIN. Link ini bisa dibuka kapan saja (termasuk sebelum aktif) dan diberi tanda "PREVIEW". RSVP di halaman preview tidak menyimpan data.

**Jawaban:** ya.


### A3. Pencatatan pembayaran
Karena pembayaran di luar aplikasi, apakah admin perlu mencatat pembayarannya di dashboard?
- **(a)** Tidak perlu. Cukup tombol aktif/nonaktif.
- **(b)** Catatan sederhana: nominal (default dari harga template), tanggal bayar, metode (transfer/tunai/lainnya), catatan, dan foto bukti (opsional). Berguna untuk rekap pendapatan.

**Rekomendasi:** (b), tetapi tidak wajib diisi untuk mengaktifkan undangan.

**Jawaban:** ya.


### A4. Data customer
Apakah perlu daftar customer tersendiri (satu customer bisa punya beberapa undangan), atau cukup data pemesan disimpan di setiap undangan?

**Rekomendasi:** cukup di setiap undangan: nama pemesan dan nomor WA pemesan. Lebih sederhana, dan jarang satu customer memesan berkali-kali.

**Jawaban:** ya.


### A5. Halaman utama dashboard admin
Informasi apa yang ingin dilihat pertama kali saat admin login?

**Rekomendasi:**
- Jumlah undangan per status (Draf, Aktif, Nonaktif, Berakhir)
- Undangan yang akan berakhir dalam 7 hari
- Total pendapatan bulan ini (jika A3 memilih b)

**Jawaban:** ya


---

## B. Kategori, Demo & Musik

### B1. Cara menambah kategori baru
Karena setiap kategori punya form dan section yang berbeda, kategori baru perlu dirancang oleh developer.

**Rekomendasi:** kategori dan skema field-nya didefinisikan di **kode** (oleh developer). Di dashboard, admin hanya bisa melihat daftar kategori dan mengatur pesan WA default per kategori. Admin tidak bisa membuat kategori baru dari dashboard.

**Jawaban:** ya.


### B2. Data demo dikelola di mana?
**Rekomendasi:** setiap kategori punya satu **undangan demo** yang disimpan di database dan diedit dengan form yang sama seperti undangan biasa. Semua template di kategori itu memakai data demo tersebut di `domain.com/demo/<slug-template>`. RSVP di halaman demo tidak menyimpan data.

**Jawaban:** ya.


### B3. Koleksi musik
**Rekomendasi:** admin mengelola daftar musik (judul + URL file .mp3) di dashboard. Saat mengisi undangan, admin memilih satu musik dari daftar dan bisa mematikan musik. Musik mulai diputar saat tamu menekan tombol "Buka Undangan" (browser tidak mengizinkan musik berbunyi otomatis sebelum ada interaksi).

**Jawaban:** ya.


---

## C. Tamu & RSVP

### C1. RSVP dikirim lebih dari sekali
**Rekomendasi:**
- **Tamu dengan link personal** (kode unik): satu tamu hanya punya satu RSVP. Jika mengisi lagi, jawaban sebelumnya diperbarui.
- **Tamu dengan link bebas** (`?to=Nama`): setiap pengisian dicatat sebagai entri baru dan ditandai "tamu tidak terdaftar".

**Jawaban:** ya.


### C2. Batas waktu RSVP
Apakah perlu tanggal batas pengisian RSVP (misalnya H-3 acara)?

**Rekomendasi:** opsional. Admin bisa mengisi batas waktu RSVP per undangan. Jika dikosongkan, RSVP bisa diisi sampai undangan berakhir.

**Jawaban:** ya.


### C3. Keamanan halaman kelola
**Rekomendasi:**
- PIN 6 digit dibuat otomatis oleh sistem saat undangan diaktifkan.
- Admin bisa melihat dan membuat ulang PIN (misalnya jika customer lupa atau link tersebar).
- Setelah 5 kali salah PIN, akses dikunci 15 menit.

**Jawaban:** ya.


---

## D. Teknis Backend (Express.js)

Express.js tidak punya struktur bawaan seperti Laravel, jadi beberapa pustaka perlu dipilih sejak awal.

### D1. Bahasa
**Rekomendasi:** **TypeScript** di frontend dan backend.

**Jawaban:** ya, gunakan typescript.


### D2. Struktur repository
- **(a)** **Monorepo**: satu repository berisi `apps/web` (Next.js), `apps/api` (Express), dan `packages/shared` (tipe data dan skema validasi yang dipakai bersama).
- **(b)** Dua repository terpisah.

**Rekomendasi:** (a). Skema field per kategori/section cukup ditulis sekali di `packages/shared`, lalu dipakai untuk form admin di frontend sekaligus validasi di backend, sehingga keduanya tidak pernah berbeda.

**Jawaban:** ya.


### D3. Pustaka utama backend
**Rekomendasi:**

| Kebutuhan | Pilihan |
|---|---|
| Akses database (ORM) | **Prisma** (skema dan migrasi database jelas, tipe otomatis) |
| Validasi input | **Zod** (sama dengan frontend, dari `packages/shared`) |
| Login admin | Session berbasis cookie (httpOnly), password di-hash dengan bcrypt |
| Pengolahan gambar | **sharp** (kompres ke WebP, resize) |
| Upload file | **multer** |
| Membaca CSV | **papaparse** atau **csv-parse** |

Jika Anda punya preferensi lain (misalnya Drizzle/Sequelize, JWT), tulis di sini.

**Jawaban:** ya sudah cukup.


### D4. Pustaka utama frontend
**Rekomendasi:** Next.js (App Router), TanStack Query (untuk folder `queries/`), React Hook Form + Zod (form), Tailwind CSS (styling), dan shadcn/ui (komponen dashboard admin).

**Jawaban:** ya, sudah cukup.


### D5. Deployment di VPS
**Rekomendasi:** Docker Compose berisi tiga layanan (web, api, postgres), dengan Nginx di depan sebagai reverse proxy dan SSL gratis dari Let's Encrypt. File upload disimpan di folder VPS yang di-mount ke container, dan database di-backup otomatis setiap hari.

**Jawaban:** ya.


### D6. Akun admin
**Rekomendasi:** admin pertama dibuat lewat perintah/seed saat instalasi. Setelah itu, admin bisa menambah, menonaktifkan, dan mereset password admin lain dari dashboard. Login dengan email + password.

**Jawaban:** admin hanya bisa diinput langsung oleh developer lewat database, mereka hanya bisa ubah password mereka sendiri.


---

## E. Draf Struktur Backend (Express.js, per fitur)

Polanya disamakan dengan frontend: satu folder per fitur, isi folder seragam.

```
apps/api/src/
├── features/
│   ├── auth/
│   │   ├── auth.routes.ts        # definisi endpoint
│   │   ├── auth.controller.ts    # terima request, panggil service, kirim response
│   │   ├── auth.service.ts       # logika bisnis
│   │   ├── auth.repository.ts    # query database (Prisma)
│   │   ├── auth.schema.ts        # validasi input (Zod, re-export dari shared)
│   │   ├── auth.types.ts
│   │   └── index.ts              # pintu keluar fitur (router)
│   ├── admin-user/
│   ├── category/
│   ├── template/                 # daftar template + harga
│   ├── invitation/               # CRUD undangan, status, aktivasi
│   ├── media/                    # upload & kompres gambar
│   ├── music/
│   ├── guest/                    # tamu + import CSV
│   ├── rsvp/
│   ├── whatsapp/                 # pesan WA + penanda status kirim
│   ├── customer-portal/          # akses link + PIN
│   ├── public-invitation/        # data untuk halaman publik, demo, preview
│   └── payment/                  # catatan pembayaran (jika A3 = b)
├── shared/
│   ├── middlewares/              # auth admin, auth PIN, error handler, rate limit
│   ├── lib/                      # prisma client, logger, config
│   └── utils/
├── app.ts
└── server.ts

packages/shared/src/
├── categories/
│   └── pernikahan/
│       ├── sections.ts           # skema field tiap section (Zod)
│       └── index.ts
├── types/
└── constants/
```

### E1. Apakah struktur backend ini sudah sesuai?
Koreksi nama file/folder jika Anda punya konvensi sendiri (misalnya folder `controllers/` di dalam fitur, bukan file `*.controller.ts`).

**Jawaban:** ya, sudha cukup.


---

## Catatan Tambahan

**Catatan:** no.

