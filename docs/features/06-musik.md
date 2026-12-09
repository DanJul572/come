# Fitur 06 — Koleksi Musik

> Status: Draf v2 · 9 Desember 2026
> Keputusan tambahan: [00-kuesioner-fitur-06.md](../00-kuesioner-fitur-06.md)

## 1. Tujuan
Admin mengelola daftar musik latar berupa **link file .mp3**, lalu memilih satu musik untuk setiap undangan.

## 2. Ruang Lingkup
**Termasuk:** tambah/ubah/nonaktifkan/hapus musik, uji putar di dashboard, pilih musik per undangan di tab Pengaturan.
**Tidak termasuk:** upload file musik ke server, pemotongan (trim) musik, playlist lebih dari satu lagu.

**Sudah ada dari fitur sebelumnya:**
- Fitur 03: komponen `MusicPlayer` di `_core` (aturan 5, 6, 7 di bawah). Fitur ini tidak mengubahnya.
- Fitur 04: kolom `music_id` dan `music_enabled` di `invitations` (tanpa foreign key), dan pilihan musik nonaktif di tab Pengaturan. Fitur ini menambahkan foreign key dan mengaktifkan pilihan musik.

**Selesai di [fitur 07](07-tampilan-undangan.md):** pemutaran musik di halaman publik, demo, dan preview, termasuk pilihan musik undangan demo (kartu "Musik Demo" di editor demo, endpoint `PUT /api/admin/categories/:code/demo/music`, aturan 8).

## 3. User Story
- Sebagai **admin**, saya ingin menambah musik baru dengan memasukkan judul dan link .mp3.
- Sebagai **admin**, saya ingin memilih musik untuk setiap undangan, atau mematikannya.
- Sebagai **tamu**, saya ingin mendengar musik setelah membuka undangan, dan bisa menjeda musiknya.

## 4. Alur
```
/admin/musik ──▶ "Tambah Musik" (dialog) ──▶ isi judul + URL ──▶ "Tes Putar" ──▶ Simpan

Pengaturan undangan ──▶ pilih musik dari dropdown (musik aktif) + toggle "Musik aktif" ──▶ Simpan

Halaman undangan ──▶ tamu klik "Buka Undangan" ──▶ musik mulai diputar (berulang)     (fitur 07)
                 ──▶ tombol mengambang putar/jeda di pojok layar
```

## 5. Aturan Bisnis
1. URL di-trim, wajib URL valid dengan protokol `https:`, maksimal 500 karakter. Ekstensi `.mp3` disarankan tetapi tidak dipaksakan, karena sebagian layanan hosting file memakai URL tanpa ekstensi.
2. Judul di-trim, wajib, maksimal 150 karakter. Judul dan URL tidak harus unik.
3. Musik yang sedang dipakai undangan **tidak bisa dihapus**, hanya bisa dinonaktifkan. Musik nonaktif tidak muncul di pilihan baru, tetapi undangan yang sudah memakainya tetap memutarnya.
4. Musik yang tidak dipakai undangan mana pun bisa dihapus permanen.
5. Di halaman undangan, musik diputar hanya setelah tamu menekan "Buka Undangan", karena browser melarang suara otomatis sebelum ada interaksi pengguna.
6. Jika file musik gagal dimuat, pemutar disembunyikan tanpa mengganggu undangan. Karena file baru dimuat saat diputar, tombol bisa tampil sebentar lalu hilang.
7. Musik diputar berulang (loop).
8. Di mode demo dan preview, musik tetap diputar agar customer bisa merasakan hasil akhirnya (fitur 07).
9. **"Dipakai"** berarti `music_id` undangan merujuk musik itu, apa pun status undangannya, termasuk undangan yang toggle musiknya dimatikan dan undangan demo. Angka ini yang tampil sebagai `usedCount`.
10. API **tidak** mengunduh atau mengecek link musik (mencegah SSRF). Admin mengeceknya dengan tombol **Tes Putar**; tombol ini dianjurkan tetapi tidak wajib sebelum simpan.
11. Pengaturan undangan:
    - `musicId` harus ada di tabel `music`.
    - Memilih musik **lain** hanya boleh musik aktif. Mempertahankan musik yang sekarang tetap boleh walaupun sudah nonaktif.
    - `musicEnabled = true` wajib punya `musicId` ("Pilih musik terlebih dahulu").
    - Undangan demo tetap ditolak di endpoint pengaturan.
12. Mengubah URL atau judul musik langsung berlaku di semua undangan yang memakainya.

