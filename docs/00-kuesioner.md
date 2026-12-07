# Kuesioner Kebutuhan — Aplikasi Manajemen Undangan Digital

> **Cara mengisi:** tulis jawaban di bawah setiap pertanyaan, pada baris `**Jawaban:**`.
> Pertanyaan bertanda ★ paling penting untuk dijawab dulu. Untuk pertanyaan yang belum
> Anda putuskan, boleh tulis *"terserah rekomendasi"*.
> Setelah kuesioner ini terisi, jawabannya menjadi dasar `00-overview.md` dan dokumentasi per fitur di `docs/features/`.

---

## Ringkasan Analisis Awal

### 1. Konten berbeda per customer → pakai sistem section berbasis blok

Saran saya, template tidak dibuat sebagai halaman HTML yang kaku, tetapi disusun dari blok:

- **Section type**: Cover, Mempelai, Acara, Galeri, Love Story, Amplop Digital, dan seterusnya. Tiap section punya skema field sendiri, misalnya Acara berisi nama acara, tanggal, jam, alamat, dan link maps.
- **Template**: tampilan (warna, font, ornamen) ditambah daftar section default dan urutannya.
- **Undangan milik customer**: salinan daftar section yang bisa diaktifkan atau dimatikan, diurutkan, digandakan (misalnya acara 2x untuk akad dan resepsi), lalu diisi datanya.
- **Section custom**: berisi teks bebas dan gambar, untuk kebutuhan unik yang tidak tertampung section lain.

Dengan pendekatan ini, "template mirip tapi section beda" dan "customer dengan konten berbeda" ditangani oleh satu sistem yang sama.

### 2. Opsi integrasi WhatsApp

| Opsi | Kelebihan | Kekurangan |
|---|---|---|
| **A. WhatsApp Business Platform resmi (Cloud API)** | Aman, nomor tidak diblokir, ada status terkirim/dibaca | Perlu verifikasi bisnis Meta, teks pesan harus memakai template yang disetujui Meta, berbayar per pesan |
| **B. Gateway tidak resmi** (Fonnte, Wablas, atau Baileys/whatsapp-web.js) | Murah, cukup scan QR, bisa dari nomor customer sendiri | Melanggar ketentuan WhatsApp. Kalau mengirim massal ratusan pesan, risiko nomor diblokir tinggi |
| **C. Semi-otomatis** (tombol "Kirim" membuka `wa.me` dengan pesan yang sudah terisi) | Gratis, tanpa risiko blokir | Tetap harus klik satu per satu per tamu |

### 3. Draf modul

1. Auth & manajemen pengguna
2. Manajemen template & section
3. Editor undangan (form, upload gambar, preview)
4. Halaman publik undangan
5. Manajemen tamu (input manual, import, link personal)
6. RSVP & ucapan
7. Pengiriman WhatsApp
8. Paket & pembayaran (jika ada)
9. Dashboard admin

---

## A. Bisnis & Pengguna

### A1. ★ Siapa yang mengoperasikan aplikasi?
- Anda/tim admin yang mengerjakan undangan untuk customer
- Customer login sendiri (self-service)
- Keduanya (misalnya customer mengisi, admin memeriksa atau membantu)

**Jawaban:** yang mengoprasikannya adalah admin. custommer hanya meihat demonya nanti dengan konten yang sama tapi dengan style atau gaya yang berbeda. jadi custommer akan diberikan beberapa link untuk melihat preview setiap templatenya.


### A2. ★ Jenis acara apa saja yang didukung?
Hanya pernikahan, atau juga khitanan, aqiqah, ulang tahun, acara kantor, dan lainnya?

**Jawaban:** saya ingin semuanya ada, jadi tiap undangan ada kategori dan setiap kategori ada formnya masing-masing.


### A3. Bagaimana model bisnisnya?
Bayar per undangan, paket (Basic/Premium), atau langganan? Apakah perlu pembayaran online (misalnya Midtrans/Xendit), atau pembayaran dicatat manual oleh admin?

