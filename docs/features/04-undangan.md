# Fitur 04 — Manajemen Undangan

> Status: Draf v1 · 7 Desember 2026

## 1. Tujuan
Admin membuat dan mengelola undangan: memilih template, mengisi konten per section, mengatur toggle section, slug, tanggal berakhir, dan pengaturan RSVP, lalu mengaktifkan atau menonaktifkan undangan.

## 2. Ruang Lingkup
**Termasuk:** daftar & pencarian undangan, buat undangan, form konten per section, pengaturan undangan, siklus status (draf → aktif → nonaktif/berakhir), ubah template, hapus undangan, edit undangan demo.
**Tidak termasuk:** tamu ([08](08-tamu.md)), RSVP ([09](09-rsvp.md)), pembayaran ([12](12-pembayaran.md)), akses customer ([11](11-portal-customer.md)). Semuanya tampil sebagai tab di halaman detail undangan, tetapi dijelaskan di dokumen masing-masing.

## 3. User Story
- Sebagai **admin**, saya ingin membuat undangan dari template pilihan customer, lalu mengisi kontennya.
- Sebagai **admin**, saya ingin menyimpan konten yang belum lengkap sebagai draf, lalu melanjutkannya nanti.
- Sebagai **admin**, saya ingin menyembunyikan section yang tidak diinginkan customer tanpa menghapus isinya.
- Sebagai **admin**, saya ingin mengaktifkan undangan setelah customer membayar, dan menonaktifkannya jika diperlukan.
- Sebagai **admin**, saya ingin mengubah tanggal berakhir kapan saja, termasuk setelah undangan berakhir.

## 4. Alur

### 4.1 Membuat undangan
```
/admin/undangan ──▶ "Buat Undangan"
   ──▶ pilih kategori ──▶ pilih template (aktif) ──▶ isi slug, nama & WA pemesan
   ──▶ POST /api/admin/invitations
   ──▶ undangan DRAF dibuat dengan konten default kategori + preview_token
   ──▶ diarahkan ke /admin/undangan/[id] tab "Konten"
```

### 4.2 Mengisi konten
```
Tab "Konten": satu panel per section (urutan sesuai definisi kategori)
   setiap panel: toggle aktif/nonaktif + form field
   ──▶ "Simpan" ──▶ PUT /api/admin/invitations/:id/content (validasi draf)
   ──▶ sukses: title & event_date dihitung ulang
   ──▶ tombol "Buka Preview" membuka /preview/<token> di tab baru
```

### 4.3 Aktivasi & status
```
DRAF ──[Aktifkan]──▶ AKTIF ──[Nonaktifkan]──▶ NONAKTIF ──[Aktifkan]──▶ AKTIF
                       │
                       └── now > ends_at ──▶ BERAKHIR ──[ubah ends_at ke masa depan]──▶ AKTIF
```
Saat **Aktifkan** ditekan:
1. Konten divalidasi penuh (hanya section aktif). Jika gagal, tampilkan daftar field yang kurang per section.
2. `ends_at` wajib terisi dan berada di masa depan.
3. `slug` wajib terisi.
4. Jika ini aktivasi pertama: isi `activated_at`, buat `portal_token` dan PIN (lihat [11](11-portal-customer.md)).
5. Status menjadi `ACTIVE`.
6. Dialog sukses menampilkan link undangan, link kelola, dan PIN, dengan tombol "Salin Semua" agar mudah dikirim ke customer.

## 5. Aturan Bisnis

### Slug
1. Huruf kecil `a-z`, angka, dan tanda `-`. Panjang 3–50 karakter. Tidak boleh diawali atau diakhiri `-`.
2. Unik di seluruh undangan.
3. Tidak boleh memakai kata terlarang: `admin`, `api`, `demo`, `preview`, `kelola`, `uploads`, `templates`, `_next`, `login`, `static`, `favicon.ico`, `robots.txt`, `sitemap.xml`.
4. Form memberi saran slug dari judul (misalnya `budi-ani`) dan mengecek ketersediaan saat mengetik.
5. Slug **hanya bisa diubah selama DRAF**. Setelah pernah aktif, slug dikunci karena link sudah tersebar.

