# Kuesioner Fitur 12 — Catatan Pembayaran

> Spesifikasi [features/12-pembayaran.md](features/12-pembayaran.md) sudah menjelaskan tujuan, aturan nominal,
> tanggal, metode, bukti bayar, dan API. Saat dicocokkan dengan kode fitur 01–11, ada beberapa hal yang belum ada
> (tabel `payments`), belum rinci (kapan peringatan muncul, nominal default saat sudah ada DP, perilaku FK bukti
> bayar, rekap per bulan), atau perlu ditinjau ulang (bukti bayar di `/uploads` publik, keputusan tahap 1 fitur 05
> aturan 11). Setiap pertanyaan disertai **rekomendasi**; cukup tulis *"setuju"* jika sependapat. Setelah kuesioner
> ini dijawab, spesifikasi 12 diperbarui lalu pembangunan dimulai.

---

## Kondisi Sekarang

| Bagian | Rencana di dokumen | Kondisi di kode |
|---|---|---|
| Tabel `payments` + enum metode | §6, model data 2.10 | **Belum ada** di `schema.prisma`, perlu migrasi. Model data belum punya `created_at` / `updated_at` (lihat B1) |
| Upload gambar | Aturan 6 | **Sudah ada**: `POST /api/admin/media` (field `invitationId`), `ImageField` + `MediaUploadScope` yang memang disiapkan untuk form pembayaran (fitur 05 §8) |
| Pembersihan media yatim | Aturan 6 | **Sudah ada**, tetapi sumber rujukan baru konten (`findReferencedIds` di `media.cleanup.ts`, dengan komentar "fitur 12 adds payment proofs here") |
| Hapus undangan ikut menghapus pembayaran | Fitur 04 aturan 22 | Teks di UI & komentar **sudah** menyebut catatan pembayaran; cukup FK `ON DELETE CASCADE` |
| Harga template | Form & ringkasan | **Sudah ada** `templates.price` (rupiah, `Int`). Undangan tidak menyimpan salinan harga (lihat B5) |
| Tab Pembayaran | §8 | **Belum ada**. `InvitationDetailView` punya tab Konten, Pengaturan, Tamu, Pesan WA, RSVP, Akses Customer; komentarnya menyebut tab ini ditambahkan fitur 12 |
| Peringatan "Belum ada catatan pembayaran" | Aturan 8 | Belum ada. `InvitationDetail` belum membawa informasi pembayaran (lihat C2) |
| Portal & API publik tanpa data pembayaran | Kriteria | **Sudah dijaga**: `PortalInfo` sengaja tanpa harga/pembayaran (fitur 11 aturan 11) |
| Pendapatan bulan ini | Aturan 10, fitur 13 | Belum ada. Endpoint `GET /api/admin/dashboard/summary` milik fitur 13 (lihat A2) |

---

## A. Lingkup & Tahap

### A1. Pembagian tahap
**Rekomendasi:** dua commit, seperti fitur 08–11:
- **12a — API:** migrasi `payments`, `payment.service` (CRUD, validasi, bukti milik undangan), route admin,
  bukti bayar sebagai sumber rujukan di `media.cleanup.ts`, `paymentCount` di detail undangan (C2), fungsi
  pendapatan per bulan (A2), test integrasi, pembaruan dokumen.
- **12b — web:** tab Pembayaran (ringkasan, daftar, form dialog, lihat bukti), peringatan di header dan di dialog
  aktivasi (C3).

**Jawaban:** setuju


### A2. Rekap pendapatan per bulan
User story kedua: *"melihat total pendapatan per bulan"*. Fitur 13 hanya menampilkan **bulan ini** di dashboard,
dan endpoint-nya (`/api/admin/dashboard/summary`) milik fitur 13.

