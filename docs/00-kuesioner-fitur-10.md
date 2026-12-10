# Kuesioner Fitur 10 — Pengiriman WhatsApp

> Spesifikasi [features/10-whatsapp.md](features/10-whatsapp.md) sudah menjelaskan variabel pesan, link `wa.me`,
> status kirim, dan link umum. Saat dicocokkan dengan kode fitur 01–09, ada beberapa hal yang bergantung pada
> fitur yang belum dibangun (portal), belum diputuskan (siapa boleh menekan Kirim, letak editor di admin), atau
> berisiko di perangkat sungguhan (pemblokir pop-up, panjang link, daftar yang bergeser setelah Kirim). Setiap
> pertanyaan disertai **rekomendasi**; cukup tulis *"setuju"* jika sependapat. Setelah kuesioner ini dijawab,
> spesifikasi 10 diperbarui lalu pembangunan dimulai.

---

## Kondisi Sekarang

| Bagian | Rencana di dokumen | Kondisi di kode |
|---|---|---|
| Kolom `invitations.wa_message`, `guests.sent_at`, `category_settings.default_wa_message` | §6 | **Sudah ada** di `schema.prisma` (fitur 02, 04, 08). Tidak perlu migrasi |
| Daftar variabel & aturan pesan | Aturan 1–2 | **Sudah ada**: `WA_MESSAGE_VARIABLES`, `waMessageField` (wajib `{link_undangan}`, maks. 1.000, dengan test) di `packages/shared/src/whatsapp/variables.ts` sejak fitur 02. Nama di spesifikasi `WA_VARIABLES` (lihat A3) |
| Pesan default Pernikahan & editor admin per kategori | Fitur 02 | **Sudah ada**: `WaMessageForm` di `/admin/kategori/[code]` (chip variabel, penghitung karakter). Bisa dijadikan dasar `WaMessageEditor` |
| `getTitle()`, `getEventDate()`, `formatLongDate()` | Variabel `{judul_acara}`, `{tanggal_acara}` | **Sudah ada** di `packages/shared` (format "Sabtu, 12 Desember 2026") |
| Link personal per tamu | `{link_undangan}` | **Sudah ada**: field `link` di setiap item `GET …/guests` |
| `?to=<nama>` di halaman publik | Aturan 13 | **Sudah ada** sejak fitur 07 (maks. 100 karakter) |
| Filter `sent`, penghitung "sudah dikirim", badge `SentStatus`, reset `sent_at` saat nomor berubah | Fitur 08 | **Sudah ada** |
| `renderMessage()`, `buildWaLink()` | `packages/shared/src/whatsapp/message.ts` | Belum ada |
| API `…/wa-message` dan `…/guests/:guestId/sent` | §7 | Belum ada (admin maupun portal). **`requirePortal` baru dibuat di fitur 11** |
| Tombol Kirim, tandai belum/sudah dikirim | `GuestManager` | Belum ada. Kolom Aksi sekarang: Salin Link, Ubah, Hapus |
| "Pesan WA" di admin | Tab Tamu → "Pesan WA" (aturan 5) | Belum ada. Tab sekarang: Konten · Pengaturan · Tamu · RSVP · Akses Customer |
| Salin link umum (admin) | Aturan 13 | Header detail undangan **sudah** punya "Salin Link Undangan". "Buat link dengan nama" belum ada |
| Komponen menu titik tiga, toast | UI | **Belum ada** di `shared/ui` (hanya alert, badge, button, dialog, dll.) |

---

## A. Ketergantungan & Lingkup

### A1. API portal sebelum fitur 11
Endpoint `/api/portal/:token/wa-message` dan `…/guests/:guestId/sent` butuh `requirePortal`, yang baru dibuat di
fitur 11.

**Rekomendasi:** sama seperti fitur 08 dan 09:
- Fitur 10 hanya membuat **API admin** dan UI di dashboard admin.
- `whatsapp.service.ts` menerima aktor (`admin`/`customer`). Aturan aktor customer (C3, B6) diuji di service.
- Komponen web (`WaMessageEditor`, `SendButton`, `PublicLinkTools`) menerima `scope` (`admin`/`portal`) dan
  `readOnly`, sehingga fitur 11 cukup menambah `whatsapp.portal.routes.ts` dan memasang komponennya.

**Jawaban:** saya setuju


### A2. Undangan demo
Undangan demo tidak punya slug dan tidak punya tamu.

