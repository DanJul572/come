# Fitur 05 — Media (Upload Gambar)

> Status: Draf v2 · 8 Desember 2026
> Keputusan tambahan: [00-kuesioner-fitur-05.md](../00-kuesioner-fitur-05.md)

## 1. Tujuan
Admin mengunggah gambar (foto cover, mempelai, galeri, love story, QRIS, bukti bayar). Gambar otomatis dikompres agar undangan cepat dibuka, dan foto cover dibuatkan versi khusus untuk preview link WhatsApp.

## 2. Ruang Lingkup
**Termasuk:** upload, validasi, kompres ke WebP, versi Open Graph (JPEG) untuk foto cover, penghapusan EXIF, penyajian file di `/uploads`, pemeriksaan gambar saat konten disimpan, pembersihan file yatim.

**Sudah ada dari fitur 04:** form konten menampilkan field gambar sebagai placeholder nonaktif (`ImageFieldPlaceholder`). Fitur ini menggantinya dengan `ImageField` / `ImageListField`, dan melengkapi penghapusan file gambar saat undangan dihapus ([04](04-undangan.md) aturan 22). Syarat sementara "galeri harus dinonaktifkan agar undangan bisa diaktifkan" hilang setelah fitur ini selesai.

**Tidak termasuk:** upload video (video cukup link YouTube), upload oleh customer, crop manual di browser, Nginx (dibuat di tahap deployment; sampai saat itu Express yang menyajikan `/uploads`).

## 3. User Story
- Sebagai **admin**, saya ingin mengunggah foto langsung dari form section tanpa memikirkan ukuran file.
- Sebagai **tamu**, saya ingin undangan terbuka cepat walaupun jaringan lambat.
- Sebagai **customer**, saya ingin link undangan di WhatsApp menampilkan foto cover.

## 4. Alur
```
Admin pilih file di field gambar
   ──▶ validasi di browser (tipe & ukuran) ──▶ POST /api/admin/media (multipart)
   ──▶ server: cek tipe asli file & resolusi ──▶ sharp:
         1. putar otomatis sesuai EXIF, lalu hapus EXIF; warna ke sRGB; animasi → frame pertama
         2. resize sisi terpanjang maks 1600 px (tidak diperbesar) ──▶ WebP kualitas 80
         3. hanya jika og=true (foto cover): versi OG JPEG 1200×630, crop "attention",
            latar putih untuk gambar transparan, kualitas 80
   ──▶ tulis ke nama sementara lalu rename: uploads/YYYY/MM/<uuid>.webp (dan <uuid>-og.jpg)
   ──▶ simpan baris media (gagal → file dihapus lagi)
   ──▶ respons { id, url, ogUrl, width, height }
   ──▶ form menyimpan { mediaId, url } ke konten (tersimpan saat admin klik Simpan)

Admin klik Simpan konten
   ──▶ API mengumpulkan semua { mediaId } di konten ──▶ setiap media harus ada & milik undangan ini
   ──▶ url di konten ditulis ulang dari database ──▶ simpan
```

## 5. Aturan Bisnis

### Upload
1. Tipe yang diterima: JPEG, PNG, WebP. Tipe dicek dari isi file oleh sharp, bukan dari ekstensi atau `Content-Type`. HEIC dan format lain ditolak dengan pesan "Format harus JPG, PNG, atau WebP".
2. Ukuran maksimal **5 MB** per file sebelum kompres.
3. Resolusi maksimal **50 megapiksel**. Gambar yang lebih besar ditolak dengan pesan "Resolusi gambar terlalu besar" (mencegah gambar raksasa menghabiskan memori server).
4. Gambar animasi (WebP/PNG animasi) disimpan sebagai frame pertama. Gambar transparan tetap transparan di versi WebP.
5. Setiap media terikat ke satu undangan (`invitation_id`, wajib), termasuk undangan demo dan bukti bayar.
6. Versi Open Graph hanya dibuat jika request mengirim `og=true` (field **Foto cover**). Media lain punya `og_path = null` dan respons `ogUrl = null`. Fitur [07](07-tampilan-undangan.md) mengambil `og_path` dari tabel `media` berdasarkan `mediaId` foto cover.
7. Rate limit: 60 upload per menit **per admin** (id admin dari session), disimpan di memori. Pesan: "Terlalu banyak upload. Coba lagi sebentar lagi."
8. File ditulis ke nama sementara lalu di-rename. Jika penyimpanan baris `media` gagal, file yang sudah ditulis langsung dihapus.

