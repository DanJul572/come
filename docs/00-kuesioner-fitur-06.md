# Kuesioner Fitur 06 — Koleksi Musik

> Spesifikasi [features/06-musik.md](features/06-musik.md) sudah menjelaskan alur utama (daftar musik berupa link
> .mp3, pilih musik per undangan, pemutar di halaman undangan). Saat dicocokkan dengan model data dan kode fitur
> 01–05, ada beberapa hal yang belum diputuskan atau bergantung pada fitur lain. Setiap pertanyaan disertai
> **rekomendasi**; cukup tulis *"setuju"* jika sependapat. Setelah kuesioner ini dijawab, spesifikasi 06
> diperbarui lalu pembangunan dimulai.

---

## Kondisi Sekarang

| Bagian | Rencana di dokumen | Kondisi di kode |
|---|---|---|
| Tabel `music` | [02-model-data.md §2.7](02-model-data.md#27-music): `id`, `title`, `url`, `is_active` | Belum ada |
| `invitations.music_id` / `music_enabled` | FK ke `music` ditambahkan fitur 06 | Kolom sudah ada tanpa FK. Semua baris `null` / `false`, karena API menolak nilai lain (`MUSIC_NOT_AVAILABLE_MESSAGE`) |
| Tab Pengaturan undangan | Dropdown musik + toggle "Musik aktif" | Dropdown nonaktif berisi "Tanpa musik" saja, tanpa toggle |
| `MusicPlayer` (`templates/_core/`) | Tombol putar/jeda, mulai setelah "Buka Undangan", loop, sembunyi jika gagal | **Sudah ada** sejak fitur 03 (aturan 5, 6, 7 sudah terpenuhi) |
| Halaman undangan publik & preview | Memutar musik undangan | Belum ada (fitur 07). `/demo/<template>` masih memakai `demoContent` dari kode dengan `music={null}` |
| Kode error `MUSIC_IN_USE` | Spesifikasi §7 | Tidak ada di `ApiErrorCode` |
| Menu sidebar "Musik" | [13 §6](features/13-dashboard-admin.md), di antara Kategori dan Akun | Belum ada (sengaja ditunda sampai fiturnya dibuat) |

---

## A. Model Data

### A1. Kolom tabel `music`
Model data hanya punya `id`, `title`, `url`, `is_active`. Tanpa kolom waktu, daftar musik tidak bisa diurutkan dengan stabil dan admin tidak tahu kapan musik terakhir diubah.

**Rekomendasi:**

| Kolom | Tipe |
|---|---|
| `id` | uuid PK (uuid v7, sama seperti tabel lain) |
| `title` | varchar(150) |
| `url` | varchar(500) |
| `is_active` | boolean, default true |
| `created_at` / `updated_at` | timestamptz (**baru**) |

Tanpa `created_by`/`updated_by` dan tanpa aturan unik pada judul atau URL (judul yang sama dengan versi berbeda tetap boleh).

**Jawaban:** saya setuju


### A2. Foreign key `invitations.music_id`
**Rekomendasi:** `music_id → music.id` dengan **ON DELETE RESTRICT**, ditambah index pada `invitations.music_id` (PostgreSQL tidak membuat index FK otomatis; index dipakai untuk menghitung `usedCount`). Migrasi aman karena semua `music_id` saat ini `null`. Jika hapus musik kalah balapan dengan undangan yang baru memilihnya, pelanggaran FK diubah menjadi respons 409 yang sama dengan aturan 3.

**Jawaban:** saya setuju


### A3. Arti "musik dipakai undangan"
Aturan 3 dan 4 serta kolom `usedCount` belum menjelaskan undangan mana yang dihitung.

**Rekomendasi:** dihitung **semua undangan yang `music_id`-nya merujuk musik itu**, apa pun statusnya (draf, aktif, nonaktif, berakhir), termasuk undangan yang toggle musiknya dimatikan dan undangan demo. Ini sama dengan aturan foreign key, sehingga angka di tabel selalu cocok dengan alasan musik tidak bisa dihapus.

**Jawaban:** saya setuju


---

## B. API

### B1. Kode error saat musik masih dipakai
Spesifikasi memakai `409 MUSIC_IN_USE`, sedangkan `ApiErrorCode` sudah punya `CONFLICT` (409).

**Rekomendasi:** memakai kode yang **sudah ada** (`CONFLICT`) dengan pesan khusus, misalnya *"Musik masih dipakai 3 undangan. Nonaktifkan saja agar tidak muncul di pilihan baru."* Sama seperti keputusan B1 di fitur 05. Spesifikasi 06 disesuaikan.

**Jawaban:** saya setuju


### B2. Validasi judul & URL
**Rekomendasi:**
- Judul: di-trim, wajib, maksimal 150 karakter.
- URL: di-trim, harus URL valid dengan protokol `https:`, maksimal 500 karakter. Ekstensi `.mp3` tidak dipaksakan (aturan 1).
- API **tidak** mengecek apakah link bisa diputar (tidak mengunduh dari server), karena server yang mengambil URL bebas dari admin membuka celah keamanan (SSRF). Pengecekan dilakukan admin dengan tombol **Tes Putar** di browser.
- Skema Zod di `packages/shared` dipakai bersama API dan form.

**Jawaban:** saya setuju


### B3. Bentuk daftar & ubah musik
**Rekomendasi:**
- `GET /api/admin/music?active=true|false` mengembalikan semua musik (tanpa halaman, jumlahnya kecil), diurutkan judul A–Z. Tiap item: `{ id, title, url, isActive, usedCount, createdAt, updatedAt }`.
- `PUT /api/admin/music/:id` mengirim lengkap `{ title, url, isActive }`, juga untuk tombol aktif/nonaktif di tabel.
- Tanpa kunci optimistik `updatedAt` (sama seperti ubah harga template): data musik sederhana dan jarang diubah bersamaan.

**Jawaban:** saya setuju


---

## C. Musik di Pengaturan Undangan

### C1. Aturan simpan pengaturan
Kode sekarang menolak semua nilai musik. Penggantinya perlu aturan untuk musik nonaktif dan kombinasi toggle.

**Rekomendasi** (meniru aturan 7 fitur 04 untuk template):
1. `musicId` harus ada di tabel `music`.
2. Memilih musik **lain** hanya boleh musik aktif. Mempertahankan musik yang sekarang tetap boleh walaupun sudah nonaktif (aturan 3).
3. `musicEnabled = true` wajib punya `musicId`. Jika tidak, error di field `musicEnabled`: *"Pilih musik terlebih dahulu"*.
4. Undangan demo tetap ditolak di endpoint ini (lihat C3).

**Jawaban:** saya setuju


### C2. Tampilan pilihan musik
**Rekomendasi:**
- Dropdown berisi "Tanpa musik", semua musik aktif, dan musik yang sedang dipakai undangan ini jika sudah nonaktif (diberi label "(nonaktif)") agar nilainya tidak hilang.
- Data dropdown dari `GET /api/admin/music` (semua musik), disaring di browser.
- Tombol putar pratinjau di samping dropdown.
- Toggle "Musik aktif": otomatis menyala saat admin memilih musik dari "Tanpa musik", mati dan nonaktif saat "Tanpa musik" dipilih. Admin tetap bisa mematikannya sambil mempertahankan pilihan musik.

**Jawaban:** saya setuju


### C3. Musik undangan demo (aturan 8)
Aturan 8 meminta musik diputar di mode demo, tetapi:
- undangan demo tidak punya tab Pengaturan (API pengaturan menolak demo), dan
- `/demo/<template>` belum membaca undangan demo dari database; itu dikerjakan fitur 07.

Pilihan:
- **(a)** Fitur 06 menambah pilihan musik di editor demo (`/admin/kategori/[code]/demo`) beserta endpoint-nya. Musik baru terdengar di `/demo` setelah fitur 07.
- **(b)** Pilihan musik demo dan pemutarannya di `/demo` serta `/preview` dikerjakan sekaligus di **fitur 07**, dan dicatat di spesifikasi 07.

**Rekomendasi:** **(b)**. Pilihan musik demo yang dibuat sekarang belum bisa dilihat hasilnya, dan fitur 07 memang mengubah cara halaman demo mengambil data. Fitur 06 tetap fokus pada koleksi musik dan pengaturan undangan biasa.

**Jawaban:** saya setuju


---

## D. Halaman `/admin/musik`

### D1. Form tambah/ubah & Tes Putar
**Rekomendasi:**
- Tambah dan ubah memakai dialog berisi judul, URL, dan tombol **Tes Putar**.
- Tes Putar memutar URL langsung di browser dan menampilkan hasilnya: "Sedang diputar" atau *"Link tidak bisa diputar. Pastikan link langsung ke file audio (bukan halaman berbagi Google Drive/Dropbox)."*
- Tes Putar **tidak wajib** sebelum simpan (aturan 1 hanya "diminta"), tetapi ada keterangan di bawah field URL. Jika URL tidak berakhiran `.mp3`, tampil keterangan kuning yang tidak menahan simpan.
- Hanya satu suara diputar dalam satu halaman: memutar musik lain menghentikan yang sebelumnya, dan menutup dialog menghentikan Tes Putar.

**Jawaban:** saya setuju


### D2. Aksi di tabel
**Rekomendasi:**
- Kolom: judul, URL (dipotong, bisa disalin), status (badge Aktif/Nonaktif), "Dipakai" (jumlah undangan), tombol putar kecil, Edit, toggle aktif, Hapus.
- **Hapus** nonaktif jika `usedCount > 0` (dengan keterangan alasannya); API tetap menolak dengan 409. Jika boleh, minta konfirmasi bahwa musik dihapus permanen.
- **Nonaktifkan** musik yang dipakai: langsung, dengan keterangan "tetap diputar di N undangan".
- **Ubah URL** musik yang dipakai: peringatan di dialog bahwa perubahan langsung berlaku di N undangan.
- Menu sidebar **"Musik"** ditambahkan di antara Kategori dan Akun.

**Jawaban:** saya setuju


---

## E. Lingkup & Pengujian

### E1. Pembagian tahap
**Rekomendasi:** **satu commit** (tidak dipecah 06a/06b seperti fitur 04 dan 05): migrasi + shared + API + halaman `/admin/musik` + pengaturan undangan + test + dokumen. Ukurannya jauh lebih kecil dari fitur 05.

**Jawaban:** saya setuju


### E2. Pemutaran di halaman undangan & pengujian
`MusicPlayer` sudah ada, tetapi halaman publik dan preview baru dibuat di fitur 07. Jadi kriteria penerimaan "musik mulai diputar setelah Buka Undangan" dan "URL rusak → tanpa tombol musik" baru bisa dicek menyeluruh di fitur 07.

**Rekomendasi:**
- Fitur 06 tidak mengubah `MusicPlayer`. Catatan: karena `preload="none"`, link rusak baru ketahuan saat tamu membuka undangan; tombol tampil sebentar lalu hilang. Ini masih sesuai aturan 6.
- Test integrasi API (CRUD, validasi, 409 saat dipakai, aturan C1) dan unit test skema di shared. Test lama *"refuses music until fitur 06"* diganti.
- Halaman `/admin/musik` dan tab Pengaturan dicek manual oleh Anda di browser, karena saya tidak punya akun admin development.
- Dokumen yang diperbarui: spesifikasi 06 v2, model data §2.5 & §2.7, catatan di spesifikasi 07 (C3), dan `riwayat-commit.md`.

**Jawaban:** saya setuju