## 6. Struktur Data
Tabel `music` ([02-model-data.md §2.7](../02-model-data.md#27-music)): `id`, `title`, `url`, `is_active`, `created_at`, `updated_at`.

Foreign key `invitations.music_id → music.id` dengan `ON DELETE RESTRICT`, ditambah index `invitations.music_id`. Jika hapus musik kalah balapan dengan undangan yang baru memilihnya, pelanggaran foreign key dijawab 409 yang sama dengan aturan 3.

## 7. API

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/api/admin/music?active=true\|false` | semua musik, urut judul A–Z, tanpa halaman. Item: `{ id, title, url, isActive, usedCount, createdAt, updatedAt }` |
| POST | `/api/admin/music` | `{ title, url }` → 201, musik aktif |
| PUT | `/api/admin/music/:id` | `{ title, url, isActive }` (lengkap, juga untuk toggle aktif di tabel). Tanpa kunci optimistik |
| DELETE | `/api/admin/music/:id` | 204; 409 `CONFLICT` jika masih dipakai, dengan pesan "Musik masih dipakai N undangan. Nonaktifkan saja agar tidak muncul di pilihan baru." |

`PUT /api/admin/invitations/:id/settings` ([04](04-undangan.md)) menerapkan aturan 11.

## 8. Halaman / UI
- **`/admin/musik`** (menu sidebar "Musik", di antara Kategori dan Akun):
  - Tabel: judul, URL (dipotong, bisa disalin), status (badge Aktif/Nonaktif), "Dipakai" (jumlah undangan), tombol putar kecil, Edit, toggle aktif, Hapus.
  - Tambah dan ubah memakai dialog berisi judul, URL, dan tombol **Tes Putar**. Hasil tes: "Sedang diputar" atau "Link tidak bisa diputar. Pastikan link langsung ke file audio (bukan halaman berbagi Google Drive/Dropbox)." Jika URL tidak berakhiran `.mp3`, tampil keterangan kuning yang tidak menahan simpan.
  - Ubah musik yang dipakai: peringatan bahwa perubahan langsung berlaku di N undangan.
  - Nonaktifkan musik yang dipakai: langsung, dengan keterangan "tetap diputar di N undangan".
  - Hapus: nonaktif jika `usedCount > 0` (dengan keterangan alasannya); jika boleh, minta konfirmasi hapus permanen.
  - Hanya satu suara diputar dalam satu halaman: memutar musik lain menghentikan yang sebelumnya, dan menutup dialog menghentikan Tes Putar.
- **Pengaturan undangan**:
  - Dropdown: "Tanpa musik", semua musik aktif, dan musik yang sedang dipakai undangan ini jika sudah nonaktif (label "(nonaktif)"). Data dari `GET /api/admin/music`, disaring di browser.
  - Tombol putar pratinjau di samping dropdown.
  - Toggle "Musik aktif": menyala otomatis saat memilih musik dari "Tanpa musik"; mati dan nonaktif saat "Tanpa musik" dipilih.
- **Halaman undangan** (fitur 07): tombol mengambang dengan ikon putar/jeda (komponen `MusicPlayer` dari `_core`, gayanya bisa diatur template).

## 9. Struktur Kode
```
packages/shared/src/
├── schemas/music.ts        # createMusicSchema, updateMusicSchema, listMusicQuerySchema, pesan
└── types/music.ts          # MusicItem

apps/api/src/features/music/
├── music.routes.ts  music.controller.ts  music.service.ts  music.repository.ts  music.schema.ts
├── music.test.ts
└── index.ts

apps/web/src/features/music/
├── api/  queries/ (useMusicList, useCreateMusic, useUpdateMusic, useDeleteMusic)
├── components/ (MusicTable, MusicFormDialog, MusicSelect, PreviewPlayButton, ...)
├── lib/ (audio preview: satu suara per halaman)
└── index.ts

apps/web/src/app/admin/(protected)/musik/page.tsx
apps/web/src/templates/_core/MusicPlayer.tsx   # sudah ada (fitur 03)
```

## 10. Kriteria Penerimaan
- [ ] Admin bisa menambah musik dengan URL https dan memutarnya di dashboard.
- [ ] URL tanpa `https://` ditolak.
- [ ] Musik yang dipakai undangan tidak bisa dihapus, tetapi bisa dinonaktifkan.
- [ ] Musik nonaktif tidak muncul di dropdown undangan baru, tetapi tetap tersimpan di undangan lama.
- [ ] (Fitur 07) Musik mulai diputar setelah "Buka Undangan" ditekan dan bisa dijeda; musik nonaktif tetap diputar di undangan lama.
- [ ] (Fitur 07) Jika URL musik rusak, undangan tetap tampil normal tanpa tombol musik.

## 11. Pertanyaan Terbuka
- Tidak ada. Keputusan ada di [00-kuesioner-fitur-06.md](../00-kuesioner-fitur-06.md).
