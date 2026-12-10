# Fitur 08 — Manajemen Tamu

> Status: Draf v4 · 10 Desember 2026 (tombol Kirim & menu ⋯ dari fitur 10)
> Keputusan tambahan: [00-kuesioner-fitur-08.md](../00-kuesioner-fitur-08.md)
> Nama folder fitur: `guest` (API dan web).

## 1. Tujuan
Admin dan customer mengelola daftar tamu per undangan (nama + nomor HP), secara manual atau lewat import CSV. Setiap tamu mendapat kode unik untuk link personal.

## 2. Ruang Lingkup
**Termasuk:** daftar, cari, filter status kirim, tambah, ubah, hapus tamu; hapus massal; import CSV; unduh contoh CSV; unduh baris gagal; salin link personal per tamu; nama tamu dari `?g=` di halaman undangan; tab "Tamu" di dashboard admin.
**Tidak termasuk:** grup/sesi tamu, import dari kontak HP, ekspor daftar tamu ke Excel (bisa lewat ekspor RSVP).

### Bagian yang dibangun fitur lain

| Bagian | Fitur | Yang sudah disiapkan fitur 08 |
|---|---|---|
| API portal `/api/portal/:token/guests` dan tab Tamu di `/kelola/[token]` | [11 Portal](11-portal-customer.md) | `guest.service.ts` menerima aktor `admin`/`customer` dan memeriksa aturan 15–16 di service (sudah diuji). `GuestManager` menerima `scope` (`admin`/`portal`) dan `readOnly`. Fitur 11 cukup menambah `guest.portal.routes.ts` dan memasang komponen. |
| Kolom status RSVP, filter `rsvp`, aturan 26 | [09 RSVP](09-rsvp.md) | **Sudah dibangun fitur 09**: field `rsvp` di setiap item, filter `rsvp`, kolom RSVP, foreign key `rsvps.guest_id → guests ON DELETE SET NULL`, dan nama RSVP ikut berubah saat nama tamu diubah. |
| Tombol "Kirim WA", endpoint `/guests/:id/sent` | [10 WhatsApp](10-whatsapp.md) | **Sudah dibangun fitur 10**: tombol Kirim (tautan `wa.me`), tandai sudah/belum dikirim di menu ⋯, baris diperbarui di tempat tanpa memuat ulang daftar, sorotan tamu berikutnya. Endpoint `sent` ada di folder `whatsapp` dan memakai `guestService.setSent()`. |

## 3. User Story
- Sebagai **customer**, saya ingin mengunggah daftar 300 tamu dari CSV agar tidak perlu mengetik satu per satu.
- Sebagai **customer**, saya ingin menambah tamu susulan secara manual.
- Sebagai **admin**, saya ingin membantu customer memasukkan atau memperbaiki data tamu.
- Sebagai **customer**, saya ingin tahu baris CSV mana yang gagal dan alasannya.

## 4. Alur

### 4.1 Tambah manual
```
"Tambah Tamu" ──▶ isi nama + nomor HP ──▶ simpan
   ──▶ nomor dinormalisasi ──▶ kunci undangan, cek batas & duplikat ──▶ buat kode unik ──▶ tamu muncul di atas daftar
```

### 4.2 Import CSV
```
"Import CSV" ──▶ unduh contoh (opsional) ──▶ pilih file (.csv, ≤ 1 MB, dicek di browser)
   ──▶ POST .../guests/import
   ──▶ server: decode (UTF-8, cadangan Windows-1252) → deteksi pemisah → cocokkan header
   ──▶ validasi & normalisasi per baris → kunci undangan → simpan baris valid sampai kuota
   ──▶ laporan: "285 berhasil, 15 gagal" + tabel baris gagal (nomor baris, data, alasan)
   ──▶ tombol "Unduh baris gagal (CSV)" (dibuat di browser) untuk diperbaiki lalu diimport ulang
```

## 5. Aturan Bisnis

