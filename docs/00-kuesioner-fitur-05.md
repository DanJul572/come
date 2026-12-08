# Kuesioner Fitur 05 — Media (Upload Gambar)

> Spesifikasi [features/05-media.md](features/05-media.md) sudah menjelaskan alur utama (upload, kompres WebP,
> versi Open Graph, hapus EXIF, pembersihan file yatim). Saat dicocokkan dengan dokumen arsitektur, model data,
> dan kode fitur 01–04, ada beberapa hal yang bertentangan atau belum diputuskan. Setiap pertanyaan disertai
> **rekomendasi**; cukup tulis *"setuju"* jika sependapat. Setelah kuesioner ini dijawab, spesifikasi 05
> diperbarui lalu pembangunan dimulai.

---

## A. Penyimpanan & Penyajian File

Kondisi sekarang:

| Bagian | Rencana di dokumen | Kondisi di kode |
|---|---|---|
| Penyajian `/uploads/*` | Nginx ([01-arsitektur.md](01-arsitektur.md) §2) | Nginx belum ada. Next.js hanya meneruskan `/api/*` ke API, jadi `/uploads/*` akan 404 |
| Folder upload | Volume `uploads` dipakai bersama api & nginx | Belum ada volume di `docker-compose.yml`, env `UPLOAD_DIR` belum ada di config API |
| Library | multer + sharp | Belum terpasang |

### A1. Siapa yang menyajikan `/uploads` sebelum Nginx ada
**Rekomendasi:** sampai Nginx dibuat (tahap deployment), **Express** menyajikan folder upload di `/uploads` dengan header `Cache-Control: public, max-age=31536000, immutable`, dan Next.js meneruskan `/uploads/*` ke API (sama seperti `/api/*`). Begitu Nginx ada, Nginx mengambil alih dan baris di Express cukup dimatikan lewat env. URL gambar tidak berubah.

Alternatif: bangun Nginx sekarang sebagai bagian fitur 05.

**Jawaban:**  saya setuju


### A2. Folder upload di Docker & development
**Rekomendasi:**
- Env baru `UPLOAD_DIR` (wajib, divalidasi saat API start; API membuat foldernya jika belum ada dan berhenti dengan pesan jelas jika tidak bisa menulis).
- Development: `UPLOAD_DIR=./uploads` di `apps/api` (masuk `.gitignore`).
- Docker: volume `uploads` di-mount ke container `api`, dimiliki user `node` agar bisa ditulis.
- Test integrasi memakai folder sementara yang dihapus setelah test selesai.

**Jawaban:**  saya setuju


---

## B. API & Model Data

### B1. Kode error upload
Spesifikasi 05 memakai `FILE_TOO_LARGE` (413) dan `UNSUPPORTED_FILE_TYPE` (415), sedangkan arsitektur dan kode (`ApiErrorCode`) sudah punya `PAYLOAD_TOO_LARGE` (413) dan `UNSUPPORTED_MEDIA_TYPE` (415).

**Rekomendasi:** memakai kode yang **sudah ada** dengan pesan khusus ("Ukuran maksimal 5 MB", "Format harus JPG, PNG, atau WebP"). Spesifikasi 05 disesuaikan. Frontend cukup menampilkan pesan dari API.

**Jawaban:**  saya setuju


