# Kuesioner Lanjutan (Putaran 2)

> Sebagian besar jawaban di `00-kuesioner.md` sudah jelas. File ini berisi:
> 1. Ringkasan pemahaman saya, untuk Anda koreksi bila keliru.
> 2. Pertanyaan yang masih perlu dipastikan. Setiap pertanyaan saya sertai **rekomendasi**;
>    jika setuju, cukup tulis *"setuju"* di baris **Jawaban:**.
> 3. Draf struktur proyek per fitur, sesuai permintaan di Catatan Tambahan.
>
> Setelah file ini terisi, saya mulai menulis dokumentasi per fitur. Belum ada kode yang ditulis.

---

## 1. Ringkasan Pemahaman

### Yang sudah jelas

| Topik | Keputusan |
|---|---|
| Operator | Semua konten undangan diisi oleh **admin**. Customer tidak mengedit konten maupun tampilan. |
| Demo | Customer diberi beberapa link demo: konten contoh yang sama, gaya template berbeda. |
| Kategori | Banyak kategori acara (pernikahan, khitanan, dll.). Setiap kategori punya form sendiri. |
| Section | Daftar section lengkap. Admin bisa mengaktifkan/menonaktifkan (toggle) section per undangan. Tidak ada section custom bebas: semua konten mengikuti struktur baku per section. |
| Template | Dibuat oleh developer lewat kode, dengan struktur kode yang baku agar cepat. |
| Media | Galeri maksimal 10 foto. Video hanya berupa link (YouTube). |
| Preview | Tidak ada live preview. Admin menyimpan, lalu halaman di-refresh. |
| Bahasa | Satu bahasa, sesuai yang diketik admin. |
| Tamu | Input manual atau import CSV, berisi nama dan nomor HP. Ada link personal per tamu. |
| Fitur tamu | RSVP dan Amplop Digital saja (tahap ini). Tidak ada pembagian sesi acara per tamu. |
| WhatsApp | Dikirim dari nomor customer sendiri: customer klik nama tamu, lalu WA terbuka dengan pesan yang sudah terisi. Pesan bisa diubah customer, nilai default dari kita. |
| Bisnis | Bayar sekali, tidak ada paket gratis/premium. Undangan aktif setelah pembayaran divalidasi admin. Tanggal kedaluwarsa diatur admin per undangan. |
| Skala | Sekitar 5–10 undangan aktif per bulan, sekitar 300 tamu per undangan. |
| URL | `domain.com/nama-undangan` |
| Stack | Next.js + Laravel + SQLite (perlu dibahas, lihat bagian F). |
| Dokumentasi | Bahasa Indonesia, satu file per fitur. |

### Draf alur utama

```
1. Customer menghubungi admin
2. Admin mengirim link demo template:  domain.com/demo/<slug-template>
3. Customer memilih template
4. Admin membuat undangan: pilih kategori + template, isi form, toggle section,
   tentukan slug URL dan tanggal kedaluwarsa
5. Customer membayar (transfer manual + upload bukti / Midtrans)
6. Admin memvalidasi pembayaran → undangan AKTIF
7. Customer membuka halaman kelola: daftar tamu, edit pesan WA, klik "Kirim"
8. Tamu membuka link → melihat undangan, mengisi RSVP, melihat amplop digital
9. Lewat tanggal kedaluwarsa → undangan NONAKTIF
```

**Jawaban (koreksi alur jika ada):**


---

## A. Alur & Akses Customer

Dari jawaban Anda, customer ternyata tetap butuh halaman sendiri: untuk upload bukti bayar, mengelola tamu, mengedit pesan WA, dan melihat hasil RSVP.

### A1. Bagaimana customer memesan?
- **(a)** Lewat chat WA/DM ke admin, lalu admin mencatat pesanan di dashboard.
- **(b)** Lewat landing page berisi katalog template dan form pemesanan.

**Rekomendasi:** (a) untuk tahap pertama. Landing page katalog bisa ditambahkan nanti.

**Jawaban:** sebenarnya transaksi pada aplikasi ini bisa dilakukan diliar apps, jadi hanya perlu mengirimkan bukti bayar ke admin, leway wa email ataupun lainnya, adminlah yang akan enable undangannya nanti midtrans hanya salahsatu opsinya. setelah bayar, maka admin akan memberikan form yang terhubung langsung ke database untuk input data tamu, di form yang sama nantinya akan ada status berapa yang hadir atau tidak hadir, data ini didapat dari tamu yang mengiri kehadian pada undangan


