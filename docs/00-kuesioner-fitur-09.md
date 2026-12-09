# Kuesioner Fitur 09 — RSVP

> Spesifikasi [features/09-rsvp.md](features/09-rsvp.md) sudah menjelaskan form, aturan pengisian ulang, batas
> waktu, rekap, dan ekspor CSV. Saat dicocokkan dengan model data dan kode fitur 01–08, ada beberapa hal yang
> bertentangan dengan UI yang sudah ada, belum diputuskan, atau berisiko di dunia nyata (keamanan kode tamu, CSV
> di Excel). Setiap pertanyaan disertai **rekomendasi**; cukup tulis *"setuju"* jika sependapat. Setelah kuesioner
> ini dijawab, spesifikasi 09 diperbarui lalu pembangunan dimulai.

---

## Kondisi Sekarang

| Bagian | Rencana di dokumen | Kondisi di kode |
|---|---|---|
| Skema form (`name`, `attendance`, `pax`, `TIDAK_HADIR` → 0) | `packages/shared` | **Sudah ada** (`createRsvpSchema` di `schemas/rsvp.ts`, dengan test) sejak fitur 03 |
| `useRsvpForm` | State, validasi, kirim/simulasi | **Sudah ada**. Kirim di mode publik, simulasi di demo/preview, form tertutup saat 403. **Belum** mengisi jawaban sebelumnya dan tombol "Perbarui Konfirmasi" |
| Section `Rsvp` di template | Komponen template | **Sudah ada** di `elegan-01`. Setelah sukses selalu menampilkan tombol "Ubah Jawaban" (lihat B1) |
| `rsvp.open` di API publik | Aturan 3 & 4 | **Sudah ada** (`isRsvpOpen` di `public-invitation.service.ts`) sejak fitur 07 |
| `rsvp_deadline`, `rsvp_max_pax` | Kolom `invitations` | **Sudah ada**, diisi dari tab Pengaturan (deadline 23:59:59 WIB) |
| `findGuestByCode`, `toCsv()`, `escapeCsvCell()` | Dipakai ulang | **Sudah ada** sejak fitur 08 |
| Tabel `rsvps` | [02-model-data §2.9](02-model-data.md#29-rsvps) | **Belum ada** di `schema.prisma` |
| API publik `POST/GET …/rsvp` | 2 endpoint | Belum ada. Saat ini tamu yang mengirim RSVP mendapat pesan "Gagal mengirim" |
| API admin `…/rsvps` | list, summary, export, delete | Belum ada |
| API portal `/api/portal/:token/rsvps` | 3 endpoint | Belum ada. **`requirePortal` baru dibuat di fitur 11** |
| Kolom & filter RSVP di daftar tamu | `GuestManager`, `GET …/guests` | Belum ada (catatan di `GuestTable.tsx`) |
| Tab "RSVP" di detail undangan | Dashboard admin | Belum ada. Tab sekarang: Konten · Pengaturan · Tamu · Akses Customer |
| Rate limit per IP | 10 RSVP/menit | `express-rate-limit` sudah dipakai fitur 01 & 05; `trust proxy` dibaca dari env `TRUST_PROXY` |

---

## A. Ketergantungan & Lingkup

### A1. API portal sebelum fitur 11
Endpoint `/api/portal/:token/rsvps` butuh `requirePortal`, yang baru dibuat di fitur 11.

**Rekomendasi:** sama seperti fitur 08 (kuesioner 08 A1):
- Fitur 09 hanya membuat **API admin** dan tab RSVP di dashboard admin.
- `rsvp.service.ts` menerima aktor (`admin`/`customer`). Aktor customer bisa melihat daftar, rekap, dan CSV saat
  undangan **AKTIF** maupun **BERAKHIR**, tetapi **tidak bisa menghapus** (aturan 7). Aturan ini diuji di service.
- Komponen web (`RsvpSummaryCards`, `RsvpTable`, `ExportButton`) menerima `scope` (`admin`/`portal`) dan
  `canDelete`, sehingga fitur 11 cukup menambah `rsvp.portal.routes.ts` dan memasang komponennya.

**Jawaban:** saya setuju


### A2. Undangan demo
Undangan demo tidak punya slug, jadi tidak bisa menerima `POST …/rsvp`. Spesifikasi belum menyebut endpoint
admin untuk undangan demo.

**Rekomendasi:** semua endpoint RSVP admin untuk undangan demo mengembalikan **404** (seperti endpoint tamu,
aturan 23 fitur 08), dan editor demo tidak punya tab RSVP.

**Jawaban:** saya setuju


### A3. Pembagian tahap
**Rekomendasi:** dua commit, seperti fitur 04, 05, dan 08:
- **09a — data & API:** migrasi tabel `rsvps`, endpoint kirim RSVP + rate limit, jawaban sebelumnya di API publik
  (B2), endpoint admin (daftar, rekap, CSV, hapus), field & filter `rsvp` di daftar tamu, test integrasi.
- **09b — web:** perubahan `useRsvpForm` dan section `Rsvp` (isi ulang, "Perbarui Konfirmasi", B1, B6), tab
  **RSVP** di detail undangan, kolom & filter RSVP di `GuestManager` (tabel dan kartu ponsel).

Urutan tab menjadi **Konten · Pengaturan · Tamu · RSVP · Akses Customer**.

**Jawaban:** saya setuju


---

## B. Form & Kirim RSVP

### B1. Tombol "Ubah Jawaban" untuk tamu link bebas
Setelah sukses, section `Rsvp` selalu menampilkan tombol "Ubah Jawaban". Untuk link bebas, setiap kiriman menjadi
**entri baru** (aturan 2), jadi tombol itu tidak mengubah jawaban, tetapi membuat entri ganda di rekap.

**Rekomendasi:**
- **Tamu terdaftar (`?g=`):** tombol "Ubah Jawaban" tetap ada. Form kembali terisi jawaban terakhir dan tombol
  kirim bertuliskan "Perbarui Konfirmasi".
- **Link bebas / tanpa parameter:** tombol "Ubah Jawaban" **tidak ditampilkan**. Pesan sukses ditambah kalimat
  *"Jika ingin mengubah jawaban, hubungi pengundang."* `useRsvpForm` mengembalikan flag `canEdit` agar template
  lain tidak perlu menebak aturan ini.

**Jawaban:** saya setuju


### B2. Mengisi ulang jawaban & keamanan kode tamu
Aturan 4 fitur 08 menyebut kode tamu bukan rahasia karena *"yang bisa dilihat dengan menebak kode hanya nama
tamu"*. Dengan RSVP, kode yang tertebak juga membuka jawaban kehadiran dan bisa dipakai menimpa jawaban tamu itu.
Peluang menebak kecil (31⁶ ≈ 887 juta kombinasi, ≤ 1.000 tamu per undangan), tetapi `GET …/rsvp?g=` dipanggil
langsung dari browser, sedangkan kuesioner 07 menetapkan GET publik **tanpa** limiter per IP di API.

**Rekomendasi:**
- **Tidak membuat** endpoint `GET /api/public/invitations/:slug/rsvp?g=`. Jawaban sebelumnya ikut di respons
  halaman publik: `guest: { name, code, rsvp: { attendance, pax } | null }`. Halaman itu dimuat server Next.js
  (`no-store`), jadi sudah dilindungi `limit_req` Nginx (kuesioner 07) dan tidak perlu satu request tambahan.
- `POST …/rsvp` tetap dibatasi rate limit (B5).
- Kalimat di aturan 4 fitur 08 diperbarui: menebak kode membuka nama dan jawaban RSVP tamu itu, dan menebak
  dibatasi rate limit halaman publik (Nginx) dan kirim RSVP (API).

**Jawaban:** saya setuju


### B3. Kasus khusus saat kirim
Spesifikasi belum mengatur beberapa respons `POST …/rsvp`.

**Rekomendasi:**
- Slug tidak ada atau undangan **DRAF** → **404** (sama seperti halaman publik).
- Undangan **NONAKTIF/BERAKHIR**, section `rsvp` nonaktif, atau lewat `rsvp_deadline` → **403 `RSVP_CLOSED`**.
- `guestCode` dikirim tetapi **tidak ditemukan** di undangan itu (misalnya tamu dihapus setelah halaman dibuka) →
  RSVP disimpan sebagai **entri tidak terdaftar** dengan nama yang dikirim, bukan ditolak, agar jawaban tamu
  tidak hilang.
- `guestCode` ditemukan → `name` diambil dari data tamu (aturan 1), nama yang dikirim diabaikan.
- Validasi memakai `createRsvpSchema(rsvp_max_pax)` yang sama dengan browser; error field dikirim sebagai 422.

**Jawaban:** saya setuju


### B4. Kiriman bersamaan dari tamu terdaftar
Dua kiriman hampir bersamaan dari link yang sama bisa sama-sama melihat "belum ada RSVP" lalu sama-sama insert.

**Rekomendasi:** simpan RSVP tamu terdaftar dengan **upsert** pada indeks unik `guest_id`
(`INSERT … ON CONFLICT (guest_id) DO UPDATE`), sehingga hasil akhirnya selalu satu baris dengan jawaban terakhir.
Tabel `rsvps` punya `created_at` dan `updated_at` (aturan umum model data) dan index `(invitation_id, updated_at)`.

**Jawaban:** saya setuju


### B5. Kunci rate limit
Banyak pengguna seluler di Indonesia berbagi satu IP publik (CGNAT). Limit 10/menit per IP untuk **semua**
undangan bisa membuat tamu dari undangan berbeda saling menghabiskan kuota.

**Rekomendasi:**
- Kunci limit = **IP + slug** (IPv6 dikelompokkan dengan `ipKeyGenerator`, seperti login), 10 kiriman per menit.
- Pesan 429: *"Terlalu banyak percobaan. Coba lagi dalam 1 menit."*
- Catatan di `01-arsitektur.md`: `TRUST_PROXY` wajib diisi di server produksi; jika tidak, semua tamu terbaca
  memakai IP Nginx dan berbagi satu kuota.

**Jawaban:** saya setuju


### B6. Spam dari link bebas
Link bebas bisa diisi siapa saja berkali-kali. Hanya admin yang bisa menghapus (aturan 7), jadi customer melihat
entri spam di rekap sampai admin menghapusnya.

**Rekomendasi:**
- Tambah **honeypot**: field tersembunyi `website` di form (disediakan `useRsvpForm`, tidak terlihat dan tidak bisa
  di-tab). Jika terisi, API membalas sukses tanpa menyimpan.
- Aturan 7 tetap: customer tidak bisa menghapus. Di portal ditampilkan info *"Ada entri yang tidak dikenal?
  Hubungi admin untuk menghapusnya."*
- CAPTCHA tidak dipakai di tahap 1.

**Jawaban:** saya setuju


---

## C. Rekap & Daftar

### C1. Nama setelah tamu diganti atau dihapus
`rsvps.name` disimpan saat tamu mengirim RSVP. Jika admin kemudian mengubah nama tamu, daftar RSVP bisa
menampilkan nama lama. Aturan 6 juga meminta nama tetap ada setelah tamu dihapus.

**Rekomendasi:** saat nama tamu diubah (`PUT …/guests/:guestId`), `rsvps.name` miliknya ikut diperbarui dalam
transaksi yang sama. Daftar, rekap, dan CSV selalu memakai `rsvps.name`, sehingga nama tetap benar setelah tamu
dihapus (`guest_id` menjadi null).

**Jawaban:** saya setuju


### C2. Daftar respons
Spesifikasi menyebut query `attendance`, `registered`, `q`, `page`, tetapi belum menentukan ukuran halaman,
urutan, dan cakupan pencarian.

**Rekomendasi:**
- `attendance`: `all`/`HADIR`/`TIDAK_HADIR`/`RAGU`. `registered`: `all`/`yes`/`no`.
- `q` minimal 2 karakter, mencari di **nama** (tidak peka huruf besar/kecil) dan **nomor HP** tamu terdaftar
  (dinormalisasi seperti aturan 21 fitur 08).
- `pageSize` default 50, maksimal 100. Urutan: **jawaban terbaru di atas** (`updated_at DESC`, lalu `id`).
- Setiap baris: nama, terdaftar/tidak, nomor HP (jika terdaftar), kehadiran, jumlah orang, waktu respons, dan
  tombol hapus (admin saja, dengan konfirmasi yang menyebut nama).
- Di bawah 1024 px tabel berganti menjadi kartu dengan "Muat lebih banyak", sama seperti daftar tamu.

**Jawaban:** saya setuju


### C3. Kartu rekap
Tabel Rekap di spesifikasi punya 5 angka, sedangkan §8 menyebut 4 kartu.

**Rekomendasi:** 4 kartu: **Hadir** ("45 respons · 82 orang"), **Masih Ragu** ("6 respons · 9 orang"),
**Tidak Hadir** ("12 respons"), **Belum Merespons** ("38 dari 101 tamu"). "Total respons" tampil sebagai baris
kecil di atas kartu. Rekap selalu menghitung semua RSVP undangan, bukan hasil filter.

**Jawaban:** saya setuju


### C4. Status RSVP di daftar tamu
**Rekomendasi:**
- Setiap item `GET …/guests` mendapat `rsvp: { attendance, pax, respondedAt } | null`.
- Filter `rsvp`: `all`/`responded`/`none`, ditambahkan ke toolbar `GuestManager` di samping filter status kirim.
- Kolom "RSVP" di tabel dan kartu ponsel: badge "Hadir · 2", "Ragu · 1", "Tidak Hadir", atau "—".
- Penghitung "Total X tamu · Y sudah dikirim" tidak berubah; jumlah yang sudah merespons ada di tab RSVP.

**Jawaban:** saya setuju


---

## D. Ekspor CSV

### D1. Kolom `nomor_hp`
Nomor disimpan sebagai `6281234567890`. Excel membaca angka panjang ini sebagai bilangan dan menampilkannya
sebagai `6,28123E+12`, masalah yang sama dengan aturan 15 fitur 08.

**Rekomendasi:** `nomor_hp` ditulis dalam format tampilan `formatPhone()` (`0812-3456-7890`), yang dibaca Excel
sebagai teks. Kolom kosong untuk tamu tidak terdaftar.

**Jawaban:** saya setuju


### D2. Pemisah kolom
`toCsv()` memakai koma. Excel dengan pengaturan wilayah Indonesia memakai `;` sebagai pemisah daftar, sehingga
CSV berpemisah koma bisa terbuka sebagai satu kolom saja. Baris `sep=,` di awal file memperbaikinya, tetapi
membuat Excel mengabaikan BOM UTF-8 (huruf seperti "é" rusak).

**Rekomendasi:** tetap **koma** dan `toCsv()` yang sama dengan unduhan baris gagal fitur 08, agar kedua unduhan
konsisten. Anda mengecek manual di Excel yang dipakai customer. Jika terbuka satu kolom, kedua unduhan diganti
bersama ke `;` di commit terpisah.

**Jawaban:** saya setuju


### D3. Isi kolom & cakupan
**Rekomendasi:**
- Header: `nama,terdaftar,nomor_hp,kehadiran,jumlah_orang,waktu_respons`.
- `terdaftar`: `ya`/`tidak`. `kehadiran`: label (`Hadir`, `Tidak Hadir`, `Masih Ragu`), bukan kode enum.
- `waktu_respons`: `updated_at` (jawaban terakhir), format `YYYY-MM-DD HH:mm` dalam **WIB**. Tanggal di nama file
  `rsvp-<slug>-<YYYYMMDD>.csv` juga WIB.
- Ekspor berisi **semua** RSVP undangan (tidak mengikuti filter di layar), urutan sama dengan daftar.
- Teks dilindungi dari formula Excel lewat `escapeCsvCell()` (aturan 19 fitur 08).

**Jawaban:** saya setuju


---

## E. Pengujian

### E1. Cakupan test
**Rekomendasi:**
- **Unit test shared:** skema RSVP (sudah ada) ditambah honeypot; format baris CSV RSVP.
- **Test integrasi API:**
  - tamu terdaftar mengirim dua kali → satu baris dengan jawaban terakhir, termasuk dua kiriman bersamaan (B4);
  - link bebas mengirim dua kali → dua entri tidak terdaftar;
  - `pax` di atas `rsvp_max_pax` ditolak; `TIDAK_HADIR` tersimpan dengan pax 0;
  - 403 `RSVP_CLOSED` untuk NONAKTIF/BERAKHIR, section nonaktif, lewat deadline; 404 untuk DRAF;
  - `guestCode` tidak ditemukan → entri tidak terdaftar (B3); honeypot terisi → sukses tanpa simpan;
  - rate limit 429 setelah 10 kiriman per IP + slug;
  - menghapus tamu yang sudah RSVP → RSVP tetap ada dengan nama dan tanpa `guest_id`; mengubah nama tamu → nama
    RSVP ikut berubah;
  - rekap (respons, jumlah orang, belum merespons), filter daftar, isi CSV dengan BOM;
  - `guest.rsvp` di API publik; field & filter `rsvp` di daftar tamu;
  - aktor customer tidak bisa menghapus (di service); endpoint undangan demo 404.
- **Cek manual oleh saya:** form RSVP di browser (link personal, link bebas, demo, preview), tab RSVP, kolom RSVP
  di tab Tamu.
- **Cek manual oleh Anda:** membuka CSV ekspor di Excel yang dipakai customer (D2).
- Dokumen yang diperbarui: spesifikasi 09 v2, model data `rsvps`, aturan 4 fitur 08 (B2), catatan `TRUST_PROXY`
  di `01-arsitektur.md` (B5), catatan route portal RSVP di fitur 11, dan `riwayat-commit.md`.

**Jawaban:** saya setuju