### Penyajian file
9. File disajikan di `/uploads/...` dengan cache panjang (`Cache-Control: public, max-age=31536000, immutable`). Nama file unik, jadi tidak perlu invalidasi cache.
10. Sampai Nginx dibuat, **Express** menyajikan folder upload (dimatikan lewat env `SERVE_UPLOADS=false` begitu Nginx mengambil alih), dan Next.js meneruskan `/uploads/*` ke API seperti `/api/*`. URL gambar tidak berubah.
11. Semua file di `/uploads` bisa dibuka siapa pun yang tahu URL-nya. Nama file berupa UUID acak yang tidak bisa ditebak. Bukti bayar tidak pernah tampil di halaman publik, dan tetap disimpan di `/uploads` seperti media lain ([fitur 12](12-pembayaran.md) aturan 6, [kuesioner 12](../00-kuesioner-fitur-12.md) B3).

### Konten & rujukan
12. Saat konten disimpan (termasuk undangan demo), setiap `mediaId` di konten harus **ada** dan **milik undangan itu**. Jika tidak, simpan ditolak (`VALIDATION_ERROR` di field gambar terkait) dengan pesan "Gambar tidak ditemukan, silakan upload ulang". `url` di konten selalu ditulis ulang dari database.
13. Mengganti atau menghapus gambar di form hanya mengubah konten dan membuat media baru. Media lama menjadi **yatim** (tidak dirujuk oleh konten mana pun).

### Pembersihan & penghapusan
14. Media yang masih dipakai dicari di semua "sumber rujukan": konten undangan (semua objek `{ mediaId, url }` di dalam konten, ditelusuri secara generik sehingga kategori baru tidak perlu kode tambahan) dan bukti bayar (`payments.proof_media_id`, [fitur 12](12-pembayaran.md) aturan 7). FK bukti bayar memakai `ON DELETE NO ACTION`, jadi jika pembersihan bentrok dengan penyimpanan pembayaran, database menolak penghapusan dan pembersihan mencoba lagi besok.
15. **Pembersihan yatim** berjalan di dalam proses API: sekali 5 menit setelah start, lalu setiap 24 jam. Yang dihapus:
    - media yang tidak dirujuk dan berumur lebih dari 24 jam (baris dan file);
    - file di folder upload yang tidak punya baris di tabel `media` dan berumur lebih dari 24 jam.

    Hasilnya ditulis ke log. Skrip CLI `media:cleanup` menjalankan pembersihan yang sama secara manual.
16. Upload yang tidak disimpan lebih dari 24 jam bisa sudah terhapus. Saat konten disimpan, admin mendapat pesan dari aturan 12 dan cukup mengunggah ulang.
17. Menghapus undangan menghapus semua medianya: baris ikut terhapus berantai di database, lalu file dihapus satu per satu setelah transaksi berhasil. Kegagalan menghapus file hanya dicatat di log (undangan tetap terhapus); sisa file dibersihkan oleh aturan 15.