**Rekomendasi:** di fitur 12 cukup dibuat dan diuji fungsi `paymentService.revenueOfMonth(year, month)` →
`{ amount, count }` (bulan menurut Asia/Jakarta, undangan demo tidak dihitung). Kartu "Pendapatan Desember 2026"
dibuat di fitur 13 memakai fungsi ini. Halaman rekap lintas undangan (daftar semua pembayaran per bulan, pilih
bulan) **tidak** dibuat sekarang; bisa ditambah nanti tanpa mengubah tabel.

Alternatif: tambah menu **Pembayaran** di sidebar sekarang: pilih bulan → total + daftar semua catatan pembayaran
bulan itu (tanggal, undangan, nominal, metode), klik baris membuka detail undangan.

**Jawaban:** setuju


---

## B. Data & Aturan

### B1. Kolom tabel `payments`
Model data 2.10 belum punya waktu pembuatan/perubahan.

**Rekomendasi:**
- Tambah `created_at` dan `updated_at` (`timestamptz`), seperti tabel lain.
- `created_by` dan **`updated_by`** → `admins`, **nullable** dengan `ON DELETE SET NULL` (sama dengan
  `invitations.created_by`).
- `note` `varchar(500)`; `method` enum Postgres `payment_method`; `paid_at` `date`.
- CHECK di migrasi: `amount > 0 AND amount <= 100000000`.
- Indeks: `(invitation_id)` dan `(paid_at)` (untuk pendapatan per bulan).
- Mengubah/menghapus pembayaran **tidak** mengubah `invitations.updated_at` (dipakai sebagai versi simpan konten,
  fitur 04 aturan 26), karena tabelnya terpisah.

**Jawaban:** setuju


### B2. Bukti bayar: FK, validasi, dan pembersihan
**Rekomendasi:**
- `proof_media_id` → `media` dengan **`ON DELETE NO ACTION`**. Pembersihan yatim tidak akan menghapus media yang
  dirujuk (karena bukti bayar menjadi sumber rujukan), dan jika terjadi bentrok waktu, database menolak penghapusan
  sehingga bukti tidak hilang diam-diam (pembersihan mencoba lagi besok). Saat undangan dihapus, pembayaran dan
  media terhapus berantai dalam satu perintah, jadi `NO ACTION` (dicek di akhir perintah) tidak menghalangi.
- Simpan/ubah dengan `proofMediaId` yang tidak ada atau milik undangan lain → 422 di field `proofMediaId` dengan
  pesan yang sama seperti konten: *"Gambar tidak ditemukan, silakan upload ulang"*.
- Respons API mengembalikan bukti sebagai `{ mediaId, url }` (sama dengan bentuk `Image` di konten), sehingga
  `ImageField` bisa dipakai apa adanya.
- Mengganti/menghapus bukti, atau menghapus catatan pembayaran, **tidak** langsung menghapus file. Media lama
  menjadi yatim dan dibersihkan oleh pembersihan harian (fitur 05 aturan 13–15), sama seperti gambar konten.
- `findReferencedIds` ditambah: semua `proof_media_id` dari pembayaran milik undangan kandidat.

**Jawaban:** setuju


### B3. Bukti bayar tetap di `/uploads` publik?
Fitur 05 aturan 11 menunda keputusan ini ke fitur 12. Bukti transfer bisa memuat nama, nomor rekening sebagian, dan
nominal. File di `/uploads` bisa dibuka siapa pun yang **tahu URL-nya**, tetapi namanya UUID v4 acak dan URL-nya
hanya muncul di halaman admin.

**Rekomendasi:** **tetap** di `/uploads` seperti media lain (risiko rendah: URL tidak bisa ditebak dan tidak pernah
keluar dari admin). Folder privat + endpoint khusus admin menambah jalur penyimpanan, penyajian lewat Express, dan
konfigurasi Nginx tersendiri, sebanding dengan manfaatnya yang kecil saat ini.

Alternatif: bukti disimpan di folder terpisah yang **tidak** disajikan publik, dan dibuka lewat
`GET /api/admin/invitations/:id/payments/:paymentId/proof` (butuh session admin, `Cache-Control: private`).

