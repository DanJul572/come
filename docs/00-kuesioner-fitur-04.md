# Kuesioner Fitur 04 — Manajemen Undangan

> Spesifikasi [features/04-undangan.md](features/04-undangan.md) sudah lengkap untuk alur utama, tetapi saat
> dicocokkan dengan kode fitur 01–03, ada beberapa hal yang belum diputuskan: bagian yang bergantung pada fitur
> yang belum dibangun, dan beberapa kasus tepi. Setiap pertanyaan disertai **rekomendasi**; cukup tulis
> *"setuju"* jika sependapat. Setelah kuesioner ini dijawab, spesifikasi 04 diperbarui lalu pembangunan dimulai.

---

## A. Urutan Pembangunan & Fitur yang Belum Ada

Fitur 04 memakai beberapa hal dari fitur yang belum dibangun:

| Bagian di fitur 04 | Bergantung pada | Kondisi sekarang |
|---|---|---|
| Field gambar: foto cover, foto pembuka, **galeri (minimal 1 foto saat aktivasi)**, foto love story, QRIS | 05 Media | Belum ada upload dan tabel `media` |
| Pilihan musik di tab Pengaturan | 06 Musik | Belum ada tabel `music` |
| Link kelola + PIN saat aktivasi pertama | 11 Portal Customer | Belum ada enkripsi PIN dan env `APP_KEY` |
| Tombol "Buka Preview" | 07 Tampilan Undangan | Halaman `/preview/<token>` belum ada |
| Tab Tamu, RSVP, Pembayaran | 08, 09, 12 | Belum ada |

### A1. Field gambar sebelum fitur 05
**Rekomendasi:** fitur 04 dibangun lebih dulu. Field gambar tampil di form, tetapi nonaktif dengan keterangan "Upload tersedia setelah fitur Media". Akibatnya, sebelum fitur 05 selesai, undangan hanya bisa diaktifkan jika section **Galeri** dinonaktifkan (karena galeri wajib berisi minimal 1 foto). Komponen field gambar dibuat sekarang, lalu disambungkan ke upload di fitur 05.

Alternatif: kerjakan fitur 05 lebih dulu, baru fitur 04.

**Jawaban:** saya setuju


### A2. Musik sebelum fitur 06
**Rekomendasi:** kolom `music_id` dan `music_enabled` dibuat sekarang, tetapi `music_id` belum diberi foreign key (tabelnya belum ada). Di tab Pengaturan, pilihan musik tampil nonaktif dengan keterangan "tersedia setelah fitur Musik". Foreign key ditambahkan di migrasi fitur 06.

**Jawaban:** saya setuju


### A3. Link kelola & PIN (bagian dari fitur 11)
Aktivasi pertama wajib membuat `portal_token` dan PIN, lalu menampilkannya di dialog sukses.

**Rekomendasi:** bagian ini dibangun di fitur 04: pembuatan token acak, PIN 6 digit, enkripsi AES-256-GCM dengan env `APP_KEY` baru (wajib diisi, divalidasi saat API start), dan tab "Akses Customer" versi sederhana (link preview, link kelola, PIN dengan tombol tampilkan, tombol "Salin pesan untuk customer"). Login portal, penguncian, dan "Buat PIN Baru" tetap di fitur 11.

**Jawaban:** saya setuju


### A4. Tombol "Buka Preview" sebelum fitur 07
**Rekomendasi:** tombol tetap ditampilkan dan membuka `/preview/<token>`. Halaman itu akan 404 sampai fitur 07 selesai. Tab Tamu, RSVP, dan Pembayaran belum ditampilkan sama sekali; tab ditambahkan bersama fiturnya masing-masing (seperti menu sidebar).

**Jawaban:** saya setuju


---

## B. Aturan Konten & Template

### B1. Validasi saat menyimpan undangan yang tidak berstatus DRAF
Aturan 8 menyebut validasi **penuh** untuk undangan yang sedang **AKTIF**, tetapi tidak menyebut BERAKHIR dan NONAKTIF.

**Rekomendasi:** 

| Status efektif | Validasi saat simpan konten |
|---|---|
| DRAF | draf |
| AKTIF | penuh |
| BERAKHIR | penuh (bisa aktif lagi kapan saja jika `ends_at` dimundurkan) |
| NONAKTIF | draf (validasi penuh tetap dijalankan saat diaktifkan kembali) |

**Jawaban:** saya setuju


### B2. Template yang boleh dipilih saat mengganti template
Aturan 7 menyebut "termasuk yang nonaktif, jika sebelumnya sudah dipakai". Riwayat template per undangan tidak disimpan, jadi maksud "sudah dipakai" perlu diperjelas.

**Rekomendasi:** pilihan template = semua template **aktif** di kategori yang sama, ditambah template yang **sedang dipakai** undangan itu (meskipun sudah nonaktif). Begitu diganti ke template lain, template nonaktif tadi tidak bisa dipilih lagi.

**Jawaban:** saya setuju


### B3. Template yang sudah dihapus dari kode (`is_available = false`)
Template seperti ini tidak bisa ditampilkan karena desainnya sudah tidak ada di kode.

**Rekomendasi:**
- Aktivasi ditolak dengan pesan "Template tidak tersedia, ganti template di tab Pengaturan".
- Undangan yang sudah aktif dengan template ini diberi peringatan merah di halaman detail dan di daftar undangan.
- Developer bertanggung jawab tidak menghapus template yang masih dipakai undangan aktif.

