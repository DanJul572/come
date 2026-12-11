# Fitur 04 — Manajemen Undangan

> Status: Draf v2 · 8 Desember 2026
> Keputusan tambahan: [00-kuesioner-fitur-04.md](../00-kuesioner-fitur-04.md)

## 1. Tujuan
Admin membuat dan mengelola undangan: memilih template, mengisi konten per section, mengatur toggle section, slug, tanggal berakhir, dan pengaturan RSVP, lalu mengaktifkan atau menonaktifkan undangan.

## 2. Ruang Lingkup
**Termasuk:** daftar & pencarian undangan, buat undangan, form konten per section, pengaturan undangan, siklus status (draf → aktif → nonaktif/berakhir), ubah template, hapus undangan, edit undangan demo.

**Juga dibangun di fitur ini** (karena dibutuhkan alur aktivasi dan form, walaupun dokumennya di fitur lain):
- Pembuatan link kelola dan PIN, enkripsi PIN (`APP_KEY`), dan tab **Akses Customer** versi sederhana. Login portal, penguncian, dan "Buat PIN Baru" tetap di [11](11-portal-customer.md).
- `normalizePhone()` di `packages/shared` (dipakai ulang oleh [08](08-tamu.md) dan [10](10-whatsapp.md)).

**Tidak termasuk:** tamu ([08](08-tamu.md)), RSVP ([09](09-rsvp.md)), pembayaran ([12](12-pembayaran.md)), login portal customer ([11](11-portal-customer.md)), halaman preview dan demo dari database ([07](07-tampilan-undangan.md)). Tab Tamu, RSVP, dan Pembayaran ditambahkan ke halaman detail undangan bersama fiturnya masing-masing.

### Bagian yang menunggu fitur lain
Fitur 04 dibangun sebelum fitur 05, 06, dan 07. Sampai fitur itu selesai:

| Bagian | Menunggu | Perilaku sementara |
|---|---|---|
| Field gambar (foto cover, foto mempelai, galeri, foto love story, QRIS) | [05 Media](05-media.md) | **Selesai di fitur 05.** Sebelumnya tampil nonaktif dan galeri harus dinonaktifkan agar undangan bisa diaktifkan; sekarang upload berjalan dan galeri mengikuti aturan normal (minimal 1 foto jika aktif). Gambar diperiksa saat konten disimpan ([05](05-media.md) aturan 12). |
| Pilihan musik di tab Pengaturan | [06 Musik](06-musik.md) | **Selesai di fitur 06.** Sebelumnya tampil nonaktif dan `music_id` tanpa foreign key; sekarang dropdown musik + toggle "Musik aktif" berjalan dengan aturan [06](06-musik.md) aturan 11. |
| Tombol "Buka Preview" | [07 Tampilan](07-tampilan-undangan.md) | **Selesai di fitur 07.** `/preview/<token>` menampilkan undangan dalam status apa pun. Fitur 07 juga menambah tombol **"Buka Undangan"** (link publik) yang tampil saat status efektif AKTIF. |
| Link demo `/demo/<template>` | [07 Tampilan](07-tampilan-undangan.md) | **Selesai di fitur 07.** Link demo membaca undangan demo di database, dan editor demo mendapat kartu "Musik Demo". |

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
   ──▶ "Simpan" ──▶ PUT /api/admin/invitations/:id/content { content, updatedAt }
   ──▶ validasi sesuai status (aturan 8)
   ──▶ updatedAt beda dengan di server ──▶ 409 EDIT_CONFLICT (aturan 26)
   ──▶ sukses: title & event_date dihitung ulang
   ──▶ tombol "Buka Preview" membuka /preview/<token> di tab baru
```

### 4.3 Aktivasi & status
```
DRAF ──[Aktifkan]──▶ AKTIF ──[Nonaktifkan]──▶ NONAKTIF ──[Aktifkan]──▶ AKTIF
                       │
                       └── now > ends_at ──▶ BERAKHIR ──[ubah ends_at ke masa depan]──▶ AKTIF