## 6. Struktur Data
Tabel `media`. Lihat [02-model-data.md](../02-model-data.md#26-media).

## 7. API

| Method | Endpoint | Keterangan |
|---|---|---|
| POST | `/api/admin/media` | multipart: `file`, `invitationId`, `og` (`true`/`false`, opsional) → `201 { data: { id, url, ogUrl, width, height } }` |
| GET | `/uploads/<tahun>/<bulan>/<file>` | file gambar (sementara oleh Express, nanti Nginx) |

Error memakai kode yang sudah ada:

| Kode | Status | Kapan | Pesan |
|---|---|---|---|
| `PAYLOAD_TOO_LARGE` | 413 | file > 5 MB | "Ukuran maksimal 5 MB" |
| `UNSUPPORTED_MEDIA_TYPE` | 415 | bukan JPEG/PNG/WebP | "Format harus JPG, PNG, atau WebP" |
| `VALIDATION_ERROR` | 422 | file tidak ada, `invitationId` tidak valid, resolusi > 50 MP | pesan per field |
| `NOT_FOUND` | 404 | undangan tidak ada | "Undangan tidak ditemukan" |
| `RATE_LIMITED` | 429 | > 60 upload per menit | "Terlalu banyak upload. Coba lagi sebentar lagi." |

## 8. Halaman / UI
- Komponen **`ImageField`** (satu gambar): area klik/seret, pratinjau, tombol ganti & hapus, indikator progres upload.
- Komponen **`ImageListField`** (galeri):
  - grid pratinjau, penghitung "7/10", hapus per foto, urutkan dengan seret (`@dnd-kit`);
  - upload banyak file: satu request per file, maksimal 3 berjalan bersamaan, masing-masing dengan progres sendiri;
  - jika file yang dipilih melebihi sisa slot, hanya file pertama sebanyak sisa slot yang diunggah, dengan pesan "Hanya 3 foto yang ditambahkan, galeri maksimal 10 foto";
  - foto masuk sesuai urutan dipilih; jika sebagian gagal, yang berhasil tetap masuk dan yang gagal ditampilkan dengan pesan error-nya.
- Selama masih ada upload yang berjalan, tombol **Simpan** konten nonaktif dengan keterangan "Menunggu upload selesai".
- Pesan error yang jelas: "Ukuran maksimal 5 MB", "Format harus JPG, PNG, atau WebP" (dicek di browser sebelum upload, dan dari API).

## 9. Struktur Kode
```
packages/shared/src/media/
├── constants.ts             # batas ukuran, tipe, resolusi, galeri
└── collect.ts               # collectImages(): semua { mediaId, url } di dalam konten

apps/api/src/features/media/
├── media.routes.ts  media.controller.ts
├── media.service.ts         # validasi, proses sharp, simpan file, cek rujukan konten
├── media.image.ts           # pemrosesan sharp (WebP + OG)
├── media.storage.ts         # tulis/hapus file di UPLOAD_DIR, path ↔ url
├── media.repository.ts
├── media.rateLimit.ts
├── media.cleanup.ts         # pembersihan yatim + penjadwal harian
└── index.ts
apps/api/src/scripts/media-cleanup.ts   # pnpm --filter @come/api media:cleanup

apps/web/src/features/media/
├── api/media.api.ts         # uploadMedia() lewat XMLHttpRequest (progres upload)
├── queries/useUploadMedia.ts
├── lib/upload-rules.ts      # cek file di browser, jatah slot galeri
├── lib/upload-queue.ts      # antrean galeri: 3 sekaligus, urutan sesuai pilihan
├── components/
│   ├── MediaUploadScope.tsx # undangan pemilik upload + status "masih mengunggah" untuk form
│   ├── ImageField.tsx       # satu gambar (value/onChange)
│   └── ImageListField.tsx   # galeri (value/onChange, urutkan dengan @dnd-kit)
└── index.ts

apps/web/src/features/invitation/components/editor/image-fields.tsx
                             # ContentImageField / ContentImageListField: komponen di atas
                             # yang diikat ke form konten (react-hook-form) dan error per field
```

`ImageField` dan `ImageListField` tidak bergantung pada form tertentu, jadi form pembayaran ([12](12-pembayaran.md)) memakai `ImageField` yang sama di dalam `MediaUploadScope`.

Pembangunan dibagi dua commit: **05a** (database, API, pemrosesan, penyajian `/uploads`, cek rujukan konten, hapus file, pembersihan) dan **05b** (komponen form dan penggantian placeholder).

## 10. Kriteria Penerimaan
- [ ] Foto JPEG 4 MB berukuran 4000 px berhasil diunggah, disimpan sebagai WebP dengan sisi terpanjang ≤ 1600 px.
- [ ] Versi OG 1200×630 JPEG dibuat untuk foto cover, dan tidak dibuat untuk gambar lain.
- [ ] File > 5 MB, gambar > 50 MP, atau file non-gambar (meskipun ekstensinya diganti `.jpg`) ditolak.
- [ ] Data EXIF (termasuk lokasi GPS) tidak ada di file hasil.
- [ ] Foto yang diambil dalam posisi miring tampil dengan orientasi yang benar.
- [ ] Konten yang merujuk media milik undangan lain ditolak saat disimpan.
- [ ] Galeri tidak bisa melebihi 10 foto.
- [ ] Menghapus undangan menghapus file gambarnya dari disk.
- [ ] Media yatim dan file tanpa baris yang berumur > 24 jam terhapus oleh pembersihan.

## 11. Pertanyaan Terbuka
- Tidak ada. Keputusan ada di [00-kuesioner-fitur-05.md](../00-kuesioner-fitur-05.md).