### A2. Bagaimana customer masuk ke halaman kelolanya?
- **(a)** Akun login (email + password) yang dibuatkan admin.
- **(b)** Link rahasia tanpa login, misalnya `domain.com/kelola/<kode-acak>`, ditambah PIN 6 digit.
- **(c)** Login dengan nomor WA + OTP (butuh layanan pengirim OTP, berbayar).

**Rekomendasi:** (b). Customer tidak perlu mengingat password, admin tidak perlu mengurus akun, dan PIN mencegah orang lain masuk jika link tersebar.

**Jawaban:** b


### A3. Siapa yang mengisi daftar tamu (manual/CSV)?
Customer di halaman kelolanya, admin di dashboard, atau keduanya?

**Rekomendasi:** keduanya.

**Jawaban:** keduanya


### A4. Kapan admin mengisi konten, sebelum atau sesudah pembayaran?
Jika sebelum bayar, apakah customer boleh melihat undangannya sendiri (dengan konten asli) untuk dicek?

**Rekomendasi:** admin boleh mengisi kapan saja. Sebelum aktif, undangan hanya bisa dilihat lewat link preview khusus dengan tanda "PREVIEW", dan tidak bisa dibuka publik lewat `domain.com/nama-undangan`. Revisi konten diminta customer lewat chat ke admin (di luar aplikasi).

**Jawaban:** ya, user bisa melihat previewnya sebelum benar-benar diaktifkan


### A5. Admin ada berapa orang?
Satu akun admin, atau beberapa admin dengan hak akses yang sama?

**Rekomendasi:** bisa beberapa admin, semua dengan hak akses yang sama (tanpa pembagian peran).

**Jawaban:** bisa beberapa admin dan semuanya punya akses yang sama ke database yang sama


---

## B. Kategori, Template & Section

### B1. Kategori apa saja yang dibuat di tahap pertama?
Arsitektur akan mendukung banyak kategori, tetapi form per kategori perlu dirancang satu per satu.

**Rekomendasi:** tahap pertama **Pernikahan** dulu, lalu Khitanan, Aqiqah, Ulang Tahun, dan lainnya. Sebutkan daftar dan urutan prioritasnya.

**Jawaban:** untuk sekarang fokus pada pernikahan dulu, cuman siapkan artistektusnya agar bisa menambah kategori baru nantinya


### B2. Apakah satu template hanya untuk satu kategori?

**Rekomendasi:** ya. Template pernikahan hanya untuk kategori pernikahan, karena section-nya berbeda (misalnya "Mempelai" vs "Anak yang dikhitan").

**Jawaban:** yaps, satu template hanya untuk satu kategori


### B3. Urutan section ditentukan oleh siapa?
- **(a)** Tetap, sesuai desain template (diatur developer di kode). Admin hanya toggle aktif/nonaktif.
- **(b)** Admin bisa mengubah urutan section per undangan.

**Rekomendasi:** (a), karena desain template biasanya bergantung pada urutan section.

**Jawaban:** a


### B4. Section dengan isi berulang
Beberapa section berisi lebih dari satu item:
- **Acara**: Akad dan Resepsi (dua item, masing-masing dengan tanggal, jam, alamat, dan link maps sendiri)
- **Love Story**: beberapa cerita
- **Amplop Digital**: beberapa rekening/e-wallet

**Rekomendasi:** section tersebut berisi daftar item. Admin bisa menambah, menghapus, dan mengurutkan item di dalamnya, dengan batas maksimal per section.

**Jawaban:** ya, saya setuju


### B5. Musik latar
Apakah ada musik latar? Jika ada, apakah admin mengunggah file musik per undangan, atau memilih dari koleksi musik yang disediakan?

**Rekomendasi:** ada, bisa di-toggle. Admin memilih dari koleksi atau mengunggah MP3 (maksimal 5 MB).

**Jawaban:** ya, saya setuju, nanti ada list musiknya berupa link ke file .mp3, ini nanti juga bisa ditambahkan.


### B6. Data untuk link demo

**Rekomendasi:** setiap kategori punya satu set data contoh yang dikelola admin. Semua template dalam kategori yang sama memakai data contoh itu di `domain.com/demo/<slug-template>`.

