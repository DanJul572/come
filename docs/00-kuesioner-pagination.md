# Kuesioner — Pagination Daftar Undangan & Tamu

> Permintaan: tambahkan pagination di menu **Undangan** dan submenu **Undangan → Tamu**, karena datanya berpotensi
> banyak, dengan memperhatikan tampilan ponsel di portal customer.
>
> Saat dicocokkan dengan kode, ternyata **pagination sudah ada** di API dan web, tetapi bentuknya minim sehingga mudah
> tidak terlihat: tombolnya baru muncul jika data lebih dari satu halaman (lebih dari 20 undangan / 50 tamu), dan
> hanya berupa "Sebelumnya / Berikutnya". Kuesioner ini membahas apa yang perlu diperbaiki. Setiap pertanyaan disertai
> **rekomendasi**; cukup tulis *"setuju"* jika sependapat.
>
> **Status:** semua rekomendasi disetujui (10 Desember 2026), lalu dibangun. Setelah dicoba, default diubah atas
> permintaan Anda menjadi **10 baris** untuk semua daftar (pilihan Baris 10/20/50/100; di ponsel 10 kartu per muat).

---

## Kondisi Sekarang

| Bagian | Kondisi di kode |
|---|---|
| API `GET /api/admin/invitations` | **Sudah paginated**: `page`, `pageSize` (maks. 100) → `{ items, total, page, pageSize }` |
| API daftar tamu (admin & portal) | **Sudah paginated**: `page`, `pageSize` (default 50, maks. 100), ditambah `counts` |
| API daftar RSVP / Kehadiran | **Sudah paginated**, pola sama dengan tamu |
| Daftar Undangan (`InvitationTable`) | 20 per halaman. Tombol **Sebelumnya / Berikutnya** + "Halaman X dari Y · N undangan", **hanya tampil jika > 20 undangan**. Halaman tidak disimpan di URL: buka detail lalu tekan Kembali → kembali ke halaman 1 dan filter hilang |
| Tab Tamu, layar ≥ 1024 px (`GuestManager`) | 50 per halaman, tombol **Sebelumnya / Berikutnya**, **hanya tampil jika > 50 tamu**. Tidak ada nomor halaman (padahal spesifikasi 08 menyebut "tabel dengan nomor halaman"), tidak bisa lompat ke halaman tertentu, tidak menggulir ke atas saat ganti halaman |
| Tab Tamu, layar < 1024 px (ponsel & portal) | Kartu + tombol **"Muat lebih banyak (N lagi)"**, 50 per ketukan. Untuk 1.000 tamu (batas maksimal) perlu 19 ketukan dan gulir sangat panjang; tidak ada cara cepat kembali ke atas (filter & pencarian) |
| Tab Kehadiran / RSVP (`RsvpManager`) | Sama persis dengan tab Tamu (Sebelumnya/Berikutnya di desktop, "Muat lebih banyak" di ponsel) |
| Komponen pagination bersama | **Belum ada**; tiga salinan kode tombol yang mirip |

Kesimpulan: **tidak perlu perubahan API.** Pekerjaannya di web: komponen pagination yang lebih jelas, dipakai ulang di
tiga daftar, dan pengalaman ponsel yang lebih baik untuk daftar panjang.

---

## A. Lingkup

### A1. Daftar mana yang diubah
**Rekomendasi:** ketiganya, memakai **satu komponen bersama** `shared/ui/pagination.tsx`:
Daftar Undangan (admin), Tab Tamu (admin & portal), dan Tab Kehadiran/RSVP (admin & portal). RSVP tidak diminta
secara eksplisit, tetapi jumlahnya bisa sama banyak dengan tamu dan kodenya hampir identik, jadi tidak masuk akal
dibiarkan berbeda.

**Jawaban:** setuju.

### A2. Pembagian commit
**Rekomendasi:** satu commit (web saja, tanpa migrasi/API), lalu entri `riwayat-commit.md` + commit hash seperti
biasa. Spesifikasi 04, 08, dan 09 diperbarui pada bagian tampilannya.

**Jawaban:** setuju.

---

## B. Tampilan Desktop / Tabel (admin, layar ≥ 1024 px)

### B1. Bentuk kontrol halaman
**Rekomendasi:** baris di bawah tabel:

```
Menampilkan 51–100 dari 1.000 tamu        ‹ Sebelumnya  1 … 4 [5] 6 … 20  Berikutnya ›
```

- Nomor halaman: selalu halaman pertama & terakhir, 1 halaman di kiri-kanan halaman aktif, sisanya "…".
- Halaman aktif ditandai dan diumumkan ke pembaca layar (`aria-current="page"`).
- Teks "Menampilkan X–Y dari N" memakai pemisah ribuan (`1.000`).

**Jawaban:** setuju.

### B2. Kapan kontrol ditampilkan
**Rekomendasi:** teks "Menampilkan 1–12 dari 12 tamu" **selalu tampil** selama ada data (supaya jelas bahwa daftar
memang dibatasi per halaman), sedangkan tombol halaman hanya tampil jika lebih dari satu halaman.