### Konten
6. Satu undangan hanya untuk satu kategori, dan kategori tidak bisa diubah.
7. Template boleh diganti kapan saja dengan template lain di kategori yang sama (termasuk yang nonaktif, jika sebelumnya sudah dipakai). Konten tidak berubah.
8. Simpan memakai validasi **draf**. Validasi **penuh** dipakai saat aktivasi dan saat menyimpan undangan yang sedang **AKTIF** (agar undangan yang sedang tayang tidak rusak).
9. Section wajib (`required`) tidak bisa dinonaktifkan. Data section nonaktif tetap tersimpan.
10. Item berulang (acara, love story, rekening, live streaming) bisa ditambah, dihapus, dan diurutkan (drag & drop), dalam batas jumlah dari definisi kategori.
11. Konten undangan aktif boleh diubah kapan saja. Perubahan langsung terlihat setelah halaman di-refresh.

### Tanggal & status
12. `ends_at` dipilih sebagai tanggal dan disimpan sebagai pukul 23:59:59 WIB pada tanggal itu.
13. `ends_at` boleh diubah kapan saja, dalam status apa pun. Undangan **BERAKHIR** otomatis menjadi **AKTIF** kembali jika `ends_at` dipindah ke masa depan.
14. Saat mengubah `ends_at` ke tanggal yang sudah lewat untuk undangan aktif, tampilkan konfirmasi bahwa undangan akan langsung berakhir.
15. **Nonaktifkan** tidak menghapus data apa pun. Portal customer dan link publik langsung tertutup (lihat tabel status di [07](07-tampilan-undangan.md)).
16. `rsvp_max_pax`: 1–20, default 2. `rsvp_deadline`: opsional, tidak boleh melewati `ends_at`.

### Hapus
17. Hanya undangan **DRAF** atau **NONAKTIF** yang bisa dihapus. Admin harus mengetik slug undangan untuk konfirmasi.
18. Hapus bersifat permanen: tamu, RSVP, catatan pembayaran, dan media milik undangan ikut terhapus (file gambar juga dihapus dari disk).

### Undangan demo
19. Setiap kategori punya tepat satu undangan demo (`is_demo = true`) yang dibuat otomatis.
20. Undangan demo diedit dengan form konten yang sama, tetapi tanpa tab Tamu, RSVP, Pembayaran, dan Akses Customer. Tidak punya slug, status, maupun `ends_at`, dan tidak bisa dihapus.
21. Demo tidak memakai validasi penuh, tetapi admin diingatkan jika ada section aktif yang belum lengkap.

## 6. Struktur Data
Tabel `invitations`, kolom `content` (jsonb). Lihat [02-model-data.md](../02-model-data.md#25-invitations).

## 7. API

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/api/admin/invitations` | query: `status` (DRAF/AKTIF/NONAKTIF/BERAKHIR), `category`, `q` (judul/slug/nama pemesan), `page`, `pageSize`; tanpa demo |
| POST | `/api/admin/invitations` | `{ categoryCode, templateSlug, slug, customerName?, customerPhone? }` |
| GET | `/api/admin/invitations/:id` | detail lengkap + `effectiveStatus` + `previewUrl` + `publicUrl` |
| PUT | `/api/admin/invitations/:id/content` | `{ content }` |
| PUT | `/api/admin/invitations/:id/settings` | `{ templateSlug, slug, endsAt, rsvpDeadline, rsvpMaxPax, musicId, musicEnabled, customerName, customerPhone }` |
| GET | `/api/admin/invitations/check-slug?slug=` | `{ available: boolean, reason? }` |
| POST | `/api/admin/invitations/:id/activate` | 422 + daftar error jika gagal validasi |
| POST | `/api/admin/invitations/:id/deactivate` | |
| DELETE | `/api/admin/invitations/:id` | body `{ confirmSlug }` |
| GET | `/api/admin/categories/:code/demo` | detail undangan demo (diedit lewat endpoint `content` di atas) |

Format error validasi konten:
```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Konten belum lengkap",
  "details": [ { "path": "acara.items.0.alamat", "section": "acara", "message": "Wajib diisi" } ] } }