```
Langkah 1–4 dijalankan pada **setiap** aktivasi, termasuk mengaktifkan kembali undangan NONAKTIF:
1. Konten divalidasi penuh (hanya section aktif). Jika gagal, tampilkan daftar field yang kurang per section.
2. `ends_at` wajib terisi dan berada di masa depan.
3. `slug` wajib terisi.
4. Template undangan masih tersedia di kode (`is_available = true`). Jika tidak: "Template tidak tersedia, ganti template di tab Pengaturan".

Hanya pada aktivasi **pertama** (`activated_at` masih kosong):

5. Isi `activated_at`, buat `portal_token` dan PIN (lihat [11](11-portal-customer.md)).

Lalu, pada setiap aktivasi:

6. Status menjadi `ACTIVE`.
7. Dialog sukses menampilkan link undangan, link kelola, dan PIN (PIN yang sama pada aktivasi ulang), dengan tombol "Salin Semua" agar mudah dikirim ke customer.

## 5. Aturan Bisnis

### Slug
1. Huruf kecil `a-z`, angka, dan tanda `-`. Panjang 3–50 karakter. Tidak boleh diawali atau diakhiri `-`.
2. Unik di seluruh undangan.
3. Tidak boleh memakai kata terlarang: `admin`, `api`, `demo`, `preview`, `kelola`, `uploads`, `templates`, `_next`, `login`, `static`, `favicon.ico`, `robots.txt`, `sitemap.xml`.
4. Form memberi saran slug dari judul (misalnya `budi-ani`) dan mengecek ketersediaan saat mengetik.
5. Slug **hanya bisa diubah selama DRAF**. Setelah pernah aktif, slug dikunci karena link sudah tersebar.

### Konten
6. Satu undangan hanya untuk satu kategori, dan kategori tidak bisa diubah.
7. Template boleh diganti kapan saja. Pilihannya: semua template **aktif** di kategori yang sama, ditambah template yang **sedang dipakai** undangan itu (meskipun sudah nonaktif). Setelah diganti, template nonaktif tadi tidak bisa dipilih lagi. Konten tidak berubah.
8. Validasi saat menyimpan konten mengikuti status efektif:

   | Status efektif | Validasi |
   |---|---|
   | DRAF | draf |
   | AKTIF | penuh (agar undangan yang sedang tayang tidak rusak) |
   | BERAKHIR | penuh (bisa aktif lagi kapan saja jika `ends_at` dimundurkan) |
   | NONAKTIF | draf (validasi penuh dijalankan saat diaktifkan kembali) |

9. Section wajib (`required`) tidak bisa dinonaktifkan. Data section nonaktif tetap tersimpan.
10. Item berulang (acara, love story, rekening, live streaming) bisa ditambah, dihapus, dan diurutkan dengan drag & drop (`@dnd-kit`) atau tombol panah naik/turun, dalam batas jumlah dari definisi kategori.
11. Konten undangan aktif boleh diubah kapan saja. Perubahan langsung terlihat setelah halaman di-refresh.

### Template tidak tersedia
12. Template dengan `is_available = false` (sudah dihapus dari kode) tidak bisa ditampilkan:
    - Aktivasi ditolak (langkah 4 di §4.3).
    - Undangan yang sudah aktif dengan template ini diberi peringatan merah di halaman detail dan di daftar undangan.
    - Developer bertanggung jawab tidak menghapus template yang masih dipakai undangan aktif.

### Tanggal & status
13. `ends_at` dipilih sebagai tanggal dan disimpan sebagai pukul 23:59:59 WIB pada tanggal itu.
14. `ends_at` boleh diubah kapan saja, dalam status apa pun. Undangan **BERAKHIR** otomatis menjadi **AKTIF** kembali jika `ends_at` dipindah ke masa depan.
15. Undangan **DRAF** boleh menyimpan `ends_at` yang sudah lewat, dengan peringatan kuning "Tanggal berakhir sudah lewat, undangan belum bisa diaktifkan". Aktivasi tetap menolaknya.
16. Saat mengubah `ends_at` ke tanggal yang sudah lewat untuk undangan aktif, UI menampilkan konfirmasi bahwa undangan akan langsung berakhir. Konfirmasi ini hanya di UI; API tidak butuh flag tambahan.
17. **Nonaktifkan** tidak menghapus data apa pun. Portal customer dan link publik langsung tertutup (lihat tabel status di [07](07-tampilan-undangan.md)).

### RSVP
18. `rsvp_max_pax`: 1–20, default 2.
19. `rsvp_deadline`: opsional, tidak boleh melewati `ends_at`. Keduanya divalidasi bersama saat tab Pengaturan disimpan; jika melanggar, simpan ditolak dengan pesan di field batas RSVP (tidak ada penyesuaian otomatis). Jika `ends_at` kosong, `rsvp_deadline` boleh diisi.

### Data pemesan
20. `customer_phone` dinormalisasi dengan `normalizePhone()` (aturan di [08](08-tamu.md) §5 nomor 2) sebelum disimpan, misalnya `0812-3456-7890` → `6281234567890`.

### Hapus
21. Hanya undangan **DRAF** atau **NONAKTIF** yang bisa dihapus. Admin harus mengetik slug undangan untuk konfirmasi.
22. Hapus bersifat permanen: tamu, RSVP, catatan pembayaran, dan media milik undangan ikut terhapus. File gambar dihapus dari disk setelah transaksi berhasil ([05](05-media.md) aturan 17).

### Undangan demo
23. Setiap kategori punya tepat satu undangan demo (`is_demo = true`). Demo dibuat otomatis saat API start dari `demoContent` di kode, hanya jika kategori itu belum punya demo. Perubahan `demoContent` di kode **tidak** menimpa demo yang sudah diedit admin.
24. Undangan demo diedit dari halaman Kategori (tombol "Edit Demo") dengan form konten yang sama, tetapi tanpa tab Pengaturan, Tamu, Pesan WA, RSVP, Pembayaran, dan Akses Customer. Demo tidak punya slug, `ends_at`, maupun link preview, tidak muncul di daftar undangan, dan tidak bisa dihapus. Di database, demo disimpan dengan `status = DRAFT` (hanya mengisi kolom, tidak bermakna).
25. Demo tidak memakai validasi penuh, tetapi admin diingatkan jika ada section aktif yang belum lengkap.

### Perubahan bersamaan
26. Form Konten dan Pengaturan mengirim `updatedAt` terakhir yang diketahuinya. Jika data di server sudah berubah, simpan ditolak (409 `EDIT_CONFLICT`) dengan pesan "Undangan sudah diubah oleh admin lain atau customer. Muat ulang halaman untuk melihat perubahan terbaru." (sejak fitur 15 customer juga bisa menyimpan dari portal)
    - Jika data di server berubah saat form tidak punya perubahan, form langsung memakai data baru. Jika form punya perubahan yang belum disimpan, perubahan itu tidak ditimpa dan simpan berikutnya ditolak, kecuali perubahan di server berasal dari simpanan admin yang sama di tab browser itu (misalnya menyimpan Konten saat Pengaturan sedang diubah).

## 6. Struktur Data
Tabel `invitations`, kolom `content` (jsonb). Lihat [02-model-data.md](../02-model-data.md#25-invitations).

## 7. API

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/api/admin/invitations` | query: `status` (DRAF/AKTIF/NONAKTIF/BERAKHIR), `category`, `q` (judul/slug/nama pemesan), `page`, `pageSize`; tanpa demo. Filter status efektif dihitung di SQL (`ends_at` dibanding `now()`). |
| POST | `/api/admin/invitations` | `{ categoryCode, templateSlug, slug, customerName?, customerPhone? }` |
| GET | `/api/admin/invitations/:id` | detail lengkap + `effectiveStatus` + `previewUrl` + `publicUrl` + `templateAvailable` |
| PUT | `/api/admin/invitations/:id/content` | `{ content, updatedAt }`; juga dipakai untuk undangan demo |
| PUT | `/api/admin/invitations/:id/settings` | `{ templateSlug, slug, endsAt, rsvpDeadline, rsvpMaxPax, musicId, musicEnabled, customerName, customerPhone, updatedAt }`; ditolak untuk demo |
| GET | `/api/admin/invitations/check-slug?slug=` | `{ available: boolean, reason? }` |
| POST | `/api/admin/invitations/:id/activate` | 422 + daftar error jika gagal validasi; sukses → `{ publicUrl, portalUrl, pin }` |
| POST | `/api/admin/invitations/:id/deactivate` | |
| DELETE | `/api/admin/invitations/:id` | body `{ confirmSlug }` |
| GET | `/api/admin/invitations/:id/portal` | `{ portalUrl, pin, previewUrl }` (null jika belum pernah aktif); lihat [11](11-portal-customer.md) |
| GET | `/api/admin/categories/:code/demo` | detail undangan demo (diedit lewat endpoint `content` di atas) |