**Jawaban:** setuju


### B4. Tanggal bayar
Aturan 3: tidak boleh di masa depan.

**Rekomendasi:**
- Format `YYYY-MM-DD`. "Masa depan" dibandingkan dengan **tanggal hari ini menurut Asia/Jakarta** (bukan UTC),
  sehingga pembayaran pukul 00.30 WIB tetap bisa dicatat untuk hari itu.
- Batas bawah: **1 Januari 2020**, hanya untuk mencegah salah ketik tahun (misalnya `0202`). Tidak dibatasi
  tanggal pembuatan undangan, karena customer bisa membayar sebelum admin membuat undangannya.
- Pesan: *"Tanggal bayar tidak boleh di masa depan"*.

**Jawaban:** setuju


### B5. Status undangan & undangan demo
**Rekomendasi:**
- Pembayaran bisa dicatat, diubah, dan dihapus untuk undangan dengan **status apa pun** (DRAF, AKTIF, NONAKTIF,
  BERAKHIR), misalnya DP sebelum diaktifkan atau perpanjangan setelah berakhir.
- Undangan **demo** → semua endpoint pembayaran 404 (demo tidak punya tab Pembayaran, fitur 04 aturan 24), sehingga
  demo otomatis tidak pernah masuk pendapatan.
- `paymentId` milik undangan lain → 404.

**Jawaban:** setuju


### B6. Nominal default & harga template
Undangan tidak menyimpan salinan harga; `templates.price` bisa diubah admin kapan saja. Spesifikasi: nominal default
= harga template. Untuk DP + pelunasan, default itu membuat admin selalu menghapus dan mengetik ulang.

**Rekomendasi:**
- Yang dipakai adalah **harga template saat ini**, dan ringkasan memberi label *"Harga template saat ini"*.
  Tidak ada salinan harga per undangan.
- Nominal default di form **Catat Pembayaran**:
  - belum ada catatan → harga template;
  - sudah ada catatan dan total < harga → **sisa** (harga − total), mis. DP Rp50.000 → default Rp100.000;
  - total ≥ harga (misalnya perpanjangan) → harga template;
  - harga template 0 → kosong.
- Form **ubah** selalu memakai nominal yang tersimpan.
- Tidak ada status lunas/belum lunas (di luar lingkup), ringkasan hanya menampilkan dua angka.

Alternatif: selalu harga template, sesuai spesifikasi saat ini.

**Jawaban:** setuju


### B7. Dua admin mengubah catatan yang sama
**Rekomendasi:** tanpa penguncian (yang terakhir menyimpan yang berlaku). Catatan pembayaran kecil dan jarang
diubah bersamaan; menghapus catatan yang sudah dihapus admin lain → 404 *"Catatan pembayaran tidak ditemukan"*, lalu
daftar dimuat ulang.

**Jawaban:** setuju


---

## C. Peringatan "Belum ada catatan pembayaran"

### C1. Kapan peringatan muncul
Aturan 8 menyebut "undangan aktif". Undangan yang sudah BERAKHIR atau NONAKTIF tanpa catatan juga patut diperiksa.

**Rekomendasi:** muncul jika undangan **pernah diaktifkan** (`activated_at` terisi, artinya AKTIF, NONAKTIF, atau
BERAKHIR) dan belum punya satu pun catatan pembayaran. Tampil sebagai teks kecil berwarna peringatan di header
detail undangan, dengan tautan *"Catat sekarang"* yang membuka tab Pembayaran. Undangan DRAF yang belum pernah
aktif tidak diberi peringatan.

**Jawaban:** setuju


### C2. Dari mana header tahu jumlah pembayaran
**Rekomendasi:** `InvitationDetail` ditambah **`paymentCount: number`** (satu `COUNT` saat detail dimuat). Setelah
mencatat atau menghapus pembayaran, query detail undangan ikut dimuat ulang. Daftar undangan **tidak** diubah
(filter "belum ada pembayaran" bisa jadi bagian fitur 13 jika dibutuhkan).