```

## 8. Halaman / UI

**`/admin/undangan`**: tabel undangan (judul, slug, kategori, template, status (badge warna), tanggal acara, tanggal berakhir, pemesan). Ada filter status & kategori, pencarian, dan tombol "Buat Undangan".

**`/admin/undangan/baru`**: form langkah demi langkah: kategori → template (kartu dengan gambar mini & harga) → slug & data pemesan.

**`/admin/undangan/[id]`**: header berisi judul, badge status, tombol **Aktifkan/Nonaktifkan**, **Buka Preview**, dan **Salin Link Undangan**. Tab-tabnya:

| Tab | Isi |
|---|---|
| Konten | Accordion per section: toggle + form. Section yang punya error ditandai merah. Tombol simpan menempel di bawah layar. Peringatan jika keluar halaman saat ada perubahan yang belum disimpan. |
| Pengaturan | Template, slug, tanggal berakhir, RSVP (batas waktu, maks. orang), musik, data pemesan |
| Tamu | lihat [08-tamu.md](08-tamu.md) |
| RSVP | lihat [09-rsvp.md](09-rsvp.md) |
| Pembayaran | lihat [12-pembayaran.md](12-pembayaran.md) |
| Akses Customer | link preview, link kelola, PIN (lihat [11](11-portal-customer.md)) |

## 9. Struktur Kode
```
apps/api/src/features/invitation/
├── invitation.routes.ts  invitation.controller.ts
├── invitation.service.ts          # buat, simpan, aktivasi, hapus
├── invitation.repository.ts
├── invitation.schema.ts           # skema request (dari shared)
└── index.ts

apps/web/src/features/invitation/
├── api/
├── queries/       useInvitations, useInvitation, useSaveContent, useSaveSettings,
│                  useActivate, useDeactivate, useDeleteInvitation, useCheckSlug
├── hooks/         useUnsavedChangesGuard, useSectionErrors
├── components/
│   ├── InvitationTable.tsx
│   ├── CreateInvitationWizard.tsx
│   ├── ContentEditor.tsx          # merakit panel section dari definisi kategori
│   ├── SectionPanel.tsx           # toggle + form + penanda error
│   ├── RepeatableItems.tsx        # tambah/hapus/urutkan item
│   ├── SettingsForm.tsx
│   ├── StatusBadge.tsx
│   └── ActivationDialog.tsx
├── forms/
│   └── pernikahan/                # satu komponen form per section
│       ├── CoverForm.tsx  MempelaiForm.tsx  AcaraForm.tsx  ...
│       └── index.ts               # map sectionKey → komponen form
├── schemas/
└── index.ts
```

## 10. Kriteria Penerimaan
- [ ] Admin bisa membuat undangan, dan konten awal terisi dari default kategori.
- [ ] Slug yang tidak valid, terlarang, atau sudah dipakai ditolak dengan pesan yang jelas.
- [ ] Draf bisa disimpan dengan field wajib masih kosong.
- [ ] Aktivasi gagal jika ada field wajib kosong di section aktif, dan error ditampilkan per section.
- [ ] Aktivasi gagal jika `ends_at` kosong atau sudah lewat.
- [ ] Aktivasi pertama membuat link kelola dan PIN, lalu menampilkannya di dialog.
- [ ] Menyimpan undangan aktif dengan data tidak lengkap ditolak.
- [ ] Section nonaktif tidak tampil di undangan, tetapi datanya tetap ada saat diaktifkan lagi.
- [ ] Slug tidak bisa diubah setelah undangan pernah aktif.
- [ ] Mengubah `ends_at` ke masa depan membuat undangan berakhir menjadi aktif lagi.
- [ ] Hanya undangan draf/nonaktif yang bisa dihapus, dengan konfirmasi slug.
- [ ] Undangan demo bisa diedit, tetapi tidak muncul di daftar undangan dan tidak bisa dihapus.

## 11. Pertanyaan Terbuka
- Tidak ada.