**Jawaban:** jadi saya ingin nantinya user diberikan link yang berbeda tapi kontennya sama untuk demo agar bisa memilih mana yang mereka sukai. jadi templanya resusable.


### B7. Daftar section kategori Pernikahan
Mohon koreksi: coret yang tidak perlu, tambahkan yang kurang.

| Section | Isi utama |
|---|---|
| Cover | Nama panggilan mempelai, tanggal, foto cover, teks "Untuk [nama tamu]", tombol "Buka Undangan" |
| Pembuka / Ayat / Kutipan | Salam pembuka, ayat/doa/kutipan beserta sumbernya |
| Mempelai | Per mempelai: nama lengkap, foto, nama orang tua, urutan anak, akun Instagram |
| Acara | Daftar acara: nama acara, tanggal, jam mulai–selesai, nama tempat, alamat, link Google Maps |
| Countdown | Hitung mundur ke tanggal acara utama |
| Galeri | Maksimal 10 foto |
| Video | Link YouTube |
| Love Story | Daftar cerita: judul, tanggal, isi, foto (opsional) |
| RSVP | Form kehadiran tamu |
| Amplop Digital | Daftar rekening/e-wallet, gambar QRIS, alamat kirim kado (opsional) |
| Live Streaming | Link streaming (YouTube/Instagram/Zoom) dan jadwalnya |
| Penutup | Teks penutup, salam, nama keluarga yang mengundang |

> Catatan: "Maps" saya gabungkan ke section Acara. "Ucapan/Buku tamu" dan "Protokol kesehatan" saya keluarkan karena Anda hanya meminta RSVP dan Amplop Digital.

**Jawaban:** ya, saya setuju


---

## C. Pembayaran & Masa Aktif

### C1. Bagaimana penentuan harga?
Satu harga untuk semua undangan, harga per kategori, atau harga per template? Siapa yang mengatur harga?

**Rekomendasi:** harga per template, diatur admin di dashboard.

**Jawaban:** harga per template, jadi dalam satu kategori ada beberapa harga per template


### C2. Midtrans dipakai sekarang atau nanti?
Di jawaban sebelumnya ada Midtrans dan transfer manual. Midtrans membutuhkan akun merchant yang diverifikasi terlebih dahulu.

**Rekomendasi:**
- **Tahap 1:** transfer manual. Customer upload bukti transfer di halaman kelola, lalu admin memvalidasi.
- **Tahap 2:** Midtrans. Pembayaran yang sukses lewat Midtrans langsung mengaktifkan undangan tanpa validasi manual, karena status pembayarannya sudah dikonfirmasi otomatis oleh Midtrans.

**Jawaban:** untuk sekarang cukup setrakan harga templatenya saja di admin dashboard, untuk midtrans nanti dulu saja. jadienable dan disable benar-benar diatur oleh admin.


### C3. Apa yang terjadi setelah undangan kedaluwarsa?

**Rekomendasi:**
- Halaman undangan menampilkan "Undangan ini sudah berakhir".
- Halaman kelola customer ikut nonaktif.
- Data tetap tersimpan, dan admin bisa memperpanjang tanggal kedaluwarsa atau menghapus undangan secara manual.

**Jawaban:** link menampikan halaman yang memberi tahu bahwa sudah expired, tapi admin masih bisa mengubah end date nantinya.


---

## D. Tamu, RSVP & Amplop

### D1. ★ Bentuk link personal tamu
- **(a)** Nama di URL: `domain.com/budi-ani?to=Bapak+Ahmad`
  Sederhana, tetapi siapa pun bisa mengganti nama di URL. RSVP tidak terhubung ke data tamu, sehingga customer tidak tahu tamu mana yang sudah/belum konfirmasi.
- **(b)** Kode unik per tamu: `domain.com/budi-ani?to=k7x2p`
  Nama diambil dari database. RSVP tercatat otomatis per tamu, sehingga customer bisa melihat siapa yang sudah konfirmasi.

**Rekomendasi:** (b) untuk tamu dari daftar tamu, dengan (a) tetap didukung untuk link yang dibagikan bebas (misalnya ke grup WA).

**Jawaban:**ya, saya setuju


### D2. Isi form RSVP