### B2. Kolom tabel `media`
Model data [§2.6](02-model-data.md#26-media) belum cocok dengan aturan bisnis:
- Tidak ada kolom waktu upload, padahal aturan 7 menghapus media yatim yang **berumur lebih dari 24 jam**.
- `invitation_id` boleh null ("untuk bukti pembayaran yang belum ditautkan"), padahal aturan 4 dan endpoint mewajibkan `invitationId`. Pembayaran juga selalu milik satu undangan.

**Rekomendasi:** saya setuju

| Kolom | Perubahan |
|---|---|
| `invitation_id` | **wajib** (NOT NULL), hapus berantai saat undangan dihapus |
| `og_path` | boleh null (lihat B3) |
| `created_at` | **baru**, `timestamptz`, dipakai aturan 7 |
| `uploaded_by` | boleh null, `SET NULL` jika admin dihapus (sama seperti tabel lain) |

**Jawaban:** saya setuju

### B3. Versi Open Graph untuk setiap gambar
Aturan sekarang membuat JPEG 1200×630 untuk **setiap** upload. Padahal yang dipakai untuk preview link hanya **foto cover** (`getOgImage()` = `cover.foto`). Memotong QRIS, galeri, atau bukti bayar menjadi 1200×630 tidak berguna dan memakan disk. Selain itu, konten hanya menyimpan `{ mediaId, url }`, jadi fitur 07 belum tahu URL versi OG-nya.

**Rekomendasi:**
- Endpoint menerima field tambahan `og` (`true`/`false`, default `false`). Field **Foto cover** mengirim `og=true`; field lain tidak.
- Respons: `ogUrl` bernilai `null` jika versi OG tidak dibuat.
- Fitur 07 mengambil `og_path` dari tabel `media` berdasarkan `mediaId` foto cover. Konten tetap hanya menyimpan `{ mediaId, url }`.
- Crop memakai posisi "attention" dari sharp (mencari bagian paling menonjol, biasanya wajah), bukan crop tengah.

**Jawaban:**  saya setuju


### B4. Memeriksa gambar saat konten disimpan
Saat ini `PUT /api/admin/invitations/:id/content` hanya memeriksa bahwa `url` diawali `/uploads/`. Konten bisa merujuk `mediaId` milik undangan lain, atau `url` yang tidak cocok dengan `mediaId`-nya. Akibatnya gambar bisa hilang saat undangan lain dihapus, dan pembersihan yatim bisa salah hitung.

**Rekomendasi:** saat konten disimpan (termasuk undangan demo), API mengumpulkan semua `mediaId` di konten lalu:
1. memastikan setiap media **ada** dan **milik undangan itu**; jika tidak → `VALIDATION_ERROR` pada field gambar terkait ("Gambar tidak ditemukan, silakan upload ulang");
2. menulis ulang `url` dari database, sehingga url di konten selalu benar.

**Jawaban:**  saya setuju


---

## C. Pembersihan & Penghapusan

### C1. Cara menemukan media yang masih dipakai
Konten undangan berupa JSON dengan struktur berbeda per kategori. Tabel `payments` (bukti bayar) baru dibuat di fitur 12.

**Rekomendasi:**
- Fungsi di `packages/shared` yang mengumpulkan semua gambar `{ mediaId, url }` dari konten secara generik (menelusuri seluruh isi konten), sehingga kategori baru tidak perlu kode tambahan. Fungsi yang sama dipakai B4.
- Pembersihan menerima daftar "sumber rujukan" (konten undangan sekarang, bukti bayar ditambahkan di fitur 12).

**Jawaban:** saya setuju


### C2. Penjadwal tugas harian
Proyek belum punya penjadwal (cron).

**Rekomendasi:** pembersihan berjalan di dalam proses API: sekali beberapa menit setelah start, lalu setiap 24 jam (`setInterval`, tanpa library baru). Ditambah skrip CLI `media:cleanup` (seperti `admin:create`) untuk dijalankan manual. Hasilnya ditulis ke log (jumlah media & file yang dihapus).

Alternatif: cron di VPS yang memanggil skrip CLI.

**Jawaban:** saya setuju


### C3. Upload yang lama tidak disimpan
Media yang baru diunggah baru dirujuk setelah admin klik **Simpan**. Jika form dibiarkan terbuka lebih dari 24 jam tanpa disimpan, media itu bisa sudah terhapus oleh pembersihan.

**Rekomendasi:** batas 24 jam tetap. Kasus ini ditangani B4: saat disimpan, admin mendapat pesan "Gambar tidak ditemukan, silakan upload ulang" pada field yang bersangkutan.

**Jawaban:** saya setuju


### C4. Menghapus file saat undangan dihapus
Baris `media` ikut terhapus berantai di database, tetapi file di disk harus dihapus terpisah. Jika penghapusan file gagal, file tertinggal tanpa baris.

**Rekomendasi:**
- Daftar file dibaca sebelum undangan dihapus. Setelah transaksi database berhasil, file dihapus satu per satu; kegagalan hanya dicatat di log (undangan tetap terhapus).
- Pembersihan harian juga menghapus **file di folder upload yang tidak punya baris** di tabel `media` dan berumur lebih dari 24 jam.

**Jawaban:** saya setuju


### C5. Kegagalan saat upload
**Rekomendasi:** file hasil sharp ditulis ke nama sementara lalu di-rename. Jika penyimpanan baris `media` gagal, file yang sudah ditulis langsung dihapus.

**Jawaban:** saya setuju


---

## D. Keamanan & Pemrosesan Gambar

### D1. Bukti bayar "hanya terlihat oleh admin"
Fitur 12 aturan 6 menyebut foto bukti bayar hanya terlihat oleh admin, tetapi semua file di `/uploads` bisa dibuka siapa pun yang tahu URL-nya. Nama file berupa UUID acak sehingga tidak bisa ditebak, tetapi link tetap bisa tersebar (misalnya ikut tersalin).

**Rekomendasi:** untuk tahap 1, **terima** risiko ini: bukti bayar memakai URL UUID yang tidak bisa ditebak dan tidak pernah tampil di halaman publik. Kalimat di fitur 12 diperjelas menjadi "hanya ditampilkan di halaman admin". Keputusan akhir bisa ditinjau lagi saat fitur 12.

Alternatif: bukti bayar disimpan di folder terpisah dan hanya bisa dibuka lewat endpoint admin yang memeriksa login.

**Jawaban:** saya setuju


### D2. Batasan pemrosesan gambar
**Rekomendasi:**
- **Batas piksel:** gambar di atas 50 megapiksel ditolak (file 5 MB bisa berisi gambar raksasa yang menghabiskan memori server saat diproses). Pesan: "Resolusi gambar terlalu besar".
- **Gambar animasi** (WebP/PNG animasi): hanya frame pertama yang disimpan.
- **PNG/WebP transparan:** versi WebP tetap transparan; versi OG (JPEG) diberi latar putih.
- **Warna:** dikonversi ke sRGB (misalnya JPEG CMYK dari aplikasi desain).
- **HEIC** (foto iPhone) tidak diterima; pesan error menyebut format yang didukung.
- Tipe file dicek dari isi file oleh sharp, bukan dari ekstensi atau `Content-Type`.

**Jawaban:** saya setuju


### D3. Rate limit upload
**Rekomendasi:** 60 upload per menit **per admin** (berdasarkan id admin dari session, bukan IP), disimpan di memori seperti rate limit login. Pesan: "Terlalu banyak upload. Coba lagi sebentar lagi."

**Jawaban:** saya setuju


---

## E. Antarmuka

### E1. Upload banyak foto di galeri
**Rekomendasi:**
- Satu request per file, maksimal 3 berjalan bersamaan, masing-masing dengan progres sendiri.
- Jika admin memilih lebih banyak file dari sisa slot (misalnya 5 file saat galeri sudah 7/10), hanya 3 file pertama yang diunggah dan muncul pesan "Hanya 3 foto yang ditambahkan, galeri maksimal 10 foto".
- Foto masuk sesuai urutan dipilih. Jika sebagian gagal, foto yang berhasil tetap masuk dan file yang gagal ditampilkan dengan pesan error-nya.
- Urutkan dengan drag & drop memakai `@dnd-kit` (sudah dipakai di fitur 04).

**Jawaban:** saya setuju


### E2. Selama upload berlangsung
**Rekomendasi:** tombol **Simpan** konten dinonaktifkan selama masih ada upload yang berjalan, dengan keterangan "Menunggu upload selesai". Menghapus gambar dari field hanya mengosongkan field (file dibersihkan oleh tugas harian setelah tidak dirujuk).

**Jawaban:** saya setuju


### E3. Syarat "galeri harus dinonaktifkan" dari fitur 04
Sebelum fitur 05, undangan hanya bisa diaktifkan jika section Galeri dinonaktifkan.

**Rekomendasi:** keterangan "Upload tersedia setelah fitur Media" dan catatan syarat ini dihapus dari form dan dari [features/04-undangan.md](features/04-undangan.md). Galeri kembali mengikuti aturan normal (minimal 1 foto jika aktif).

**Jawaban:** saya setuju


### E4. Pembagian commit
**Rekomendasi:** dibagi menjadi dua commit:
1. **05a (backend):** tabel `media`, `POST /api/admin/media`, pemrosesan sharp, penyajian `/uploads` (A1), volume & env (A2), pemeriksaan gambar saat simpan konten (B4), penghapusan file saat undangan dihapus, pembersihan harian + skrip CLI.
2. **05b (frontend):** `ImageField`, `ImageListField`, `useUploadMedia`, penggantian `ImageFieldPlaceholder` di semua form, pembaruan dokumen (E3).

**Jawaban:** saya setuju


---

## Catatan Tambahan

**Catatan:** tolong ubah dokumen yang perlu diubah
