# Fitur 05 — Media (Upload Gambar)

> Status: Draf v1 · 7 Desember 2026

## 1. Tujuan
Admin mengunggah gambar (foto cover, mempelai, galeri, love story, QRIS, bukti bayar). Gambar otomatis dikompres agar undangan cepat dibuka, dan dibuatkan versi khusus untuk preview link WhatsApp.

## 2. Ruang Lingkup
**Termasuk:** upload, validasi, kompres ke WebP, versi Open Graph (JPEG), penghapusan EXIF, penyajian file lewat Nginx, pembersihan file yatim.
**Sudah ada dari fitur 04:** form konten menampilkan field gambar sebagai placeholder nonaktif (`ImageFieldPlaceholder`). Fitur ini menggantinya dengan `ImageField` / `ImageListField`, dan melengkapi penghapusan file gambar saat undangan dihapus ([04](04-undangan.md) aturan 22).

**Tidak termasuk:** upload video (video cukup link YouTube), upload oleh customer, crop manual di browser.

## 3. User Story
- Sebagai **admin**, saya ingin mengunggah foto langsung dari form section tanpa memikirkan ukuran file.
- Sebagai **tamu**, saya ingin undangan terbuka cepat walaupun jaringan lambat.
- Sebagai **customer**, saya ingin link undangan di WhatsApp menampilkan foto cover.

## 4. Alur
```
Admin pilih file di field gambar
   ──▶ validasi di browser (tipe & ukuran) ──▶ POST /api/admin/media (multipart)
   ──▶ server: cek tipe asli file ──▶ sharp:
         1. putar otomatis sesuai EXIF, lalu hapus EXIF
         2. resize lebar/tinggi maks 1600 px (tidak diperbesar) ──▶ WebP kualitas 80
         3. buat versi OG: JPEG 1200×630 (crop tengah), kualitas 80
   ──▶ simpan ke uploads/YYYY/MM/<uuid>.webp dan <uuid>-og.jpg
   ──▶ simpan baris media ──▶ respons { id, url, ogUrl, width, height }
   ──▶ form menyimpan { mediaId, url } ke konten (tersimpan saat admin klik Simpan)
```

## 5. Aturan Bisnis
1. Tipe yang diterima: JPEG, PNG, WebP. Tipe dicek dari isi file (magic bytes), bukan hanya ekstensi.
2. Ukuran maksimal **5 MB** per file sebelum kompres.
3. Upload galeri boleh memilih beberapa file sekaligus, dengan total galeri maksimal 10 foto.
4. Setiap media terikat ke satu undangan (`invitation_id`), termasuk undangan demo.
5. File disajikan oleh Nginx di `/uploads/...` dengan cache panjang (`Cache-Control: public, max-age=31536000, immutable`). Nama file unik, jadi tidak perlu invalidasi cache.
6. Mengganti gambar membuat media baru. Media lama menjadi **yatim** (tidak dirujuk oleh konten mana pun).
7. **Pembersihan yatim:** tugas terjadwal harian menghapus media yang tidak dirujuk konten atau pembayaran dan berumur lebih dari 24 jam.
8. Menghapus undangan menghapus semua medianya beserta file di disk.
9. Rate limit: 60 upload per menit per admin.

## 6. Struktur Data
Tabel `media`. Lihat [02-model-data.md](../02-model-data.md#26-media).

## 7. API

| Method | Endpoint | Keterangan |
|---|---|---|
| POST | `/api/admin/media` | multipart: `file`, `invitationId` → `{ data: { id, url, ogUrl, width, height } }` |

Error khusus: `FILE_TOO_LARGE` (413), `UNSUPPORTED_FILE_TYPE` (415).

## 8. Halaman / UI
- Komponen **`ImageField`** (satu gambar): area klik/seret, pratinjau, tombol ganti & hapus, indikator progres upload.
- Komponen **`ImageListField`** (galeri): grid pratinjau, upload banyak file, urutkan dengan seret, hapus per foto, penghitung "7/10".
- Pesan error yang jelas: "Ukuran maksimal 5 MB", "Format harus JPG, PNG, atau WebP".

## 9. Struktur Kode
```
apps/api/src/features/media/
├── media.routes.ts  media.controller.ts
├── media.service.ts         # validasi, proses sharp, simpan file
├── media.repository.ts
├── media.cleanup.ts         # tugas harian hapus media yatim
└── index.ts

apps/web/src/features/media/
├── api/  queries/ (useUploadMedia)
├── components/ (ImageField, ImageListField)
└── index.ts
```

## 10. Kriteria Penerimaan
- [ ] Foto JPEG 4 MB berukuran 4000 px berhasil diunggah, disimpan sebagai WebP dengan sisi terpanjang ≤ 1600 px.
- [ ] Versi OG 1200×630 JPEG ikut dibuat.
- [ ] File > 5 MB atau file non-gambar (meskipun ekstensinya diganti `.jpg`) ditolak.
- [ ] Data EXIF (termasuk lokasi GPS) tidak ada di file hasil.
- [ ] Foto yang diambil dalam posisi miring tampil dengan orientasi yang benar.
- [ ] Galeri tidak bisa melebihi 10 foto.
- [ ] Media yatim berumur > 24 jam terhapus oleh tugas harian.

## 11. Pertanyaan Terbuka
- Tidak ada.