**Jawaban:** setuju.

### B3. Pilihan jumlah baris per halaman
**Rekomendasi:** ya, pilihan **20 / 50 / 100** di samping teks "Menampilkan…". Default tetap: Undangan 20, Tamu 50,
RSVP 50 (maks. 100 sesuai batas API). Mengganti jumlah baris kembali ke halaman 1. Pilihan disimpan di browser
(`localStorage`) per daftar, supaya admin tidak memilih ulang setiap kali membuka undangan.

**Jawaban:** setuju.

### B4. Halaman & filter disimpan di URL
**Rekomendasi:**
- **Daftar Undangan: ya.** `/admin/undangan?page=3&status=AKTIF&q=andi`. Membuka detail lalu menekan Kembali akan
  kembali ke halaman, filter, dan pencarian yang sama; link juga bisa dibagikan antar admin.
- **Tab Tamu & Kehadiran: tidak.** Halaman tetap selama tab terbuka, tetapi tidak masuk URL (pindah tab kembali ke
  halaman 1, karena tab Tamu & Kehadiran dilepas saat tersembunyi). Halaman detail & portal sudah memakai `?tab=`, dan menambah parameter halaman per tab membuat URL
  dan riwayat Kembali di ponsel membingungkan.

**Jawaban:** setuju.

### B5. Gulir saat ganti halaman
**Rekomendasi:** ya, setelah pindah halaman tampilan digulir halus ke awal daftar (bagian filter), bukan ke paling
atas halaman, sehingga penghitung dan filter tetap terlihat.

**Jawaban:** setuju.

---

## C. Tampilan Ponsel (portal customer & admin < 1024 px)

Pengguna portal hampir selalu memakai ponsel, jadi bagian ini yang paling penting.

### C1. Cara memuat daftar panjang di ponsel
Pilihan:
- **(a)** Tetap tombol "Muat lebih banyak" seperti sekarang.
- **(b)** **Muat otomatis saat menggulir mendekati bawah** (infinite scroll), dengan tombol "Muat lebih banyak" tetap ada
  sebagai cadangan jika pemuatan gagal atau browser tidak mendukung.
- **(c)** Nomor halaman ringkas seperti desktop: `‹  5 / 20  ›`.

**Rekomendasi: (b).** Di ponsel, customer menggulir daftar sambil menekan Kirim satu per satu; menekan tombol
setiap 50 tamu memutus alur itu, sedangkan nomor halaman (c) membuat kartu yang baru dikirim "hilang" ke halaman lain
dan sulit dilacak. Dengan (b) di bawah daftar selalu ada teks **"Menampilkan 150 dari 1.000 tamu"**, dan saat semua
sudah dimuat: **"Semua 1.000 tamu sudah ditampilkan"**.

**Jawaban:** setuju.

### C2. Tombol kembali ke atas
**Rekomendasi:** ya. Setelah menggulir sekitar dua layar ke bawah, muncul tombol bulat **↑** (44 × 44 px) di **kiri
bawah**, di atas tab bar portal (tombol "+ Tambah Tamu" sudah menempati kanan bawah). Mengetuknya menggulir ke filter
& pencarian. Hanya di layar < 1024 px.

**Jawaban:** setuju.

### C3. Penanda jumlah di bagian atas
**Rekomendasi:** di atas daftar kartu ditampilkan ringkas "1.000 tamu · 120 ditampilkan" (atau "12 cocok dengan
filter" saat mencari), supaya customer tahu daftar belum lengkap tanpa harus menggulir ke bawah. Penghitung "Total X
tamu · Y sudah dikirim" yang sudah ada tetap.

**Jawaban:** setuju.

### C4. Daftar Undangan admin di ponsel
Admin memakai laptop, jadi tabel undangan tetap tabel (bisa digeser samping di layar sempit). **Rekomendasi:** hanya
kontrol halamannya yang menyesuaikan: di bawah 640 px nomor halaman diringkas menjadi `‹  3 / 20  ›` dan teks
"Menampilkan…" turun ke baris sendiri, tanpa geser samping.

**Jawaban:** setuju.

---

## D. Pengecekan

### D1. Data uji
Pagination baru terlihat jika data melebihi satu halaman. **Rekomendasi:** saya membuat data uji sementara di database
dev, yaitu ±130 tamu (lewat Import CSV) di undangan uji `uji-portal-andi-sinta` yang masih ada, lalu dicek di 375 px,
360 px, dan 1280 px (admin & portal). Tamu uji dihapus setelah selesai. Untuk daftar Undangan (perlu > 20 undangan),
cukup dicek dengan memilih 20 baris per halaman bila jumlah undangan Anda sudah lebih dari 20; jika belum, saya tidak
membuat undangan uji tambahan kecuali Anda izinkan. Login admin di pane browser tetap Anda yang lakukan.

**Jawaban:** setuju.