Format error validasi konten:
```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Konten belum lengkap",
  "details": [ { "path": "acara.items.0.alamat", "section": "acara", "message": "Wajib diisi" } ] } }
```

Error lain: `409 CONFLICT` (slug sudah dipakai), `409 EDIT_CONFLICT` (data sudah diubah admin lain atau customer), `422 VALIDATION_ERROR` (aktivasi gagal, template tidak tersedia, `ends_at` lewat).

## 8. Halaman / UI

**`/admin/undangan`**: tabel undangan (judul, slug, kategori, template, status (badge warna), tanggal acara, tanggal berakhir, pemesan). Ada filter status & kategori, pencarian, dan tombol "Buat Undangan". Undangan aktif yang templatenya tidak tersedia diberi tanda peringatan merah. Menu "Undangan" ditambahkan ke sidebar. Di bawah tabel ada pagination bersama ([kuesioner pagination](../00-kuesioner-pagination.md)): "Menampilkan 1–10 dari N undangan", pilihan **Baris** 10/20/50/100 (default 10, diingat di browser), dan nomor halaman `‹ Sebelumnya 1 … 4 [5] 6 … 20 Berikutnya ›` (di bawah 640 px diringkas menjadi `‹ Halaman 5 / 20 ›`). Halaman, status, kategori, dan pencarian disimpan di alamat (`?page=3&status=AKTIF&q=andi`, tanpa menambah riwayat), jadi Kembali dari detail undangan membuka halaman & filter yang sama; halaman yang sudah tidak ada pindah ke halaman terakhir.