**Rekomendasi:**
- Nama (otomatis terisi jika lewat link personal)
- Kehadiran: Hadir / Tidak Hadir / Masih Ragu
- Jumlah orang yang hadir (batas maksimal diatur admin per undangan)
- Hasil RSVP terlihat di halaman kelola customer dan dashboard admin, dan bisa diunduh sebagai CSV.

**Jawaban:** ya, saya setuju


### D3. Amplop digital

**Rekomendasi:** hanya menampilkan informasi: nama bank/e-wallet, nomor rekening dengan tombol salin, nama pemilik, gambar QRIS, dan alamat kirim kado (opsional). Tidak ada pencatatan transaksi di sistem.

**Jawaban:** ya, saya setuju


### D4. Aturan import CSV

**Rekomendasi:**
- Kolom: `nama,nomor_hp`
- Nomor dinormalisasi otomatis (`08xx`, `+628xx`, `628xx` → `628xx`).
- Nomor yang sama dalam satu undangan dianggap duplikat dan dilewati.
- Setelah import, sistem menampilkan laporan: berapa baris berhasil dan baris mana yang gagal beserta alasannya.
- Disediakan file contoh CSV untuk diunduh.

**Jawaban:** ya, saya setuju


---

## E. WhatsApp

### E1. ★ Apakah pengiriman lewat link WhatsApp bisa?
**Bisa**, dengan link `https://wa.me/628xxxx?text=<pesan>`. Saat customer mengklik nama tamu, aplikasi WhatsApp (atau WhatsApp Web di laptop) terbuka ke chat tamu tersebut dengan pesan berisi link undangan yang **sudah terisi**.

**Batasannya:** customer tetap harus menekan tombol **Kirim** di WhatsApp. Pesan tidak bisa terkirim otomatis tanpa API WhatsApp. Untuk 300 tamu, berarti 300 kali klik nama lalu klik kirim.

Apakah batasan ini bisa diterima?

**Jawaban:** ya, tidak masalah


### E2. Penanda status pengiriman
Sistem tidak bisa tahu apakah pesan benar-benar terkirim. Yang bisa dicatat hanyalah bahwa customer sudah **mengklik** tombol kirim untuk tamu tersebut.

**Rekomendasi:** daftar tamu menampilkan status "Belum dikirim / Sudah dikirim" berdasarkan klik, dengan filter, dan customer bisa mengubah status secara manual.

**Jawaban:** ya tidak masalah, karena sudah diluat sistem


### E3. Variabel pesan WA

**Rekomendasi:**
- Variabel: `{nama_tamu}`, `{link_undangan}`, `{judul_acara}` (misalnya "Budi & Ani"), `{tanggal_acara}`
- Pesan default disiapkan admin **per kategori**.
- Customer bisa mengubah pesan untuk undangannya sendiri, dan bisa mengembalikannya ke default.

**Jawaban:** ya


---

## F. Teknis & Hosting

### F1. ★ Next.js + Laravel + SQLite di hosting Anda
Kombinasinya **bisa**, dan SQLite cukup untuk skala 5–10 undangan aktif per bulan. Masalahnya ada di **hosting**:

1. **Next.js butuh Node.js yang terus berjalan** (untuk server-side rendering). Shared hosting umumnya hanya mendukung PHP, sehingga Laravel bisa jalan tetapi Next.js belum tentu.
2. **Preview link di WhatsApp:** saat link undangan dikirim di WA, muncul judul, deskripsi, dan gambar (misalnya foto mempelai). Itu berasal dari meta tag yang harus dibuat di server per undangan. Jika Next.js hanya diekspor sebagai file statis (agar bisa diunggah ke shared hosting), preview link setiap undangan akan sama atau kosong.

Pilihan:
- **(a)** Next.js + Laravel API di **VPS** (sekitar Rp50–100 ribu/bulan). Paling sesuai dengan stack pilihan Anda.
- **(b)** Tetap di shared hosting, **jika** hosting Anda mendukung aplikasi Node.js (di cPanel biasanya ada menu "Setup Node.js App"). Mohon dicek.
- **(c)** **Laravel + Inertia.js + React** dalam satu aplikasi. Bisa jalan di shared hosting biasa, tetap memakai React, dan struktur per fitur tetap bisa diterapkan. Kekurangannya: bukan Next.js, sehingga tidak bisa memakai fitur khusus Next.js.

Mohon sebutkan juga: nama provider hosting Anda, apakah ada akses SSH, dan apakah ada menu Node.js.