**Rekomendasi:** semua endpoint WhatsApp admin untuk undangan demo mengembalikan **404** (seperti aturan 23 fitur
08), dan editor demo tidak punya bagian Pesan WA.

**Jawaban:** saya setuju


### A3. Pembagian tahap & nama
**Rekomendasi:** dua commit, seperti fitur 08 dan 09:
- **10a — shared & API:** `renderMessage()` dan `buildWaLink()` + test, endpoint admin `wa-message`
  (GET/PUT/DELETE) dan `guests/:guestId/sent` (POST/DELETE), test integrasi, pembaruan dokumen.
- **10b — web:** editor Pesan WA, tombol Kirim & penanda kirim di `GuestManager` (tabel dan kartu ponsel), sorotan
  tamu berikutnya, "Buat link dengan nama".

Nama `WA_MESSAGE_VARIABLES` yang sudah ada **dipertahankan** (sudah dipakai fitur 02); spesifikasi yang menyebut
`WA_VARIABLES` disesuaikan. `renderMessage()` dan `buildWaLink()` ditaruh di file baru `whatsapp/message.ts`.

**Jawaban:** saya setuju


---

## B. Pesan & Variabel

### B1. Letak editor Pesan WA di admin
Aturan 5 menyebut "tab Tamu → Pesan WA", sedangkan portal punya tab **Pesan WA** sendiri (fitur 11 §8). Editor
berisi textarea panjang dan pratinjau, sehingga sulit dimasukkan ke dalam tab Tamu yang sudah berisi tabel.

**Rekomendasi:** tab sendiri **"Pesan WA"** di antara Tamu dan RSVP, sama dengan portal:
**Konten · Pengaturan · Tamu · Pesan WA · RSVP · Akses Customer**.
- Tab ini ikut tanda ● "perubahan belum disimpan" seperti Konten dan Pengaturan, karena isinya baru tersimpan saat
  menekan Simpan.
- Di tab Tamu ada tautan kecil *"Ubah pesan WA"* yang membuka tab Pesan WA.

Alternatif: tombol "Pesan WA" di toolbar tab Tamu yang membuka dialog lebar.

**Jawaban:** saya setuju


### B2. Data untuk merender pesan di browser
Aturan 7 meminta pesan dirender di browser. Untuk itu browser butuh judul dan tanggal acara selain pesan dan
link tamu.

**Rekomendasi:**
- `GET …/wa-message` → `{ message, isDefault, defaultMessage, context: { title, eventDate } }`. `eventDate` dikirim
  mentah (`YYYY-MM-DD`) dan diformat oleh `renderMessage()` dengan `formatLongDate()`.
- `variables` **tidak** dikirim di respons: daftarnya konstanta di `packages/shared`, cukup satu sumber.
- `{link_undangan}` diambil dari field `link` tamu yang sudah ada di daftar tamu.
- Signature: `renderMessage(template, { guestName, link, title, eventDate })` dan
  `buildWaLink(phone, text) → https://wa.me/<phone>?text=<encodeURIComponent(text)>`.

**Jawaban:** saya setuju


### B3. Cara mengganti variabel
Penggantian yang naif (`replaceAll` berurutan atau regex dengan `$`) bisa salah jika nama tamu berisi teks seperti
`{link_undangan}` atau `$&`.

**Rekomendasi:**
- Penggantian **satu kali jalan**: setiap `{…}` dicocokkan sekali dengan daftar variabel; hasil penggantian tidak
  diproses ulang. Fungsi pengganti (bukan string pengganti) dipakai agar `$` di nama aman.
- Variabel peka huruf besar/kecil dan harus persis (`{Nama_Tamu}` atau `{ nama_tamu }` dibiarkan apa adanya,
  sesuai aturan 1).
- Variabel yang sama boleh muncul lebih dari sekali; semuanya diganti.

**Jawaban:** saya setuju


### B4. Judul atau tanggal masih kosong
Undangan AKTIF selalu punya judul dan tanggal (dicek saat aktivasi), tetapi admin bisa membuka tab Pesan WA saat
undangan masih DRAF, sehingga pratinjau bisa tidak punya judul/tanggal.

**Rekomendasi:** jika nilai kosong, `renderMessage()` **membiarkan variabelnya apa adanya** (misalnya
`{tanggal_acara}` tetap tertulis), dan pratinjau menampilkan info *"Judul/tanggal acara belum diisi di tab
Konten."* Pengiriman sungguhan hanya terjadi saat AKTIF (C3), jadi kasus ini tidak sampai ke tamu.

