# Fitur 08 — Manajemen Tamu

> Status: Draf v1 · 7 Desember 2026

## 1. Tujuan
Admin dan customer mengelola daftar tamu per undangan (nama + nomor HP), secara manual atau lewat import CSV. Setiap tamu mendapat kode unik untuk link personal.

## 2. Ruang Lingkup
**Termasuk:** daftar, cari, filter, tambah, ubah, hapus tamu; import CSV; unduh contoh CSV; link personal per tamu.
**Tidak termasuk:** grup/sesi tamu, import dari kontak HP, ekspor daftar tamu ke Excel (bisa lewat ekspor RSVP).

## 3. User Story
- Sebagai **customer**, saya ingin mengunggah daftar 300 tamu dari CSV agar tidak perlu mengetik satu per satu.
- Sebagai **customer**, saya ingin menambah tamu susulan secara manual.
- Sebagai **admin**, saya ingin membantu customer memasukkan atau memperbaiki data tamu.
- Sebagai **customer**, saya ingin tahu baris CSV mana yang gagal dan alasannya.

## 4. Alur

### 4.1 Tambah manual
```
"Tambah Tamu" ──▶ isi nama + nomor HP ──▶ simpan
   ──▶ nomor dinormalisasi ──▶ cek duplikat ──▶ buat kode unik ──▶ tamu muncul di daftar
```

### 4.2 Import CSV
```
"Import CSV" ──▶ unduh contoh (opsional) ──▶ pilih file
   ──▶ POST .../guests/import
   ──▶ server membaca semua baris → validasi & normalisasi per baris
   ──▶ baris valid disimpan, baris gagal dilewati
   ──▶ laporan: "285 berhasil, 15 gagal" + tabel baris gagal (nomor baris, data, alasan)
   ──▶ tombol "Unduh baris gagal (CSV)" untuk diperbaiki lalu diimport ulang
```

## 5. Aturan Bisnis

### Data tamu
1. **Nama** wajib, 1–100 karakter, spasi di awal/akhir dibuang.
2. **Nomor HP** wajib dan dinormalisasi dengan `normalizePhone()` (di `packages/shared`):
   - Hapus spasi, `-`, `.`, `(`, `)`.
   - `+62…` → `62…`; `0…` → `62…`; `8…` → `628…`; `62…` tetap.
   - Awalan `+` dengan kode negara lain (misalnya `+60…`) disimpan tanpa `+`.
   - Hasil akhir harus 10–15 digit. Untuk nomor Indonesia harus diawali `628`.
3. Nomor yang sama dalam satu undangan dianggap **duplikat** dan ditolak. Nomor yang sama di undangan berbeda tidak masalah.
4. **Kode tamu**: 6 karakter acak dari `23456789abcdefghjkmnpqrstuvwxyz` (tanpa karakter yang mirip seperti `0/o`, `1/l/i`), unik per undangan, dan tidak berubah meskipun nama/nomor diubah.
5. Link personal: `https://domain.com/<slug>?g=<kode>`. API publik sudah menerima `?g=` sejak [fitur 07](07-tampilan-undangan.md); fitur ini mengisi `findGuestByCode` di `public-invitation.service.ts` (sekarang selalu `null`) dengan pencarian di tabel `guests`. Format kode (alfabet & panjang) ada di `packages/shared/src/guest/code.ts`.
6. Maksimal **1.000 tamu** per undangan.

### Import CSV
7. File `.csv`, maksimal 1 MB dan 1.000 baris data.
8. Baris pertama wajib header: `nama,nomor_hp`. Urutan kolom bebas, tidak peka huruf besar/kecil, dan kolom tambahan diabaikan.
9. Pemisah koma `,` atau titik koma `;` dideteksi otomatis (Excel versi Indonesia sering memakai `;`).
10. Encoding UTF-8 (dengan atau tanpa BOM).
11. Baris kosong diabaikan.
12. Alasan gagal per baris: nama kosong, nomor tidak valid, nomor duplikat di file, nomor sudah terdaftar, melebihi batas 1.000 tamu.
13. Import **tidak** menimpa tamu yang sudah ada.
14. Contoh CSV:
    ```csv
    nama,nomor_hp
    Bapak Ahmad Fauzi,081234567890
    Ibu Siti Aminah,+62 812-3456-7891
    ```