**Jawaban:** pembayaran hanya dilakukan sekali, kemudian ada masa berlaku dari undangannya, pembayarannya sekarang mungkin hanya pakai midtrans saja. tapi undangan akan aktif sesaat setelah pembarayan masuk dan ini akan divalidasi manual oleh admin, jadi user hanya perlu mengirimkan bukti transaksinya. jadi transfer manual juga boleh.


### A4. Berapa perkiraan skalanya?
Kira-kira berapa undangan per bulan dan berapa tamu per undangan?

**Jawaban:** sebulan bisa sampai 10 undangan aktif dan perlu dikirim ke 300 orang perundangan, tapi ini kalau ramai, biasanya hanya sampai 5 udangan.


---

## B. Template & Section

### B1. ★ Section apa saja yang dibutuhkan?
Coret yang tidak perlu, tambahkan yang belum ada:
Cover, Pembuka/Ayat/Kutipan, Mempelai, Orang tua/Keluarga, Acara, Countdown, Maps, Galeri foto, Video, Love Story, RSVP, Ucapan/Buku tamu, Amplop Digital, Live Streaming, Protokol kesehatan, Penutup.

**Jawaban:** saya ingin menyediakan semacam toggle active dan inactive pada formnya yang bisa hide atau show kontennya, jadi buat lengkap saja.


### B2. ★ Apakah customer boleh menambah, menghapus, dan mengurutkan section sendiri?
Atau section sudah tetap per template?

**Jawaban:** tidak boleh, semuanya hanya dialakukan oleh dashboard admin, user hanya boleh preview saja.


### B3. Siapa yang membuat template baru?
Developer (lewat coding), atau Anda ingin bisa membuat/mengatur template lewat panel admin?

**Jawaban:** developer yang membuatnya (saya juga developer) tapi agar pembuataan template cepat perlu ada struktur baku untuk kodenya.


### B4. Apa saja yang boleh diubah customer dari sisi tampilan?
Warna, font, musik latar, animasi, ornamen?

**Jawaban:** tidak ada yang bisa diubah oleh custommer. custommer hanya menerimah undangan yang sudah jadi.


---

## C. Konten Berbeda per Customer

### C1. ★ Berikan 2–3 contoh nyata customer dengan konten berbeda
Misalnya: dua kali resepsi di kota berbeda, tidak mau menampilkan foto mempelai, memakai bahasa Jawa atau Inggris, susunan keluarga yang panjang, adat tertentu.
Jawaban ini menentukan apakah cukup section opsional atau perlu section custom bebas.

**Jawaban:** misalkan namanya itu berbeda, tanggal pernikahan berbeba, do'a pada tuhan yang berbeda. jadi setiap custommer punya isi kontennya sendiri tapi tetap mengikuti aturan baku persectionnya.


### C2. Apakah undangan perlu multi-bahasa?
Misalnya tamu bisa memilih bahasa Indonesia/Inggris.

**Jawaban:** isi dari undangan diisi oleh admin, jadi web hanya perlu menampilkannya saja.


---

## D. Form & Upload

### D1. Berapa batas foto dan media?
Batas jumlah dan ukuran foto? Perlu fitur crop dan kompres otomatis? Apakah video juga bisa diunggah, atau cukup link YouTube?

**Jawaban:** foto hanya 10 saja untuk gallery kemudian video cukup linknya saja.


### D2. Apakah perlu preview langsung (live) saat mengedit?

**Jawaban:** tidak, admin melakukan save, kemudian user melakukan refresh saja.


---

## E. Tamu & RSVP

### E1. ★ Apakah setiap tamu mendapat link personal?
Contoh: muncul tulisan "Kepada Yth. Bapak Ahmad" di halaman undangan.

**Jawaban:** ya, rencanya cukup sertakan url sebangai parameter dan anntinya ditampilkan dikonten menjadi "Untuk [url param : name]"


### E2. Bagaimana cara memasukkan daftar tamu?
Input manual, import dari Excel/CSV, atau keduanya?

**Jawaban:** saya ingin bisa upload menggunakan csv untuk mempercepat, tapi juga bisa menambahkan manual, cukup ada nama dan nomor hp


### E3. Fitur interaksi tamu mana yang dibutuhkan?
- RSVP (hadir/tidak + jumlah orang)
- Buku ucapan
- Amplop digital (rekening/QRIS)
- QR code untuk check-in di lokasi
- Lainnya: ...