**Jawaban:** saya setuju


### B5. Pratinjau saat belum ada tamu
§8 meminta pratinjau memakai tamu pertama.

**Rekomendasi:** pratinjau memakai tamu **terbaru** pertama di daftar (urutan daftar tamu, aturan 20 fitur 08). Jika
belum ada tamu, dipakai contoh *"Bapak Ahmad Fauzi"* dengan link `https://domain.com/<slug>?g=contoh`, diberi label
"Contoh". Pratinjau berupa gelembung chat ala WhatsApp dengan baris baru dipertahankan (`white-space: pre-wrap`).
Format tebal/miring WhatsApp (`*teks*`, `_teks_`) **tidak** dirender di pratinjau pada tahap 1; ditampilkan apa
adanya.

**Jawaban:** saya setuju


### B6. Simpan, kembalikan ke default, dan hak akses
**Rekomendasi:**
- `PUT` memakai `waMessageField` yang sama dengan pesan default kategori. Baris baru `\r\n` dinormalisasi menjadi
  `\n` sebelum disimpan (ditambahkan ke `waMessageField`, juga berlaku untuk pesan default).
- Jika pesan yang disimpan **sama persis** dengan default kategori saat itu, yang disimpan `null` (tetap mengikuti
  default), agar customer yang menekan Simpan tanpa mengubah apa pun tidak "membekukan" salinan default.
- `DELETE` (Kembalikan ke Default) meminta konfirmasi di UI jika pesan sekarang berbeda dari default.
- **Admin** bisa mengubah pesan di undangan berstatus apa pun (kecuali demo). **Customer** hanya saat AKTIF; saat
  BERAKHIR editor hanya bisa dilihat (sama dengan aturan 24 fitur 08). Aturan aktor ini diuji di service.

**Jawaban:** saya setuju


---

## C. Kirim & Status

### C1. Siapa yang menekan Kirim di admin
Tujuan fitur ini: pesan terkirim **dari nomor customer**. Jika admin menekan Kirim di dashboard, WhatsApp terbuka
di perangkat admin dan pesan terkirim dari nomor admin.

**Rekomendasi:** tombol Kirim **tetap ada** di tab Tamu admin (berguna untuk membantu customer atau jasa sebar
undangan, dan untuk mengetes), dengan info satu baris di atas daftar: *"Kirim membuka WhatsApp di perangkat ini.
Pesan terkirim dari nomor WhatsApp yang sedang login di perangkat ini."* Status `sent_at` sama untuk admin dan
customer (tidak dicatat siapa yang mengirim).

**Jawaban:** saya setuju


### C2. Membuka WhatsApp tanpa diblokir pop-up
`window.open()` yang dipanggil setelah menunggu request (misalnya setelah POST `…/sent` selesai) diblokir pemblokir
pop-up, terutama di Safari iOS.

**Rekomendasi:**
- Tombol Kirim berupa **tautan** `<a href="https://wa.me/…" target="_blank" rel="noopener noreferrer">` yang
  dibangun lebih dulu dari pesan dan data tamu. Klik dibiarkan membuka link (tidak ditahan), dan bersamaan memanggil
  `POST …/sent` di latar belakang.
- Jika POST gagal, WhatsApp tetap terbuka; baris menampilkan pesan *"Status kirim gagal disimpan. Tandai manual."*
- Tombol Kirim nonaktif selama pesan WA belum termuat.

**Jawaban:** saya setuju


### C3. Status undangan & penanda manual
Aturan 12: Kirim hanya saat AKTIF. Spesifikasi belum mengatur penanda manual di status lain.

**Rekomendasi:**
- **Tombol Kirim** (admin dan customer) hanya aktif saat **AKTIF**; di status lain dinonaktifkan dengan keterangan
  (link personal belum/tidak bisa dibuka tamu, aturan 25 fitur 08).
- **Tandai sudah/belum dikirim** manual: admin di semua status; customer hanya saat AKTIF (BERAKHIR hanya lihat).
- `POST …/sent` tidak dikunci status untuk aktor admin, karena dipakai juga oleh penanda manual. Untuk aktor
  customer, status selain AKTIF → **403**.
- `POST` selalu mengisi `sent_at = now()` (kirim ulang memperbarui waktu, aturan 11); `DELETE` mengosongkan.
  Keduanya mengembalikan item tamu yang sudah diperbarui. Tamu milik undangan lain → 404.

**Jawaban:** saya setuju