### Hak akses & status
15. Admin bisa mengelola tamu di undangan dengan status apa pun (kecuali demo).
16. Customer hanya bisa mengelola tamu jika undangan **AKTIF**. Saat **BERAKHIR**, daftar tamu hanya bisa dilihat.
17. Menghapus tamu: RSVP miliknya tetap tersimpan sebagai "tamu tidak terdaftar" (lihat [09](09-rsvp.md)). Ada konfirmasi sebelum menghapus.
18. Hapus beberapa tamu sekaligus lewat checkbox (dengan konfirmasi jumlah).

## 6. Struktur Data
Tabel `guests`. Lihat [02-model-data.md](../02-model-data.md#28-guests).

## 7. API
Endpoint yang sama tersedia untuk dua jenis akses:
- Admin: prefix `/api/admin/invitations/:id/guests`
- Customer: prefix `/api/portal/:token/guests`

| Method | Path (setelah prefix) | Keterangan |
|---|---|---|
| GET | `/` | query: `q`, `sent` (all/yes/no), `rsvp` (all/responded/none), `page`, `pageSize` → daftar + `link` personal + status RSVP singkat |
| POST | `/` | `{ name, phone }` |
| PUT | `/:guestId` | `{ name, phone }` |
| DELETE | `/:guestId` | |
| POST | `/bulk-delete` | `{ ids: [] }` |
| POST | `/import` | multipart `file` → `{ imported, failed: [{ row, name, phone, reason }] }` |
| GET | `/import-template.csv` | contoh CSV |

## 8. Halaman / UI
Komponen `GuestManager` dipakai di **tab Tamu** pada dashboard admin dan di **portal customer**:
- Toolbar: pencarian, filter (status kirim, status RSVP), tombol "Tambah Tamu", tombol "Import CSV".
- Tabel: nama, nomor HP (format tampilan `0812-3456-7890`), status kirim, status RSVP, aksi (Kirim WA, Salin Link, Edit, Hapus).
- Penghitung: "Total 300 tamu · 120 sudah dikirim".
- Di ponsel, tabel berganti menjadi daftar kartu.
- Dialog import menampilkan laporan hasil.

## 9. Struktur Kode
```
packages/shared/src/guest/phone.ts            # normalizePhone(), formatPhone() — sudah dibuat di fitur 04

apps/api/src/features/guest/
├── guest.admin.routes.ts  guest.portal.routes.ts
├── guest.controller.ts
├── guest.service.ts              # aturan bisnis, dipakai kedua routes
├── guest.import.ts               # baca & validasi CSV
├── guest.repository.ts
├── guest.code.ts                 # pembuat kode unik
└── index.ts

apps/web/src/features/guest/
├── api/                          # menerima "scope" (admin/portal) untuk membentuk URL
├── queries/  useGuests, useCreateGuest, useUpdateGuest, useDeleteGuests, useImportGuests
├── components/ GuestManager, GuestTable, GuestFormDialog, ImportCsvDialog, ImportReport
└── index.ts
```

## 10. Kriteria Penerimaan
- [ ] Nomor `0812-3456-7890`, `+6281234567890`, dan `81234567890` semuanya tersimpan sebagai `6281234567890`.
- [ ] Menambah tamu dengan nomor yang sudah ada di undangan yang sama ditolak.
- [ ] Import CSV 300 baris (dengan 10 baris bermasalah) menyimpan 290 tamu dan melaporkan 10 baris gagal beserta alasannya.
- [ ] CSV dengan pemisah `;` dari Excel terbaca dengan benar.
- [ ] CSV tanpa header `nama` atau `nomor_hp` ditolak dengan pesan yang jelas.
- [ ] Setiap tamu punya kode 6 karakter yang unik di undangannya, dan link personalnya bisa disalin.
- [ ] Customer tidak bisa menambah/mengubah tamu jika undangan berakhir, tetapi masih bisa melihat daftar.
- [ ] Menghapus tamu yang sudah RSVP tetap menyimpan RSVP-nya.

## 11. Pertanyaan Terbuka
- Tidak ada.