**Jawaban:** sekarang cukup RSVP dan Amplop digital  saja.


### E4. Apakah ada tamu yang hanya diundang ke sesi tertentu?
Misalnya akad saja atau resepsi saja, atau resepsi dengan jam berbeda.

**Jawaban:** tidak perlu dipikirkan, undangan hanya untuk mengundang terlepas dari acaranya isinya apa.


---

## F. WhatsApp

### F1. ★ Pesan dikirim dari nomor siapa?
Nomor customer sendiri, atau nomor bisnis Anda?

**Jawaban:** saya ingin dari nomor custommer sendiri, jadi nanti custommer diberi halaman yang akan redirect ke wa tamu dengan sudah mengirimkan pesan default berupa link (apakah bisa) ?


### F2. ★ Opsi integrasi mana yang dipilih?
Lihat tabel opsi A, B, dan C di bagian Ringkasan Analisis. Boleh kombinasi (misalnya C gratis, A/B untuk paket premium). Berapa kira-kira anggaran per pesan?

**Jawaban:** tidak ada seperti ini, semuanya harus bayar untuk aktifkan, tidak ada fitur premium dan gratis.


### F3. Fitur pengiriman tambahan apa yang dibutuhkan?
Penjadwalan kirim, pengingat H-1, status terkirim/dibaca, kirim ulang?

**Jawaban:** pengiriman dilakukan oleh custommer karena akan memakai nomor mereka. jadi mereka cukup klik sebuah list orang dan nanti redirect ke wa mereka dengan pesan yang auto tertulis


### F4. Apakah teks pesan WA bisa diedit customer?
Dengan variabel seperti `{nama_tamu}`, `{link}`, `{tanggal_acara}`.

**Jawaban:** ya, pesan dapat diubah, hanya kita yang siapkan nilai defaultnya


---

## G. Teknis

### G1. ★ Stack teknologi apa yang Anda kuasai atau inginkan?
Contoh: Laravel, Next.js, Nuxt, Go, dan lainnya. Database apa (MySQL, PostgreSQL, dan lainnya)?

**Jawaban:** saya perlu dihosting, dan sepertinya saya akan pilih NextJs + Laravel + SQLite, apakah bisa ?


### G2. Bagaimana format URL undangan?
`domain.com/nama-undangan` atau `nama.domain.com`? Perlu custom domain per customer?

**Jawaban:** domain.com/nama-undangan


### G3. Rencana hosting dan penyimpanan file?
Hosting di VPS, shared hosting, atau cloud? Gambar disimpan di server sendiri atau di layanan seperti S3/Cloudinary?

**Jawaban:** saya sekarang hanya punya hosting, tapi kedepannya mungkin akan pakai vps


### G4. Berapa lama masa aktif undangan setelah acara selesai?

**Jawaban:** undangan aktif bisa diinput oleh admin kapan kadaluarsanya, jadi expirednya tidak tentu


---

## H. Dokumentasi

### H1. Apakah struktur dan isi dokumentasi berikut sudah sesuai?

```
docs/
├── 00-kuesioner.md         # file ini
├── 00-overview.md          # visi, peran pengguna, daftar modul, glosarium
├── 01-arsitektur.md        # stack, struktur data, alur sistem
└── features/
    ├── 01-auth.md
    ├── 02-template-section.md
    ├── 03-editor-undangan.md
    └── ...
```

Setiap file fitur berisi: tujuan, user story, alur, aturan bisnis, struktur data, endpoint/API, kriteria penerimaan (acceptance criteria), dan pertanyaan terbuka. Dokumentasi ditulis dalam bahasa Indonesia.

**Jawaban:** yaps, ditulis dalam bahasa indonesia.


---

## Catatan Tambahan
Tulis di sini ide, referensi (link undangan yang Anda suka), atau kebutuhan lain yang belum tercakup.

**Catatan:** saya ingin anda memberikan gamaran struktuir projeknya dulu, saya ingin menggunakan stuktur fokus perservice, misalkan dalam auth ada queries, hooks, components, dll dan itu juga ada dalam preview