**`/admin/undangan/baru`**: form langkah demi langkah: kategori → template (kartu dengan gambar mini & harga) → slug & data pemesan.

**`/admin/undangan/[id]`**: header berisi judul, badge status, tombol **Aktifkan/Nonaktifkan**, **Buka Preview**, dan **Salin Link Undangan**. Tab-tabnya:

| Tab | Isi |
|---|---|
| Konten | Accordion per section: toggle + form. Section yang punya error ditandai merah. Tombol simpan menempel di bawah layar. Peringatan jika keluar halaman saat ada perubahan yang belum disimpan (link di aplikasi, tutup/reload tab; tombol back/forward browser tidak bisa dicegah). Pindah tab tidak menghilangkan perubahan. Jika aktivasi gagal, "Buka Konten" menandai semua isian yang masih kurang. "Aktifkan" saat konten belum disimpan meminta konten disimpan dulu. |
| Pengaturan | Template, slug, tanggal berakhir, RSVP (batas waktu, maks. orang), musik (dropdown + toggle "Musik aktif", [06](06-musik.md)), data pemesan |
| Akses Customer | Link preview, link kelola, PIN (disembunyikan, tombol tampilkan), tombol "Salin pesan untuk customer". Tombol "Buat PIN Baru" ditambahkan di fitur [11](11-portal-customer.md). |
| Tamu | Ditambahkan fitur [08](08-tamu.md), di antara Pengaturan dan Pesan WA: `GuestManager` (daftar, cari, filter status kirim, tambah, ubah, hapus, hapus massal, import CSV, salin link personal), ditambah tombol Kirim WA dan tandai kirim dari fitur [10](10-whatsapp.md). Tidak ada tab Tamu di editor demo. |
| Pesan WA | Ditambahkan fitur [10](10-whatsapp.md), di antara Tamu dan RSVP: editor pesan WA undangan (variabel, pratinjau, Kembalikan ke Default) dan Link Umum. Ikut tanda ● perubahan belum disimpan. Tidak ada tab Pesan WA di editor demo. |
| RSVP | Ditambahkan fitur [09](09-rsvp.md), di antara Pesan WA dan Akses Customer: `RsvpManager` (rekap, daftar respons, cari, filter, hapus, Unduh CSV). Tidak ada tab RSVP di editor demo. |
| Pembayaran | Ditambahkan fitur [12](12-pembayaran.md), di antara RSVP dan Akses Customer: ringkasan harga template & total tercatat, daftar catatan pembayaran, form catat/ubah dengan bukti bayar, hapus. Header detail menampilkan peringatan "Belum ada catatan pembayaran" untuk undangan yang pernah diaktifkan tanpa catatan, begitu juga dialog hasil aktivasi. Tidak ada tab Pembayaran di editor demo. |

**`/admin/kategori/[code]/demo`** (dari tombol "Edit Demo"): editor konten yang sama dengan tab Konten, dengan judul "Undangan Demo — <kategori>".

