# Fitur 06 — Koleksi Musik

> Status: Draf v1 · 7 Desember 2026

## 1. Tujuan
Admin mengelola daftar musik latar berupa **link file .mp3**, lalu memilih satu musik untuk setiap undangan.

## 2. Ruang Lingkup
**Termasuk:** tambah/ubah/nonaktifkan musik, uji putar di dashboard, pilih musik per undangan, pemutar musik di halaman undangan.
**Tidak termasuk:** upload file musik ke server, pemotongan (trim) musik, playlist lebih dari satu lagu.

## 3. User Story
- Sebagai **admin**, saya ingin menambah musik baru dengan memasukkan judul dan link .mp3.
- Sebagai **admin**, saya ingin memilih musik untuk setiap undangan, atau mematikannya.
- Sebagai **tamu**, saya ingin mendengar musik setelah membuka undangan, dan bisa menjeda musiknya.

## 4. Alur
```
/admin/musik ──▶ "Tambah Musik" ──▶ isi judul + URL ──▶ "Tes Putar" ──▶ Simpan

Pengaturan undangan ──▶ pilih musik dari dropdown (musik aktif) + toggle "Musik aktif"

Halaman undangan ──▶ tamu klik "Buka Undangan" ──▶ musik mulai diputar (berulang)
                 ──▶ tombol mengambang putar/jeda di pojok layar
```

## 5. Aturan Bisnis
1. URL wajib `https://` dan maksimal 500 karakter. Ekstensi `.mp3` disarankan tetapi tidak dipaksakan, karena sebagian layanan hosting file memakai URL tanpa ekstensi. Admin diminta memakai tombol **Tes Putar** sebelum menyimpan.
2. Judul wajib, maksimal 150 karakter.
3. Musik yang sedang dipakai undangan **tidak bisa dihapus**, hanya bisa dinonaktifkan. Musik nonaktif tidak muncul di pilihan baru, tetapi undangan yang sudah memakainya tetap memutarnya.
4. Musik yang tidak dipakai undangan mana pun bisa dihapus permanen.
5. Di halaman undangan, musik diputar hanya setelah tamu menekan "Buka Undangan", karena browser melarang suara otomatis sebelum ada interaksi pengguna.
6. Jika file musik gagal dimuat, pemutar disembunyikan tanpa mengganggu undangan.
7. Musik diputar berulang (loop).
8. Di mode demo dan preview, musik tetap diputar agar customer bisa merasakan hasil akhirnya.

## 6. Struktur Data
Tabel `music`, serta kolom `music_id` dan `music_enabled` di `invitations`. Lihat [02-model-data.md](../02-model-data.md#27-music).

Kolom `music_id` dan `music_enabled` sudah dibuat di fitur 04 tanpa foreign key. Migrasi fitur ini menambahkan foreign key `music_id → music`, dan mengaktifkan dropdown musik di tab Pengaturan undangan yang sebelumnya nonaktif.

## 7. API

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/api/admin/music?active=` | daftar musik + `usedCount` |
| POST | `/api/admin/music` | `{ title, url }` |
| PUT | `/api/admin/music/:id` | `{ title, url, isActive }` |
| DELETE | `/api/admin/music/:id` | 409 `MUSIC_IN_USE` jika masih dipakai |

## 8. Halaman / UI
- **`/admin/musik`**: tabel musik (judul, URL, status, jumlah undangan yang memakai) dengan tombol putar kecil per baris, edit, aktif/nonaktif, dan hapus.
- **Pengaturan undangan**: dropdown musik dengan tombol putar pratinjau, dan toggle "Musik aktif".
- **Halaman undangan**: tombol mengambang dengan ikon putar/jeda (komponen `MusicPlayer` dari `_core`, gayanya bisa diatur template).

## 9. Struktur Kode
```
apps/api/src/features/music/
├── music.routes.ts  music.controller.ts  music.service.ts  music.repository.ts  index.ts

apps/web/src/features/music/
├── api/  queries/ (useMusicList, useCreateMusic, useUpdateMusic, useDeleteMusic)
├── components/ (MusicTable, MusicForm, MusicSelect, PreviewPlayButton)
└── index.ts

apps/web/src/templates/_core/MusicPlayer.tsx
```

## 10. Kriteria Penerimaan
- [ ] Admin bisa menambah musik dengan URL https dan memutarnya di dashboard.
- [ ] URL tanpa `https://` ditolak.
- [ ] Musik yang dipakai undangan tidak bisa dihapus, tetapi bisa dinonaktifkan.
- [ ] Musik nonaktif tidak muncul di dropdown undangan baru, tetapi tetap diputar di undangan lama.
- [ ] Musik mulai diputar setelah "Buka Undangan" ditekan dan bisa dijeda.
- [ ] Jika URL musik rusak, undangan tetap tampil normal tanpa tombol musik.

## 11. Pertanyaan Terbuka
- Tidak ada.