**Rekomendasi:** (a) jika VPS memungkinkan dalam waktu dekat. Jika harus di shared hosting tanpa Node.js, pilih (c).

**Jawaban:** sepertinya saya akan memilih FE NextJS kemudian BE ExpressJS dan databse menggunakan Postgre, tidak masalah nantinya akan menggunakan VPS


### F2. Penyimpanan dan kompresi gambar

**Rekomendasi:** gambar disimpan di server sendiri, upload maksimal 5 MB per file, lalu dikompres otomatis ke format WebP dan diperkecil (misalnya lebar maksimal 1600 px) agar undangan cepat dibuka.

**Jawaban:** ya, saya setuju


### F3. Struktur per fitur juga di backend?
Lihat draf struktur di bagian berikutnya. Apakah Laravel juga memakai struktur per fitur (modul), atau struktur standar Laravel?

**Rekomendasi:** per fitur juga, supaya pola pikirnya sama antara frontend dan backend.

**Jawaban:** menggunakan expressjs, jadi strukturnya bisa dicustomisasi


---

## Draf Struktur Proyek (Per Fitur)

Draf ini mengasumsikan pilihan F1 (a): Next.js dan Laravel terpisah. Jika memilih (c), strukturnya disesuaikan tetapi tetap per fitur.

### Frontend (Next.js)

```
frontend/src/
├── app/                          # HANYA routing; halaman tipis yang memanggil fitur
│   ├── [slug]/page.tsx           # halaman publik undangan
│   ├── demo/[template]/page.tsx  # halaman demo template
│   ├── kelola/[token]/...        # halaman kelola customer
│   └── admin/...                 # dashboard admin
│
├── features/                     # satu folder per fitur, isi polanya sama
│   ├── auth/
│   │   ├── api/                  # fungsi pemanggil API Laravel
│   │   ├── queries/              # hook data (mis. TanStack Query): useLogin, useMe
│   │   ├── hooks/                # hook logika UI
│   │   ├── components/           # komponen khusus fitur ini
│   │   ├── schemas/              # validasi form (mis. Zod)
│   │   ├── types.ts
│   │   └── index.ts              # satu-satunya pintu keluar fitur
│   ├── category/                 # kategori + definisi form per kategori
│   ├── invitation/               # CRUD undangan oleh admin (form, toggle section)
│   ├── preview/                  # render undangan publik, demo, & preview
│   ├── guest/                    # daftar tamu, import CSV
│   ├── rsvp/
│   ├── whatsapp/                 # pesan WA & tombol kirim
│   ├── payment/                  # bukti bayar & validasi
│   └── customer-portal/          # halaman kelola customer
│
├── templates/                    # template undangan, struktur baku
│   ├── _core/                    # kontrak bersama: tipe props section, registry, renderer
│   └── pernikahan/
│       └── elegan-01/
│           ├── manifest.ts       # nama, kategori, daftar & urutan section
│           ├── theme.css         # warna, font, ornamen
│           ├── sections/         # Cover.tsx, Mempelai.tsx, Acara.tsx, ...
│           └── assets/
│
└── shared/                       # komponen UI umum, util, konfigurasi
```

**Struktur baku template:** setiap template wajib punya `manifest.ts` dan satu komponen per section yang menerima props dengan tipe yang sama (didefinisikan di `_core`). Membuat template baru cukup dengan menyalin folder template yang sudah ada, lalu mengubah tampilan dan gaya per section. Data dan logika (toggle section, nama tamu, RSVP) sudah ditangani oleh `_core`.

### Backend (Laravel)

```
backend/app/Modules/
├── Auth/
│   ├── Controllers/
│   ├── Requests/          # validasi input
│   ├── Models/
│   ├── Services/          # logika bisnis
│   ├── Resources/         # format respons JSON
│   └── routes.php
├── Category/
├── Invitation/
├── Guest/
├── Rsvp/
├── Payment/
└── CustomerPortal/
```

### F4. Apakah draf struktur ini sesuai dengan "struktur fokus per service" yang Anda maksud?
Koreksi atau tambahkan folder yang Anda inginkan di dalam setiap fitur.

**Jawaban:** ya, untuk be saya juga ingin hal yang sama seperti fe karena sekarang saya memilig menggunaakn expressjs.


---

## Catatan Tambahan

**Catatan:**