## 9. Struktur Kode
```
packages/shared/src/
├── invitation/
│   ├── status.ts                  # getEffectiveStatus()
│   ├── slug.ts                    # aturan slug + daftar slug terlarang
│   └── ends-at.ts                 # tanggal → 23:59:59 WIB
├── guest/phone.ts                 # normalizePhone(), formatPhone()
└── schemas/invitation.ts          # skema request API

apps/api/src/features/invitation/
├── invitation.routes.ts  invitation.controller.ts
├── invitation.service.ts          # buat, simpan, aktivasi, hapus
├── invitation.repository.ts
├── invitation.schema.ts           # skema request (dari shared)
├── invitation.demo.ts             # buat undangan demo saat start (dipanggil sync kategori)
└── index.ts
apps/api/src/shared/lib/crypto.ts  # token acak, enkripsi/dekripsi PIN (dipakai juga fitur 11)

apps/web/src/features/invitation/
├── api/
├── queries/       useInvitations, useInvitation, useDemoInvitation, useSaveContent, useSaveSettings,
│                  useActivate, useDeactivate, useDeleteInvitation, useSlugCheck, usePortalAccess
├── hooks/         useUnsavedChangesGuard, useEditBase (versi updatedAt yang dikirim form)
├── lib/           content-paths (nama field ↔ path error), own-versions (versi hasil simpan tab ini),
│                  issues (error aktivasi per section), access-message
├── components/
│   ├── InvitationTable.tsx  CreateInvitationWizard.tsx  InvitationDetailView.tsx
│   ├── DemoEditorView.tsx         # /admin/kategori/[code]/demo
│   ├── SettingsForm.tsx  StatusActions.tsx  ActivationDialog.tsx  DeleteInvitationCard.tsx
│   ├── CustomerAccessPanel.tsx    # tab Akses Customer (dilengkapi di fitur 11)
│   ├── UnsavedChangesDialog.tsx
│   └── editor/
│       ├── ContentEditor.tsx      # merakit panel section dari definisi kategori, validasi, simpan
│       ├── SectionPanel.tsx       # toggle + form + penanda error
│       ├── RepeatableItems.tsx    # tambah/hapus/urutkan item (@dnd-kit)
│       ├── image-fields.tsx       # ContentImageField / ContentImageListField (upload dari fitur 05)
│       ├── fields.tsx             # TextField, TextareaField, SelectField
│       └── issues-context.tsx     # error (merah) & peringatan demo (kuning) per field
├── forms/
│   ├── index.ts                   # map kategori → form section
│   └── pernikahan/                # satu komponen form per section
│       ├── simple-forms.tsx  MempelaiForm.tsx  list-forms.tsx
│       └── index.ts               # map sectionKey → komponen form
└── index.ts
```

### Tahapan pembangunan
1. **04a:** database, API lengkap, daftar undangan, wizard buat undangan, tab Pengaturan, aktivasi/nonaktif/hapus, dialog aktivasi, tab Akses Customer sederhana, pembuatan demo otomatis.
2. **04b:** editor konten (panel per section, 12 form, item berulang, penanda error per section, peringatan perubahan belum disimpan) dan editor demo.

## 10. Kriteria Penerimaan
- [ ] Admin bisa membuat undangan, dan konten awal terisi dari default kategori.
- [ ] Slug yang tidak valid, terlarang, atau sudah dipakai ditolak dengan pesan yang jelas.
- [ ] Draf bisa disimpan dengan field wajib masih kosong.
- [ ] Aktivasi gagal jika ada field wajib kosong di section aktif, dan error ditampilkan per section.
- [ ] Aktivasi gagal jika `ends_at` kosong atau sudah lewat.
- [ ] Aktivasi gagal jika template undangan sudah tidak tersedia di kode.
- [ ] Aktivasi pertama membuat link kelola dan PIN, lalu menampilkannya di dialog. Aktivasi ulang menampilkan link dan PIN yang sama.
- [ ] Mengaktifkan kembali undangan NONAKTIF menjalankan validasi penuh yang sama.
- [ ] Menyimpan undangan AKTIF atau BERAKHIR dengan data tidak lengkap ditolak; undangan NONAKTIF boleh disimpan sebagai draf.
- [ ] Section nonaktif tidak tampil di undangan, tetapi datanya tetap ada saat diaktifkan lagi.
- [ ] Slug tidak bisa diubah setelah undangan pernah aktif.
- [ ] Pilihan template saat mengganti hanya berisi template aktif di kategori yang sama dan template yang sedang dipakai.
- [ ] Mengubah `ends_at` ke masa depan membuat undangan berakhir menjadi aktif lagi.
- [ ] `rsvp_deadline` yang melewati `ends_at` ditolak.
- [ ] Nomor WA pemesan disimpan dalam bentuk ternormalisasi.
- [ ] Menyimpan dengan `updatedAt` lama ditolak dengan 409 `EDIT_CONFLICT`.
- [ ] Hanya undangan draf/nonaktif yang bisa dihapus, dengan konfirmasi slug.
- [ ] Undangan demo dibuat otomatis untuk setiap kategori, bisa diedit, tetapi tidak muncul di daftar undangan dan tidak bisa dihapus. Restart API tidak menimpa demo yang sudah diedit.

## 11. Pertanyaan Terbuka
- Tidak ada.