### C4. Daftar yang bergeser setelah Kirim
§8 menyarankan filter "Belum dikirim" sebagai antrean kerja. Jika daftar langsung dimuat ulang setelah Kirim, baris
yang baru dikirim hilang dari daftar dan semua baris bergeser saat customer kembali dari WhatsApp, sehingga mudah
salah klik.

**Rekomendasi:**
- Setelah Kirim/tandai, baris diperbarui **di tempat** (cache diubah langsung) dan penghitung "sudah dikirim" ikut
  diperbarui, tetapi daftar **tidak** dimuat ulang. Baris yang sudah tidak cocok dengan filter baru hilang saat
  filter, pencarian, atau halaman diganti.
- Tamu **berikutnya** yang belum dikirim di daftar yang tampil (ke bawah dari baris yang diklik) disorot dan tombol
  Kirim-nya mendapat fokus, sehingga customer cukup menekan Enter untuk tamu berikutnya. Jika tidak ada lagi di
  halaman itu, tidak ada sorotan.

**Jawaban:** saya setuju


### C5. Kolom Aksi yang makin penuh
Kolom Aksi sekarang berisi Salin Link, Ubah, Hapus. Menambah Kirim dan Tandai membuat tabel tidak muat di 1024 px
(sidebar admin ~230 px).

**Rekomendasi:**
- Terlihat langsung: tombol hijau **Kirim** dan **Salin Link**.
- Menu titik tiga (⋯) berisi: Ubah, Tandai sudah dikirim / Tandai belum dikirim, Hapus. Komponen menu sederhana
  ditambahkan ke `shared/ui` (belum ada), dengan dukungan keyboard.
- Kartu ponsel memakai susunan yang sama.
- Tidak ada "tandai massal" di tahap 1.

**Jawaban:** saya setuju


---

## D. Link Umum

### D1. Letak & isi alat link umum
Header detail undangan admin sudah punya "Salin Link Undangan" (link umum).

**Rekomendasi:** komponen `PublicLinkTools` ditaruh di tab **Pesan WA** (admin dan portal), berisi:
- "Salin Link Umum" (`https://domain.com/<slug>`).
- Kolom "Buat link dengan nama" → `…/<slug>?to=<nama>`, nama dirapikan dan dibatasi 100 karakter (sama dengan
  fitur 07), di-encode dengan `encodeURIComponent`, lalu tombol Salin. Link ini dibuat di browser, tanpa endpoint.
- Jika undangan belum AKTIF, ditampilkan info yang sama dengan aturan 25 fitur 08.

**Jawaban:** saya setuju


---

## E. Pengujian

### E1. Cakupan test
**Rekomendasi:**
- **Unit test shared:** `renderMessage()` (semua variabel, variabel berulang, variabel tidak dikenal, nama berisi
  `{link_undangan}` dan `$&`, judul/tanggal kosong, baris baru & emoji tetap); `buildWaLink()` (encode baris baru,
  emoji, `&`, `#`, `+`); normalisasi `\r\n`.
- **Test integrasi API:**
  - `GET wa-message`: pesan versi undangan vs default kategori, `isDefault`, `context`;
  - `PUT` valid, tanpa `{link_undangan}` (422), > 1.000 karakter (422), sama dengan default → `null`;
  - `DELETE` → kembali mengikuti default, termasuk setelah default kategori diubah (aturan 4);
  - `POST/DELETE …/sent` mengisi/mengosongkan `sent_at`, kirim ulang memperbarui waktu, tamu undangan lain 404;
  - aktor customer: tidak bisa mengubah pesan/menandai saat BERAKHIR (di service);
  - semua endpoint undangan demo 404.
- **Cek manual oleh saya** (server dev, browser): editor & pratinjau, chip variabel, Kembalikan ke Default, link
  `wa.me` yang dihasilkan (didekode dan dibandingkan dengan pratinjau), sorotan tamu berikutnya, menu ⋯, tabel
  1024 px dan kartu 375 px.
- **Cek manual oleh Anda:** membuka link Kirim sungguhan di **ponsel Android, iPhone, dan WhatsApp Desktop/Web**
  dengan pesan terpanjang (1.000 karakter, emoji, banyak baris baru), karena saya tidak bisa membuka aplikasi
  WhatsApp. Jika ada perangkat yang memotong pesan, batas panjang dibahas ulang.
- Dokumen yang diperbarui: spesifikasi 10 v2, catatan tab di 04 & 08, route portal WhatsApp di fitur 11, dan
  `riwayat-commit.md`.

**Jawaban:** saya setuju