### Data tamu
1. **Nama** wajib, 1–100 karakter, spasi di awal/akhir dibuang. Nama yang sama boleh ada lebih dari sekali.
2. **Nomor HP** wajib dan dinormalisasi dengan `normalizePhone()` (di `packages/shared`):
   - Hapus spasi, `-`, `.`, `(`, `)`.
   - `+62…` → `62…`; `0…` → `62…`; `8…` → `628…`; `62…` tetap.
   - Awalan `+` dengan kode negara lain (misalnya `+60…`) disimpan tanpa `+`.
   - Hasil akhir harus 10–15 digit. Untuk nomor Indonesia harus diawali `628`.
3. Nomor yang sama dalam satu undangan dianggap **duplikat** dan ditolak (409 dengan error field `phone`: "Nomor sudah terdaftar"). Nomor yang sama di undangan berbeda tidak masalah. Duplikat yang lolos karena simpanan bersamaan tetap ditolak oleh indeks unik `(invitation_id, phone)` dengan pesan yang sama.
4. **Kode tamu**: 6 karakter acak dari `23456789abcdefghjkmnpqrstuvwxyz` (tanpa karakter yang mirip seperti `0/o`, `1/l/i`), dibuat dengan `crypto.randomInt`, unik per undangan, dan tidak berubah meskipun nama/nomor diubah. Jika insert bertabrakan dengan indeks unik `(invitation_id, code)`, dicoba lagi sampai 5 kali. Kode bukan rahasia kuat: menebak kode membuka nama tamu di sapaan **dan** jawaban RSVP-nya, serta memungkinkan memperbarui jawaban itu ([09](09-rsvp.md) aturan 8). Menebak dibatasi rate limit halaman publik di Nginx ([07](07-tampilan-undangan.md) aturan 11) dan rate limit kirim RSVP di API ([09](09-rsvp.md) aturan 6).
5. Link personal: `https://domain.com/<slug>?g=<kode>`, dikirim API di setiap baris daftar (`link`). `findGuestByCode` di `public-invitation.service.ts` mencari tamu di tabel `guests`; kode tamu undangan A tidak berlaku di undangan B. Format kode ada di `packages/shared/src/guest/code.ts`.
6. Maksimal **1.000 tamu** per undangan. Tambah tamu dan import berjalan dalam satu transaksi yang mengunci baris undangan (`SELECT … FOR UPDATE`) sebelum menghitung jumlah tamu, sehingga simpanan bersamaan tidak bisa melewati batas.
7. **Mengubah nomor** tamu mengosongkan `sent_at` (kembali "belum dikirim"), karena pesan sebelumnya terkirim ke nomor lama. Dialog edit menampilkan pemberitahuan *"Status kirim akan direset karena nomor berubah."* Mengubah nama saja tidak mengubah `sent_at`.
8. Kolom `source` diisi dari aktor dan cara input: `ADMIN`, `CUSTOMER`, `CSV_ADMIN`, `CSV_CUSTOMER`.

### Import CSV
9. File `.csv`, maksimal 1 MB dan 1.000 baris data. File lebih dari 1.000 baris data ditolak seluruhnya sebelum diproses. File yang hanya berisi header ditolak: "File tidak berisi data tamu".
10. Dibaca di server dengan library `csv-parse` (mendukung tanda kutip, kutip ganda di dalam teks, dan baris baru di dalam sel). Browser hanya mengecek ekstensi dan ukuran.
11. **Encoding:** UTF-8 (dengan atau tanpa BOM). Jika isi file bukan UTF-8 yang valid (misalnya "CSV (Comma delimited)" dari Excel Windows), file dibaca ulang sebagai Windows-1252.
12. **Pemisah** dideteksi dari baris header: jika header mengandung `;` dan tidak mengandung `,`, pemisahnya `;` (Excel versi Indonesia); selain itu `,`.
13. **Header** wajib di baris pertama. Nama kolom dicocokkan setelah dibuat huruf kecil serta spasi/`-` diganti `_`. Urutan kolom bebas dan kolom lain diabaikan. Alias yang diterima:
    - kolom nama: `nama`, `name`, `nama_tamu`
    - kolom nomor: `nomor_hp`, `no_hp`, `nomor_wa`, `no_wa`, `hp`, `whatsapp`, `phone`

    Jika salah satu kolom tidak ditemukan, seluruh file ditolak (422) dengan pesan yang menyebut header yang terbaca, misalnya *"Kolom nomor_hp tidak ditemukan. Header yang terbaca: Nama, Telepon."*