**Jawaban:** setuju


### C3. Saat mengaktifkan
Kriteria: *"Undangan bisa diaktifkan tanpa catatan pembayaran, tetapi muncul peringatan."* Tombol "Aktifkan"
sekarang langsung mengaktifkan lalu menampilkan dialog hasil (link & PIN).

**Rekomendasi:** aktivasi **tidak** diberi konfirmasi tambahan. Di dialog hasil aktivasi yang berhasil, jika
`paymentCount = 0`, tampil satu baris *"Belum ada catatan pembayaran untuk undangan ini."* dengan tombol
*"Catat Pembayaran"* (menutup dialog dan membuka tab Pembayaran). Peringatan di header (C1) juga muncul.

**Jawaban:** setuju


---

## D. Tampilan & API

### D1. Tab Pembayaran
**Rekomendasi:**
- Urutan tab: Konten, Pengaturan, Tamu, Pesan WA, RSVP, **Pembayaran**, Akses Customer.
- Ringkasan: *"Harga template saat ini Rp150.000 · Total tercatat Rp200.000 (2 pembayaran)"*.
- Daftar diurutkan dari `paid_at` terbaru (lalu `created_at` terbaru). Kolom: tanggal (`Sen, 8 Des 2026`), nominal,
  metode, catatan (dipotong satu baris, lengkap saat diarahkan kursor), ikon bukti, menu ⋯ (Ubah, Hapus).
- Tanpa pagination: satu undangan hanya punya sedikit catatan.
- Admin dipakai di laptop, tetapi di layar sempit tabel berubah menjadi kartu (seperti daftar lain) agar tidak ada
  gulir ke samping.
- Hapus memakai dialog konfirmasi: *"Hapus catatan pembayaran Rp150.000 tanggal 8 Des 2026?"*.

**Jawaban:** setuju


### D2. Form & bukti
**Rekomendasi:**
- Input nominal menampilkan format `Rp150.000` saat diketik (hanya angka yang diterima), dikirim sebagai integer.
- Tanggal: `<input type="date">` dengan `max` = hari ini (WIB); metode: tiga pilihan (Transfer, Tunai, Lainnya),
  default **Transfer**; catatan: textarea dengan penghitung 0/500.
- `ImageField` (label "Bukti bayar", tanpa `og`) di dalam `MediaUploadScope`; tombol Simpan nonaktif selama upload
  berjalan.
- Klik ikon bukti membuka **dialog** berisi gambar ukuran penuh dan tautan *"Buka di tab baru"*.

**Jawaban:** setuju


### D3. Bentuk API
**Rekomendasi:**
- `GET /api/admin/invitations/:id/payments` →
  `{ items: Payment[], total: number, count: number, templatePrice: number }`.
- `Payment` = `{ id, amount, paidAt, method, note, proof: { mediaId, url } | null, createdByName, createdAt,
  updatedAt }`.
- `POST` → 201 + `Payment`; `PUT` → 200 + `Payment` (body sama dengan POST, `note` dan `proofMediaId` boleh `null`
  untuk mengosongkan); `DELETE` → 204.
- Error validasi per field (`amount`, `paidAt`, `method`, `note`, `proofMediaId`) memakai format `VALIDATION_ERROR`
  yang sudah ada. Skema Zod ditaruh di `@come/shared` agar form web dan API memakai aturan yang sama.
- Test integrasi: CRUD, batas nominal & tanggal (termasuk pergantian hari WIB), bukti milik undangan lain ditolak,
  demo 404, pembersihan tidak menghapus bukti yang dirujuk tetapi menghapus bukti yang sudah diganti, hapus undangan
  ikut menghapus pembayaran, pendapatan per bulan (batas bulan WIB, demo tidak dihitung), dan route portal/publik
  tidak bisa membaca pembayaran.

**Jawaban:** setuju
