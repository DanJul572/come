# Kuesioner Fitur 08 — Manajemen Tamu

> Spesifikasi [features/08-tamu.md](features/08-tamu.md) sudah menjelaskan data tamu, normalisasi nomor, kode tamu,
> import CSV, dan hak akses. Saat dicocokkan dengan model data dan kode fitur 01–07, ada beberapa hal yang belum
> diputuskan, bergantung pada fitur 09/10/11, atau berisiko di dunia nyata (terutama CSV dari Excel). Setiap
> pertanyaan disertai **rekomendasi**; cukup tulis *"setuju"* jika sependapat. Setelah kuesioner ini dijawab,
> spesifikasi 08 diperbarui lalu pembangunan dimulai.

---

## Kondisi Sekarang

| Bagian | Rencana di dokumen | Kondisi di kode |
|---|---|---|
| `normalizePhone()`, `formatPhone()` | `packages/shared/src/guest/phone.ts` | **Sudah ada** sejak fitur 04, lengkap dengan test |
| Alfabet & format kode tamu | `packages/shared/src/guest/code.ts` | **Sudah ada** (`GUEST_CODE_ALPHABET`, `isGuestCodeFormat`) sejak fitur 07. Pembuat kode acak **belum ada** |
| `findGuestByCode` (`?g=`) | Mencari di tabel `guests` | Masih selalu `null` di `public-invitation.service.ts` |
| Tabel `guests` + enum `source` | [02-model-data §2.8](02-model-data.md#28-guests) | **Belum ada** di `schema.prisma`. Model data tidak punya `created_at`/`updated_at` |
| API admin `/api/admin/invitations/:id/guests` | 7 endpoint | Belum ada |
| API portal `/api/portal/:token/guests` | 7 endpoint, dilindungi `requirePortal` | Belum ada. **`requirePortal`, session portal, dan halaman `/kelola/[token]` baru dibuat di fitur 11** |
| Status RSVP per tamu & filter `rsvp` | Kolom di tabel, filter di toolbar | Tabel `rsvps` **belum ada** (fitur 09) |
| Tombol "Kirim WA" & `sent_at` | Kolom di tabel | `renderMessage`/`buildWaLink` **belum ada** (fitur 10); `packages/shared/src/whatsapp/` baru berisi variabel pesan |
| Tab "Tamu" di detail undangan | Dashboard admin | `InvitationDetailView` baru punya tab Konten, Pengaturan, Akses Customer (komentar di kode sudah menyebut tab Tamu dari fitur 08) |
| Upload multipart | — | `multer` sudah dipakai fitur 05; `csrfGuard` sudah mengizinkan `multipart/form-data` |
| Parser CSV | — | **Belum ada** library CSV di `apps/api` |
| Link absolut | `https://domain.com/<slug>?g=<kode>` | API sudah punya `APP_URL` dan helper `appUrl()` di fitur undangan |

---

## A. Ketergantungan & Lingkup

### A1. API portal sebelum fitur 11
Endpoint `/api/portal/:token/guests` butuh `requirePortal` (cookie session portal + cek `pinVersion` + status),
yang menjadi inti fitur 11. Membangunnya setengah di fitur 08 berarti mendesain login PIN dua kali.

**Rekomendasi:** fitur 08 hanya membuat **API admin** dan tab Tamu di dashboard admin. Tetapi semuanya disiapkan
untuk dua jenis akses sejak awal:
- `guest.service.ts` menerima "aktor" (`{ kind: "admin", adminId }` atau `{ kind: "customer" }`) dan memeriksa
  aturan 15–16 (status yang boleh diubah) di service, bukan di route. Aktor juga menentukan nilai `source`.
- `GuestManager` di web menerima `scope` (`admin`/`portal`) dan prop `readOnly`, sehingga fitur 11 cukup
  menambah `guest.portal.routes.ts` dan memasang komponen di `/kelola/[token]`.
- Test service mencakup aturan aktor customer (AKTIF boleh ubah, BERAKHIR hanya baca), walaupun route-nya belum ada.

**Jawaban:** saya setuju


### A2. Status RSVP & filter `rsvp` sebelum fitur 09
Kolom "status RSVP", filter `rsvp=responded|none`, dan aturan 17 (RSVP tetap tersimpan saat tamu dihapus)
membutuhkan tabel `rsvps`.

**Rekomendasi:** tabel `rsvps` tetap dibuat di fitur 09. Di fitur 08:
- Respons daftar tamu **belum** memuat field RSVP; kolom & filter RSVP ditambahkan fitur 09 (catatan di spesifikasi 09).
- Aturan 17 diwujudkan fitur 09 lewat foreign key `rsvps.guest_id → guests ON DELETE SET NULL`. Kriteria
  penerimaan "menghapus tamu yang sudah RSVP tetap menyimpan RSVP-nya" dipindah ke fitur 09.

**Jawaban:** saya setuju


### A3. Kolom `sent_at`, filter `sent`, dan tombol Kirim WA sebelum fitur 10
**Rekomendasi:** kolom `sent_at` **dibuat sekarang** (bagian dari tabel `guests`), filter `sent=yes|no` dan
penghitung "120 sudah dikirim" langsung bekerja (semuanya 0 sampai fitur 10). Tombol **Kirim WA** dan endpoint
`/guests/:id/sent` dibuat di fitur 10. Fitur 08 menyediakan tombol **Salin Link** per tamu.

**Jawaban:** saya setuju


### A4. Pembagian tahap
**Rekomendasi:** dua commit, seperti fitur 04 dan 05:
- **08a — data & API:** migrasi tabel `guests`, skema request di shared, pembuat kode, CRUD + hapus massal +
  import CSV + contoh CSV, `findGuestByCode` di API publik, test integrasi.
- **08b — web:** tab "Tamu" di detail undangan (`GuestManager`, `GuestTable`/kartu ponsel, `GuestFormDialog`,
  `ImportCsvDialog`, `ImportReport`), nama tamu dari `?g=` tampil di halaman undangan.

**Jawaban:** saya setuju


---

## B. Data Tamu

### B1. Kolom waktu & urutan daftar
Model data `guests` tidak punya `created_at`/`updated_at`, sedangkan tabel lain punya. Spesifikasi juga belum
menentukan urutan daftar.

**Rekomendasi:**
- Tambah `created_at` dan `updated_at` (timestamptz) + index `(invitation_id, created_at)`.
- Urutan default: **terbaru ditambahkan di atas** (`created_at DESC`, lalu `id`), sehingga tamu susulan dan hasil
  import langsung terlihat. Baris hasil satu import mengikuti urutan di file.
- Tidak ada pilihan urutan lain di tahap 1.

**Jawaban:** saya setuju


### B2. Mengubah nomor tamu yang sudah dikirimi undangan
Jika nomor tamu diganti setelah status "sudah dikirim", pesan sebelumnya terkirim ke nomor lama.

**Rekomendasi:** saat **nomor** berubah, `sent_at` dikosongkan (kembali "belum dikirim") dan dialog edit
menampilkan pemberitahuan *"Status kirim akan direset karena nomor berubah."* Mengubah nama saja tidak mengubah
`sent_at`. Kode tamu tetap sama (aturan 4).

**Jawaban:** saya setuju


### B3. Batas 1.000 tamu saat ada simpanan bersamaan
Dua import (atau admin dan customer) yang berjalan bersamaan bisa sama-sama lolos pengecekan jumlah dan
melewati batas 1.000.

**Rekomendasi:** tambah tamu & import berjalan dalam satu transaksi yang **mengunci baris undangan**
(`SELECT … FOR UPDATE`) sebelum menghitung jumlah tamu. Cek duplikat nomor tetap dijaga indeks unik
`(invitation_id, phone)`; pelanggaran indeks karena balapan dijadikan error field 409 "Nomor sudah terdaftar".

**Jawaban:** saya setuju


### B4. Pembuatan kode & keamanan link personal
Ruang kode 31⁶ ≈ 887 juta, jadi tabrakan dalam satu undangan (≤ 1.000 tamu) sangat jarang. Kode juga bukan
rahasia kuat: siapa pun yang menebak kode hanya melihat nama tamu di sapaan.

**Rekomendasi:**
- Kode dibuat dengan `crypto.randomInt` (bukan `Math.random`). Saat insert gagal karena indeks unik
  `(invitation_id, code)`, coba lagi sampai 5 kali. Untuk import, kode dibuat di memori lalu dicek terhadap kode
  yang sudah ada sebelum insert massal.
- Kolom `code` tetap `varchar(8)` (cadangan jika panjang kode berubah), tanpa perubahan lain.
- Tidak ada perlindungan tambahan terhadap penebakan kode selain rate limit halaman publik di Nginx
  (keputusan A2 kuesioner 07). Nama tamu tidak dianggap data rahasia.

**Jawaban:** saya setuju


---

## C. Import CSV

### C1. Cara membaca CSV
CSV dari Excel bisa berisi tanda kutip (`"Ahmad, S.Pd"`), kutip ganda di dalam teks, dan baris baru di dalam
sel. Parser buatan sendiri yang hanya memecah per koma akan salah membaca nama bergelar.

**Rekomendasi:** pakai library **`csv-parse`** (sinkron, tanpa dependensi lain) di `apps/api`. Pemisah dideteksi
dari baris header: jika header mengandung `;` dan tidak mengandung `,`, pakai `;` (aturan 9). Pembacaan di
server saja; browser hanya mengecek ekstensi `.csv` dan ukuran ≤ 1 MB sebelum upload.

**Jawaban:** saya setuju


### C2. Encoding file dari Excel
Aturan 10 hanya menerima UTF-8, tetapi "Save As → CSV (Comma delimited)" di Excel Windows menyimpan dalam
**Windows-1252**, bukan UTF-8. Nama seperti "Andre Ésa" akan rusak tanpa pesan error.

**Rekomendasi:** baca sebagai UTF-8 (dengan atau tanpa BOM). Jika isi file **bukan UTF-8 yang valid**, baca ulang
sebagai Windows-1252 (`TextDecoder("windows-1252")`). Contoh CSV yang bisa diunduh disimpan sebagai UTF-8 dengan BOM
agar Excel membukanya dengan benar.

**Jawaban:** saya setuju


### C3. Nomor HP yang diubah Excel
Excel sering menyimpan nomor sebagai angka: `081234567890` menjadi `81234567890` (masih valid, aturan 2 menerima
awalan `8`), tetapi kolom yang sempit bisa tersimpan sebagai `6,28123E+12` (digit hilang, tidak bisa dipulihkan).

**Rekomendasi:** awalan `8` tetap diterima seperti sekarang. Nomor berbentuk notasi ilmiah (`E+`) ditolak dengan
alasan khusus: *"Nomor terbaca sebagai angka oleh Excel. Ubah format kolom nomor_hp menjadi Teks."* Dialog import
juga menampilkan tips singkat ini di bawah tombol "Unduh contoh".

**Jawaban:** saya setuju


### C4. Nama kolom header
Aturan 8 mewajibkan header `nama,nomor_hp`. Customer kemungkinan menulis "Nama", "No HP", "Nomor HP", atau "No WA".

**Rekomendasi:** header dicocokkan setelah dibuat huruf kecil dan spasi/`-` diganti `_`. Diterima juga beberapa
alias: kolom nama = `nama`, `name`, `nama_tamu`; kolom nomor = `nomor_hp`, `no_hp`, `nomor_wa`, `no_wa`, `hp`,
`whatsapp`, `phone`. Jika salah satu kolom tidak ditemukan, seluruh file ditolak (422) dengan pesan yang
menyebut header yang terbaca, misalnya *"Kolom nomor_hp tidak ditemukan. Header yang terbaca: Nama, Telepon."*

**Jawaban:** saya setuju


### C5. Laporan & "Unduh baris gagal"
Spesifikasi tidak mencantumkan endpoint untuk unduhan baris gagal.

**Rekomendasi:**
- File dibuat di **browser** dari `failed` pada respons import (tidak ada endpoint baru): kolom
  `nama,nomor_hp,alasan`, UTF-8 dengan BOM, pemisah koma. Karena kolom tambahan diabaikan (aturan 8), file ini
  bisa langsung diperbaiki lalu diimport ulang.
- Nomor baris di laporan mengikuti nomor baris di Excel (header = baris 1, data pertama = baris 2).
- Laporan menampilkan maksimal 100 baris gagal di layar; selebihnya hanya ada di file unduhan.
- **Perlindungan formula Excel:** nama yang diawali `=`, `+`, `-`, `@` diberi awalan `'` saat ditulis ke CSV
  unduhan (nomor HP tidak, karena `+62…` adalah nomor sah). Aturan yang sama dipakai ulang oleh ekspor RSVP (fitur 09).

**Jawaban:** saya setuju


### C6. Baris duplikat & kuota di tengah file
**Rekomendasi:**
- Nomor yang muncul dua kali di file: **kemunculan pertama disimpan**, berikutnya gagal "Nomor duplikat di file
  (sama dengan baris N)".
- Jika kuota 1.000 habis di tengah file, baris valid sampai kuota disimpan, sisanya gagal "Melebihi batas 1.000 tamu".
- File dengan header saja (tanpa baris data) ditolak dengan pesan "File tidak berisi data tamu".
- File lebih dari 1.000 baris data ditolak seluruhnya sebelum diproses (aturan 7), bukan diproses sebagian.

**Jawaban:** saya setuju


---

## D. API & Tampilan

### D1. Pencarian
**Rekomendasi:** `q` mencari di **nama** (tidak peka huruf besar/kecil, `ILIKE`) dan **nomor**. Jika `q` berisi
angka, `q` dinormalisasi dulu dengan aturan awalan yang sama (`0812…` → `62812…`) agar customer bisa mencari
dengan format yang biasa diketik. Minimal 2 karakter.

**Jawaban:** saya setuju


### D2. Halaman daftar
**Rekomendasi:** `pageSize` default **50**, maksimal **100**. Penghitung "Total X tamu · Y sudah dikirim" selalu
menghitung semua tamu undangan, bukan hasil filter. Di ponsel memakai tombol "Muat lebih banyak", di desktop
nomor halaman (sama seperti daftar undangan).

**Jawaban:** saya setuju


### D3. Link personal saat undangan belum AKTIF
Admin bisa mengelola tamu saat DRAF (aturan 15), tetapi link `?g=` baru menampilkan undangan setelah AKTIF.

**Rekomendasi:** tombol "Salin Link" tetap ada di semua status. Saat status bukan AKTIF, tab Tamu menampilkan
info *"Link personal baru bisa dibuka tamu setelah undangan aktif."*

**Jawaban:** saya setuju


### D4. Undangan demo & hapus massal
**Rekomendasi:**
- Semua endpoint tamu untuk undangan demo mengembalikan **404** (seperti undangan yang tidak ada), dan editor demo
  tidak punya tab Tamu.
- `bulk-delete` menerima maksimal 1.000 id; id yang bukan milik undangan itu diabaikan; respons `{ deleted: n }`.
- Konfirmasi hapus satu tamu menyebut namanya; hapus massal menyebut jumlahnya.

**Jawaban:** saya setuju


### D5. Posisi tab di detail undangan
**Rekomendasi:** urutan tab menjadi **Konten · Pengaturan · Tamu · Akses Customer**. Tab Tamu tidak ikut tanda ●
"perubahan belum disimpan", karena setiap aksi tamu langsung tersimpan. Pesan WA (aturan 5 fitur 10) masuk ke tab
ini nanti di fitur 10.

**Jawaban:** saya setuju


---

## E. Pengujian

### E1. Cakupan test
**Rekomendasi:**
- **Unit test shared:** pembuat kode (alfabet, panjang), skema request tamu, pencocokan header & alias, deteksi
  pemisah, deteksi notasi ilmiah.
- **Unit test API:** pembaca CSV (kutip, `;`, BOM, Windows-1252, baris kosong, duplikat dalam file, kuota).
- **Test integrasi API:** CRUD, tolak nomor duplikat (termasuk balapan lewat indeks unik), batas 1.000, import
  300 baris dengan 10 bermasalah → 290 tersimpan, file tanpa header ditolak, demo 404, aturan aktor customer di
  service (A1), `?g=` di API publik mengembalikan nama tamu, dan kode tamu undangan A tidak berlaku di undangan B.
- **Cek manual oleh saya:** API lewat test; tab Tamu di browser dengan server dev.
- **Cek manual oleh Anda:** import CSV yang disimpan langsung dari Excel (Windows, versi Indonesia dengan `;`),
  tampilan kartu di ponsel.
- Dokumen yang diperbarui: spesifikasi 08 v2, model data `guests`, catatan di 09 (kolom/filter RSVP, FK
  `ON DELETE SET NULL`), 10 (tombol Kirim & endpoint `sent`), 11 (route portal tamu), dan `riwayat-commit.md`.

**Jawaban:** saya setuju