14. Baris kosong diabaikan. Nomor baris di laporan mengikuti nomor baris di Excel (header = baris 1, data pertama = baris 2).
15. Alasan gagal per baris:
    - "Nama wajib diisi" / "Nama maksimal 100 karakter"
    - "Nomor WA tidak valid. Contoh: 0812-3456-7890"
    - "Nomor terbaca sebagai angka oleh Excel. Ubah format kolom nomor_hp menjadi Teks." (nomor berbentuk notasi ilmiah seperti `6,28123E+12`)
    - "Nomor duplikat di file (sama dengan baris N)": kemunculan pertama disimpan
    - "Nomor sudah terdaftar"
    - "Melebihi batas 1.000 tamu": baris valid disimpan sampai kuota habis, sisanya gagal
16. Import **tidak** menimpa tamu yang sudah ada. Baris hasil satu import tampil sesuai urutan di file.
17. Contoh CSV (`GET …/import-template.csv`) disimpan sebagai UTF-8 dengan BOM:
    ```csv
    nama,nomor_hp
    Bapak Ahmad Fauzi,081234567890
    Ibu Siti Aminah,+62 812-3456-7891
    ```
18. **Unduh baris gagal** dibuat di browser dari `failed` pada respons import (tanpa endpoint): kolom `nama,nomor_hp,alasan`, UTF-8 dengan BOM, pemisah koma. Karena kolom tambahan diabaikan (aturan 13), file ini bisa diperbaiki lalu diimport ulang. Laporan di layar menampilkan maksimal 100 baris gagal; selebihnya hanya ada di file unduhan.
19. **Perlindungan formula Excel:** saat menulis CSV unduhan, teks yang diawali `=`, `+`, `-`, `@` diberi awalan `'`, kecuali nomor HP (`+62…` adalah nomor sah). Fungsi `escapeCsvCell()` di `packages/shared` dipakai ulang oleh ekspor RSVP ([09](09-rsvp.md)).

### Daftar & pencarian
20. Urutan daftar: **terbaru ditambahkan di atas** (`created_at DESC`, lalu `id`). Tidak ada pilihan urutan lain di tahap 1.
21. `q` (minimal 2 karakter) mencari di **nama** (tidak peka huruf besar/kecil) dan **nomor**. Jika `q` berisi angka, `q` dinormalisasi dulu dengan aturan awalan yang sama (`0812…` → `62812…`) agar bisa dicari dengan format yang biasa diketik.
22. `pageSize` default 10, maksimal 100. Penghitung "Total X tamu · Y sudah dikirim" selalu menghitung semua tamu undangan, bukan hasil filter.

### Hak akses & status
23. Admin bisa mengelola tamu di undangan dengan status apa pun. Semua endpoint tamu untuk **undangan demo** mengembalikan 404, dan editor demo tidak punya tab Tamu.
24. Customer hanya bisa mengelola tamu jika undangan **AKTIF**. Saat **BERAKHIR**, daftar tamu hanya bisa dilihat. Saat DRAF/NONAKTIF, portal tertutup ([11](11-portal-customer.md)).
25. Tombol "Salin Link" ada di semua status. Saat status bukan AKTIF, tab Tamu menampilkan info *"Link personal baru bisa dibuka tamu setelah undangan aktif."*
26. Menghapus tamu: RSVP miliknya tetap tersimpan sebagai "tamu tidak terdaftar" ([09](09-rsvp.md) aturan 9). Mengubah nama tamu ikut mengubah nama di RSVP-nya ([09](09-rsvp.md) aturan 10). Konfirmasi hapus satu tamu menyebut namanya.
27. Hapus beberapa tamu sekaligus lewat checkbox, dengan konfirmasi jumlah. `bulk-delete` menerima maksimal 1.000 id; id yang bukan milik undangan itu diabaikan.