**Jawaban:** saya setuju


### B4. Aktivasi ulang dari NONAKTIF
Spesifikasi §4.3 menjelaskan langkah aktivasi, tetapi tidak menyebut apakah langkah yang sama berlaku saat mengaktifkan kembali undangan NONAKTIF.

**Rekomendasi:** ya. Setiap aktivasi menjalankan validasi penuh, mewajibkan `ends_at` di masa depan, dan mengecek template tersedia. Yang hanya terjadi sekali adalah pembuatan `activated_at`, link kelola, dan PIN. Dialog sukses tetap tampil (dengan PIN yang sama).

**Jawaban:** saya setuju


---

## C. Tanggal Berakhir & RSVP

### C1. `ends_at` di masa lalu saat masih DRAF
**Rekomendasi:** boleh disimpan (admin mungkin masih menunggu kepastian dari customer), tetapi tampilkan peringatan kuning "Tanggal berakhir sudah lewat, undangan belum bisa diaktifkan". Aktivasi tetap menolaknya.

**Jawaban:** saya setuju


### C2. `rsvp_deadline` melewati `ends_at`
Aturan 16 melarang `rsvp_deadline` melewati `ends_at`. Kasus yang belum dijelaskan: admin memajukan `ends_at` ke tanggal sebelum `rsvp_deadline` yang sudah diisi.

**Rekomendasi:** keduanya divalidasi bersama saat tab Pengaturan disimpan. Jika `rsvp_deadline` melewati `ends_at`, simpan ditolak dengan pesan di field batas RSVP. Tidak ada penyesuaian otomatis. Jika `ends_at` kosong, `rsvp_deadline` boleh diisi.

**Jawaban:** saya setuju


### C3. Konfirmasi mengubah `ends_at` ke tanggal lewat (aturan 14)
**Rekomendasi:** konfirmasi hanya di UI. API tidak butuh flag tambahan karena perubahan ini bisa dibatalkan dengan mengubah `ends_at` lagi.

**Jawaban:** saya setuju


---

## D. Undangan Demo

### D1. Kolom undangan demo
Di model data, `status` dan `preview_token` wajib diisi, padahal undangan demo tidak punya status dan tidak butuh link preview.

**Rekomendasi:**
- Demo disimpan dengan `status = DRAFT` (tidak dipakai, hanya mengisi kolom), tanpa `slug`, tanpa `ends_at`, `template_slug` kosong.
- `preview_token` dibuat boleh kosong, khusus untuk demo.
- Aturan database: undangan bukan demo wajib punya `slug` dan `preview_token`; maksimal satu demo per kategori (indeks unik parsial).
- Demo dibuat otomatis saat API start dari `demoContent` di kode, hanya jika kategori itu belum punya demo. Perubahan `demoContent` di kode **tidak** menimpa demo yang sudah diedit admin.

**Jawaban:** saya setuju


### D2. Halaman `/demo/<template>`
Saat ini halaman demo memakai `demoContent` dari kode.

**Rekomendasi:** dialihkan ke undangan demo di database di fitur 07 (bersama endpoint publik `/api/public/demo/:templateSlug`), bukan di fitur 04. Di fitur 04, demo hanya bisa diedit dari halaman Kategori (tombol "Edit Demo" diaktifkan).

**Jawaban:** saya setuju


---

## E. Lain-lain

### E1. Dua admin mengedit undangan yang sama
Spesifikasi belum membahas kasus ini. Tanpa penanganan, simpanan terakhir menimpa simpanan sebelumnya tanpa peringatan.

**Rekomendasi:** form mengirim `updatedAt` terakhir yang diketahuinya. Jika data di server sudah berubah, simpan ditolak (409) dengan pesan "Undangan sudah diubah oleh admin lain. Muat ulang halaman untuk melihat perubahan terbaru." Ini berlaku untuk tab Konten dan Pengaturan.

**Jawaban:** saya setuju


### E2. Normalisasi nomor WA pemesan
Kolom `customer_phone` disimpan dalam bentuk ternormalisasi. Fungsi `normalizePhone()` direncanakan di fitur 08.

**Rekomendasi:** `normalizePhone()` dibuat sekarang di `packages/shared` (format `628xxxxxxxxxx`) dan dipakai ulang oleh fitur 08 dan 10.

**Jawaban:** saya setuju


### E3. Urutkan item dengan drag & drop
Aturan 10 meminta item berulang (acara, love story, rekening, live streaming) bisa diurutkan dengan drag & drop.

**Rekomendasi:** memakai library `@dnd-kit` (ringan, mendukung sentuhan di ponsel dan keyboard), ditambah tombol panah naik/turun sebagai cadangan.

**Jawaban:** saya setuju


### E4. Pembagian commit
Fitur 04 cukup besar, terutama editor konten (12 form section).

**Rekomendasi:** dibagi menjadi dua commit:
1. **04a:** database, API lengkap, daftar undangan, wizard buat undangan, tab Pengaturan, aktivasi/nonaktif/hapus, dialog aktivasi, tab Akses Customer sederhana, pembuatan demo otomatis.
2. **04b:** editor konten (panel per section, 12 form, item berulang, penanda error per section, peringatan perubahan belum disimpan) dan editor demo.

**Jawaban:** saya setuju


---

## Catatan Tambahan

**Catatan:** jangan lupa update dokumen lain jika diperlukan