## 6. Struktur Data
Tabel `guests`. Lihat [02-model-data.md](../02-model-data.md#28-guests).

## 7. API
Endpoint yang sama tersedia untuk dua jenis akses:
- Admin: prefix `/api/admin/invitations/:id/guests` (fitur ini)
- Customer: prefix `/api/portal/:token/guests` (dipasang di [fitur 11](11-portal-customer.md))

| Method | Path (setelah prefix) | Keterangan |
|---|---|---|
| GET | `/` | query: `q`, `sent` (all/yes/no), `rsvp` (all/responded/none), `page`, `pageSize` → `{ items, total, page, pageSize, counts: { total, sent }, limit }`. Setiap item: `id, name, phone, phoneDisplay, code, link, sentAt, source, rsvp, createdAt, updatedAt` (`rsvp`: `{ attendance, pax, respondedAt } \| null`, fitur 09) |
| POST | `/` | `{ name, phone }` → 201 tamu |
| PUT | `/:guestId` | `{ name, phone }` → tamu |
| DELETE | `/:guestId` | 204 |
| POST | `/bulk-delete` | `{ ids: [] }` (1–1.000) → `{ deleted }` |
| POST | `/import` | multipart `file` → `{ imported, failed: [{ row, name, phone, reason }] }` |
| GET | `/import-template.csv` | contoh CSV |

`POST/DELETE /:guestId/sent` ditambahkan [fitur 10](10-whatsapp.md).

## 8. Halaman / UI
Komponen `GuestManager` dipakai di **tab Tamu** pada dashboard admin (urutan tab: Konten · Pengaturan · Tamu · Pesan WA · RSVP · Akses Customer) dan nanti di **portal customer**:
- Toolbar: pencarian, filter status kirim, filter RSVP (Semua/Sudah merespons/Belum merespons), tombol "Tambah Tamu", tombol "Import CSV".
- Tabel: checkbox, nama, nomor HP (format tampilan `0812-3456-7890`), status kirim dan RSVP dalam satu kolom (badge "Hadir · 2", "Ragu · 1", "Tidak Hadir", atau "Belum RSVP"), aksi: tombol **Kirim** dan **Salin Link**, lalu menu ⋯ berisi Ubah, Tandai sudah/belum dikirim, dan Hapus ([10](10-whatsapp.md) §8). Saat `readOnly`, menu ⋯ tidak ditampilkan.
- Penghitung: "Total 300 tamu · 120 sudah dikirim".
- Di layar di bawah 1024 px (ponsel, tablet, atau jendela sempit, karena sidebar admin memakan tempat), tabel berganti menjadi daftar kartu; mulai 1024 px memakai tabel dengan nomor halaman ([kuesioner pagination](../00-kuesioner-pagination.md)):
  - **Tabel:** di bawahnya "Menampilkan 11–20 dari N tamu" (selalu tampil), pilihan **Baris** 10/20/50/100 (default 10, diingat di browser), dan `‹ Sebelumnya 1 … 4 [5] 6 … 20 Berikutnya ›` bila lebih dari satu halaman. Pindah halaman menggulir kembali ke pencarian & filter bila sudah terlewat. Halaman tidak disimpan di alamat; pindah tab mengembalikan ke halaman 1.
  - **Kartu (ponsel/portal):** di atas daftar "156 tamu · 10 ditampilkan" (atau "N tamu cocok" saat mencari/filter). 10 tamu berikutnya dimuat otomatis saat ujung daftar mendekat (±600 px); tombol "Muat lebih banyak (N lagi)" tetap ada sebagai cadangan, dan setelah gagal muat berganti menjadi "Coba lagi" (tidak dimuat otomatis sampai ditekan). Di bawahnya "Menampilkan 150 dari 1.000 tamu" atau "Semua 1.000 tamu sudah ditampilkan". Setelah menggulir ±2 layar muncul tombol bulat **↑** (48 px) di kiri bawah, di atas tab bar portal, yang kembali ke pencarian tepat di bawah header portal yang menempel.
- Dialog import: unduh contoh, tips format kolom nomor di Excel, laporan hasil, tombol "Unduh baris gagal".
- Tab Tamu tidak ikut tanda ● "perubahan belum disimpan", karena setiap aksi tamu langsung tersimpan.

## 9. Struktur Kode
```
packages/shared/src/guest/
├── phone.ts            # normalizePhone(), formatPhone(), normalizePhoneQuery() — fitur 04 & 08
├── code.ts             # alfabet & format kode tamu — fitur 07
├── csv.ts              # header & alias, deteksi pemisah, notasi ilmiah, escapeCsvCell(), toCsv()
└── constants.ts        # batas (1.000 tamu, 1 MB, page size) & pesan
packages/shared/src/schemas/guest.ts   # skema request
packages/shared/src/types/guest.ts     # GuestItem, GuestListPage, GuestImportResult

apps/api/src/features/guest/
├── guest.admin.routes.ts         # /api/admin/invitations/:id/guests
├── guest.controller.ts
├── guest.service.ts              # aturan bisnis + aktor admin/customer
├── guest.import.ts               # decode, baca & validasi CSV
├── guest.repository.ts
├── guest.code.ts                 # pembuat kode unik
└── index.ts

apps/web/src/features/guest/
├── api/                          # menerima "scope" (admin/portal) untuk membentuk URL
├── queries/  useGuests, useCreateGuest, useUpdateGuest, useDeleteGuests, useImportGuests
├── components/ GuestManager, GuestTable, GuestFormDialog, DeleteGuestsDialog, ImportCsvDialog, ImportReport
├── lib/                          # unduh CSV baris gagal
└── index.ts
```

## 10. Kriteria Penerimaan
- [ ] Nomor `0812-3456-7890`, `+6281234567890`, dan `81234567890` semuanya tersimpan sebagai `6281234567890`.
- [ ] Menambah tamu dengan nomor yang sudah ada di undangan yang sama ditolak.
- [ ] Import CSV 300 baris (dengan 10 baris bermasalah) menyimpan 290 tamu dan melaporkan 10 baris gagal beserta alasannya.
- [ ] CSV dengan pemisah `;` dari Excel terbaca dengan benar, termasuk file Windows-1252.
- [ ] CSV tanpa kolom nama atau nomor ditolak dengan pesan yang menyebut header yang terbaca.
- [ ] Setiap tamu punya kode 6 karakter yang unik di undangannya, dan link personalnya bisa disalin.
- [ ] `/<slug>?g=<kode>` menampilkan nama tamu dari database; kode undangan lain tidak berlaku.
- [ ] Simpanan bersamaan tidak bisa melewati batas 1.000 tamu.
- [ ] Mengubah nomor tamu mengembalikan status kirim menjadi "belum dikirim".
- [ ] Endpoint tamu undangan demo mengembalikan 404.
- [ ] Aktor customer tidak bisa menambah/mengubah tamu jika undangan berakhir, tetapi masih bisa melihat daftar (diuji di service; route portal di fitur 11).
- [ ] *(fitur 09)* Menghapus tamu yang sudah RSVP tetap menyimpan RSVP-nya; daftar tamu menampilkan dan memfilter status RSVP.

## 11. Pertanyaan Terbuka
- Tidak ada.
