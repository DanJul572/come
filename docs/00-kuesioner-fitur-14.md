# Kuesioner Fitur 14 — Pemesanan Mandiri (Landing Page, Midtrans, Konten oleh Customer)

> Permintaan: selain lewat admin, customer bisa **memilih template di landing page, melihat demonya, membayar
> lewat web (Midtrans)**, lalu **langsung mendapat akses portal** dan mengelola undangannya di sana, sama seperti
> undangan yang diaktifkan admin.
>
> Fitur ini mengubah dua prinsip di [00-overview.md](00-overview.md) §2: *"Admin yang mengerjakan konten"* (1) dan
> *"Pembayaran di luar aplikasi"* (4). Keduanya juga tercatat sebagai **ditunda** di §6 (*Pembayaran online
> (Midtrans)*, *Landing page katalog dan pemesanan mandiri*). Alur lewat admin **tetap ada** tanpa perubahan.
>
> Setiap pertanyaan disertai **rekomendasi**; cukup tulis *"setuju"* jika sependapat. Setelah dijawab, dibuat
> spesifikasi `features/14-…`, `15-…`, `16-…`, lalu pembangunan dimulai per tahap.

---

## Kondisi Sekarang

| Bagian | Kondisi di kode | Dampak untuk fitur ini |
|---|---|---|
| Halaman `/` | **Placeholder** (`apps/web/src/app/page.tsx`: teks "Come — undangan digital") | Landing page dibangun dari nol |
| Demo template | **Sudah ada**: `/demo/<template>` (pita DEMO, RSVP simulasi) | Cukup ditambah tombol "Pesan template ini" |
| Thumbnail template | **Sudah ada**: `public/templates/<slug>/thumbnail.jpg` (elegan-01, modern-01) | Dipakai untuk kartu katalog |
| Harga & status template | **Sudah ada**: `templates.price`, `is_active` (aktif ⇒ harga > 0) | Katalog = template aktif; harga checkout diambil dari sini |
| API template publik | **Belum ada** (hanya `/api/admin/templates`) | Perlu endpoint katalog publik |
| Konten undangan | **Hanya admin** (`ContentEditor` di fitur invitation, route `/api/admin/...`) | Customer belum bisa mengisi konten. **Ini kebutuhan terbesar**, lihat B |
| Upload gambar | **Hanya admin** (`/api/admin/media`, `uploaded_by` FK admin) | Perlu route upload untuk portal |
| Portal customer | Tab Tamu, Pesan WA, Kehadiran. DRAF & NONAKTIF → 403 `PORTAL_CLOSED` | Perlu tab Konten dan "mode persiapan" untuk undangan berbayar yang belum terbit |
| Link kelola + PIN | Dibuat saat **aktivasi pertama** oleh admin, dikirim admin ke customer | Untuk pembelian online dibuat otomatis setelah bayar |
| Catatan pembayaran | Tabel `payments`, metode `TRANSFER/TUNAI/LAINNYA`, dibuat admin (`created_by`) | Tambah metode online; pembayaran Midtrans tercatat otomatis dan ikut pendapatan dashboard |
| Slug terlarang | `RESERVED_SLUGS` di `packages/shared/src/invitation/slug.ts` | Rute baru (`pesan`, `pesanan`, `syarat-ketentuan`, …) **wajib** ditambahkan, karena `/[slug]` menangkap semua path |
| CSRF | `csrfGuard` menolak POST tanpa `Origin` yang cocok | Webhook Midtrans (server ke server) harus dikecualikan secara khusus |
| Pengiriman pesan ke customer | Tidak ada email/WA API (prinsip 5) | Link kelola + PIN harus sampai ke customer tanpa admin, lihat C3 |

---

## Gambaran Alur (rekomendasi)

```
 Customer                                   Sistem                                  Midtrans
 ────────                                   ──────                                  ────────
 Buka /  ── lihat katalog ── buka demo
 "Pesan template ini" ──▶ /pesan/<template>
 Isi nama, WA, email (opsional) ─────────▶  buat ORDER (PENDING), harga = harga template
                                            minta Snap token ─────────────────────▶
                          ◀──────────────── /pesanan/<token-order> + popup Snap
 Bayar (QRIS / VA / e-wallet) ───────────────────────────────────────────────────▶
                                            ◀──── notifikasi (webhook) ───────────  settlement
                                            verifikasi tanda tangan + cek status
                                            ORDER → PAID, dalam satu transaksi:
                                              • buat undangan DRAF (slug sementara)
                                              • catat pembayaran (metode ONLINE)
                                              • buat link kelola + PIN
 Halaman pesanan menampilkan link kelola + PIN
 Masuk portal (mode persiapan):
   isi Konten, upload foto, pilih slug & musik
   lihat preview ── "Terbitkan" ───────────▶  validasi sama dengan aktivasi admin
                                              → AKTIF, ends_at dihitung (D2)
 Portal penuh: Tamu, Pesan WA, Kehadiran, Konten
```

---

## A. Lingkup & Tahap

### A1. Pembagian fitur dan tahap
Pekerjaannya besar dan saling bergantung, jadi dipecah menjadi tiga fitur yang masing-masing bisa diuji sendiri.

**Rekomendasi:**
1. **Fitur 14 — Landing page & katalog** (tanpa pembayaran): halaman `/` (hero, cara kerja 3 langkah, katalog,
   FAQ, kontak WA admin), endpoint katalog publik, tombol "Pesan" di demo, halaman Syarat & Ketentuan, Kebijakan
   Refund, Kontak, dan tambahan `RESERVED_SLUGS`. Selama fitur 15 belum ada, tombol "Pesan" membuka WhatsApp admin
   (alur lama), sehingga landing sudah berguna lebih dulu.
2. **Fitur 15 — Konten oleh customer di portal**: tab Konten di portal (memakai ulang `ContentEditor`), upload
   gambar dari portal, pengaturan terbatas (slug saat DRAF, musik, RSVP). Bisa diuji memakai undangan buatan admin.
3. **Fitur 16 — Checkout Midtrans**: tabel `orders`, halaman `/pesan/<template>` dan `/pesanan/<token>`, Snap,
   webhook, pembuatan undangan otomatis, mode persiapan portal + tombol "Terbitkan", halaman admin Pesanan.

Setiap fitur = satu kuesioner lanjutan singkat (jika perlu) + spesifikasi + commit API & web seperti biasa.

**Jawaban:** setuju


### A2. Akun Midtrans
Pengembangan memakai **Sandbox** (gratis, kunci terpisah). Untuk **Production**, Midtrans memverifikasi merchant
dan biasanya memeriksa situs: info produk & harga, kontak, Syarat & Ketentuan, dan kebijakan refund (karena itu
halaman-halaman ini masuk fitur 14).

**Rekomendasi:** Anda membuat akun Midtrans dan menyiapkan kunci **Sandbox** (Server Key & Client Key) sebelum
fitur 16. Kunci disimpan di `.env` (`MIDTRANS_SERVER_KEY`, `MIDTRANS_CLIENT_KEY`, `MIDTRANS_IS_PRODUCTION`), tidak
pernah di-commit. Proses verifikasi Production berjalan paralel.

**Jawaban:** setuju, tetapi kunci **tidak harus disiapkan sekarang**. Kode dibangun lebih dulu:
- Pemanggilan Midtrans dibungkus satu modul gateway (`createTransaction`, `getStatus`, `verifySignature`) dengan
  dua implementasi: **`midtrans`** (Sandbox/Production) dan **`mock`** (simulasi). Dipilih lewat env
  `PAYMENT_GATEWAY=mock|midtrans`; default `mock` jika `MIDTRANS_SERVER_KEY` kosong. `mock` **ditolak saat
  `NODE_ENV=production`** agar tidak ada pembayaran palsu di server sungguhan.
- Mode `mock`: halaman pesanan menampilkan tombol **Simulasikan bayar lunas / gagal / kedaluwarsa** sebagai ganti
  popup Snap. Tombol itu memanggil jalur pemrosesan notifikasi yang **sama** dengan webhook asli (selain cek tanda
  tangan), jadi seluruh alur (undangan dibuat, pembayaran tercatat, link kelola + PIN, terbitkan) bisa diuji
  tanpa akun Midtrans.
- Test otomatis memakai notifikasi contoh berformat Midtrans (tanda tangan dihitung dengan kunci test) dan
  Status API tiruan.
- Kunci **Sandbox** baru dibutuhkan di akhir fitur 16 untuk uji ujung ke ujung dengan popup Snap sungguhan
  (QRIS/VA di simulator Sandbox). Tidak ada perubahan kode saat kunci diisi, cukup `.env`.


---

## B. Konten Undangan oleh Customer

### B1. Siapa yang mengisi konten undangan online?
Portal saat ini **tidak** bisa mengedit konten (prinsip 1). Undangan yang dibeli online tanpa admin tidak punya
nama mempelai, tanggal, foto, dll., jadi harus diisi customer sendiri.

**Rekomendasi:** customer mengisi konten sendiri lewat **tab Konten di portal**, memakai `ContentEditor` yang sama
dengan admin (accordion per section, toggle section, aturan validasi dari kategori yang sama). Disesuaikan untuk
ponsel (375 px): accordion satu kolom, tombol Simpan menempel di bawah, dialog dari bawah.

Alternatif: setelah bayar, undangan masuk antrean admin yang mengisi konten (pembayaran otomatis, konten tetap
manual). Lebih sederhana, tetapi customer tidak "langsung punya akses" seperti yang diminta.

**Jawaban:** setuju


### B2. Tab Konten juga untuk undangan buatan admin?
**Rekomendasi:** **ya**, semua undangan yang punya portal mendapat tab Konten, agar pengalaman portal sama untuk
semua customer dan admin tidak perlu lagi menerima revisi kecil (salah ketik, ganti foto). Admin tetap bisa
mengedit; bentrok simpan memakai penguncian `updated_at` yang sudah ada (409 `EDIT_CONFLICT`).

Alternatif: hanya undangan yang dibeli online.

**Jawaban:** setuju


### B3. Yang boleh diubah customer
**Rekomendasi:**

| Data | Customer | Catatan |
|---|---|---|
| Konten semua section, toggle section | Ya | Validasi sama dengan admin; undangan AKTIF tidak boleh disimpan dengan data wajib kosong (aturan 04 yang sudah ada) |
| Foto (upload) | Ya | Lihat B4 |
| Slug | Hanya saat DRAF | Aturan 04: terkunci setelah pernah aktif |
| Musik (pilih dari koleksi + on/off) | Ya | |
| RSVP (batas waktu, maks. orang) | Ya | Batas waktu tetap ≤ `ends_at` |
| Template | **Tidak** | Harga tiap template bisa berbeda; ganti template lewat admin |
| Tanggal berakhir, status aktif/nonaktif, data pemesan, pembayaran | **Tidak** | Tetap urusan admin |

Status BERAKHIR = hanya baca (sama dengan tab lain). Undangan demo tidak terpengaruh.

**Jawaban:** setuju


### B4. Upload gambar dari portal
**Rekomendasi:**
- Route baru `POST /api/portal/:token/media` dengan pemrosesan yang sama (sharp → WebP, OG untuk foto cover).
- Kolom `media.uploaded_by` tetap FK admin (null untuk customer); tambah kolom `uploaded_via` (`ADMIN`/`PORTAL`).
- Pembatas: rate limit per undangan + IP seperti upload admin, dan **kuota 100 gambar per undangan** (termasuk
  yatim yang belum dibersihkan) agar portal tidak dipakai sebagai hosting gratis.
- Pembersihan yatim harian berlaku sama.

**Jawaban:** setuju


---

## C. Checkout & Pembayaran Midtrans

### C1. Jenis integrasi dan metode bayar
**Rekomendasi:** **Midtrans Snap** dalam bentuk **popup** (`snap.js`) di halaman pesanan kita, bukan redirect,
supaya token pesanan tidak perlu dikirim sebagai URL kembali. Metode yang dibuka: **QRIS, Virtual Account (BCA,
BNI, BRI, Mandiri, Permata), GoPay, ShopeePay**. Kartu kredit **tidak** dibuka (risiko fraud/chargeback, status
`challenge` menambah kerumitan). Batas waktu bayar **24 jam**.

**Jawaban:** setuju


### C2. Data yang diminta saat checkout dan kapan undangan dibuat
Jika undangan dibuat saat checkout, undangan yang tidak dibayar menumpuk di daftar admin dan menahan slug.

**Rekomendasi:**
- Form `/pesan/<template>`: **nama pemesan**, **nomor WhatsApp** (dinormalisasi `normalizePhone`), **email
  opsional** (untuk kuitansi dari Midtrans), centang setuju Syarat & Ketentuan. Slug **tidak** ditanya di sini.
- Checkout hanya membuat baris `orders` (PENDING) dengan **harga disalin** dari template saat itu.
- **Undangan baru dibuat setelah pembayaran sukses**, berstatus DRAF dengan slug sementara acak (misalnya
  `u-7k3m9xq2`); customer memilih slug sendiri di portal sebelum terbit (ada saran dari judul, cek ketersediaan
  seperti form admin).
- Pembatas pembuatan pesanan: 10 per jam per IP.

**Jawaban:** setuju


### C3. Cara customer menerima link kelola + PIN
Tidak ada email/WA API, dan admin tidak terlibat.

**Rekomendasi:** halaman **`/pesanan/<token>`** (token acak 24 karakter, `noindex`, `no-referrer`) menjadi
"tanda terima" pesanan:
- Status **Menunggu pembayaran** (tombol "Bayar sekarang" membuka Snap lagi, hitung mundur batas waktu),
  **Lunas**, **Kedaluwarsa**, atau **Gagal**. Halaman memeriksa status berkala selama menunggu.
- Setelah lunas: link kelola, PIN, tombol **Buka Halaman Kelola**, **Salin**, dan **Kirim ke WhatsApp saya**
  (`wa.me/<nomor customer>` berisi link + PIN, customer menyimpannya di chat sendiri).
- Peringatan jelas: *"Simpan link dan PIN ini. Siapa pun yang punya keduanya bisa mengelola undangan Anda."*
- Lupa link/PIN → hubungi admin; admin melihatnya di detail undangan (tab Akses Customer, sudah ada).

Alternatif: kirim email otomatis (butuh layanan SMTP baru, di luar lingkup sekarang).

**Jawaban:** setuju


### C4. Verifikasi pembayaran (keamanan)
**Rekomendasi:**
- Webhook `POST /api/public/payments/midtrans/notification`, dikecualikan dari `csrfGuard` **hanya** untuk path ini.
- Wajib cocok `signature_key = SHA512(order_id + status_code + gross_amount + ServerKey)`, `gross_amount` sama
  dengan harga di `orders`, lalu status **dikonfirmasi ulang** ke Status API Midtrans sebelum diproses.
- Diproses dalam satu transaksi dengan kunci baris `orders`, **idempoten** (notifikasi ganda tidak membuat undangan
  kedua).
- Halaman pesanan juga memanggil pengecekan status ke Midtrans (dengan batas frekuensi) sebagai cadangan jika
  webhook terlambat. Ini juga membuat pengembangan lokal bisa berjalan tanpa tunnel publik.
- Status yang dianggap lunas: `settlement` (dan `capture` + `fraud_status=accept`, walau kartu kredit tidak dibuka).

**Jawaban:** setuju


### C5. Catatan pembayaran otomatis dan refund
**Rekomendasi:**
- Pembayaran sukses → baris `payments` baru: metode **`ONLINE`** (enum baru), `created_by = null`, catatan berisi
  kode pesanan dan jenis pembayaran (misalnya *"Midtrans · QRIS · COME-20261211-7K3M"*), `order_id` FK ke `orders`.
  Otomatis ikut **pendapatan bulan ini** di dashboard.
- Catatan pembayaran online **tidak bisa diubah/dihapus** admin (hanya dilihat).
- **Refund** dilakukan manual di dashboard Midtrans. Notifikasi `refund` hanya mengubah status pesanan menjadi
  REFUNDED dan menampilkan peringatan di detail undangan; undangan **tidak** dinonaktifkan otomatis (admin memutuskan).

**Jawaban:** setuju


### C6. Biaya transaksi Midtrans
Midtrans memotong biaya per transaksi (berbeda per metode).

**Rekomendasi:** customer membayar **tepat harga template** (biaya ditanggung Anda, sudah diperhitungkan dalam
harga). Pendapatan dashboard mencatat nominal kotor.

Alternatif: tambah biaya layanan tetap di checkout.

**Jawaban:** setuju


---

## D. Undangan Online: Status & Masa Aktif

### D1. Portal "mode persiapan" sebelum terbit
Portal sekarang tertutup untuk DRAF.

**Rekomendasi:** undangan DRAF yang **sudah punya link kelola** (artinya dibeli online) membuka portal dalam
**mode persiapan**:
- Tab: **Konten** (default), **Tamu** (boleh mulai input tamu), **Pratinjau** (link preview yang sudah ada).
- Tab Pesan WA dan tombol Kirim **belum** aktif (undangan belum bisa dibuka tamu).
- Tombol **Terbitkan** menjalankan validasi yang sama dengan aktivasi admin (konten wajib lengkap, slug valid);
  error ditandai per section seperti di admin. Setelah terbit → AKTIF, slug terkunci, semua tab aktif.
- Undangan DRAF buatan admin tetap tertutup (belum punya link kelola), jadi aturan lama tidak berubah.
- Undangan NONAKTIF tetap tertutup untuk semua.

**Jawaban:** setuju


### D2. Tanggal berakhir (`ends_at`) undangan online
Admin mengisi `ends_at` manual; untuk online harus otomatis dan tidak bisa disalahgunakan (misalnya mengisi tanggal
acara 10 tahun lagi).

**Rekomendasi:** dihitung saat **terbit pertama kali**:
`ends_at = min(tanggal acara + 30 hari, tanggal bayar + 12 bulan)`, pukul 23:59:59 WIB. Tanggal acara diambil dari
konten (`getEventDate`). Setelah itu `ends_at` tidak ikut berubah jika customer mengganti tanggal acara;
perpanjangan lewat admin (seperti sekarang). Angka 30 hari dan 12 bulan dijadikan konstanta di `@come/shared`.

**Jawaban:** setuju


### D3. Undangan online yang tidak pernah diterbitkan
**Rekomendasi:** tidak dihapus otomatis (sudah dibayar). Dashboard admin menampilkan daftar kecil *"Sudah bayar,
belum terbit"* (lebih dari 7 hari) agar admin bisa menghubungi customer.

**Jawaban:** setuju


---

## E. Landing Page & Katalog

### E1. Isi landing page `/`
**Rekomendasi** (satu halaman, mobile-first, dirender di server untuk SEO & pratinjau link):
1. **Hero**: judul, kalimat singkat, tombol "Lihat Template".
2. **Katalog**: kartu per template aktif (thumbnail, nama, kategori, harga `Rp150.000`, tombol **Lihat Demo**
   dan **Pesan**). Filter per kategori muncul otomatis jika ada lebih dari satu kategori.
3. **Cara kerja**: Pilih template → Bayar → Isi undangan & kirim ke tamu.
4. **Fitur**: RSVP, kirim WA per tamu, musik, amplop digital, masa aktif.
5. **FAQ** dan **kontak WhatsApp admin** (untuk yang ingin dibuatkan admin, alur lama).
6. Footer: Syarat & Ketentuan, Kebijakan Refund, Kontak.

Teks landing ditulis di kode (bukan diatur admin). Nomor WA admin dari env `CONTACT_WHATSAPP`.

**Jawaban:** setuju


### E2. Tombol "Pesan" di halaman demo
**Rekomendasi:** di `/demo/<template>` tambahkan bilah kecil yang menempel di bawah layar: nama template, harga, dan
tombol **Pesan template ini** (ke `/pesan/<template>`), dengan tombol tutup. Tidak tampil jika template tidak aktif.

**Jawaban:** setuju


### E3. Rute & slug terlarang
**Rekomendasi:** rute baru `/pesan/<template>`, `/pesanan/<token>`, `/syarat-ketentuan`, `/kebijakan-refund`,
`/kontak`. Tambahkan ke `RESERVED_SLUGS`: `pesan`, `pesanan`, `katalog`, `syarat-ketentuan`, `kebijakan-refund`,
`kontak`, `bantuan`, `faq`, `tentang`, `harga`. Sebelum menambah, cek database: undangan yang sudah memakai slug itu
(jika ada) dilaporkan dulu, tidak diubah otomatis.

**Jawaban:** setuju


---

## F. Sisi Admin

### F1. Halaman Pesanan
**Rekomendasi:** menu baru **Pesanan** (`/admin/pesanan`): tabel kode pesanan, waktu, template, pemesan (nama, WA),
nominal, status (Menunggu, Lunas, Kedaluwarsa, Gagal, Refund), jenis pembayaran, dan tautan ke undangan jika sudah
lunas. Filter status, pencarian, pagination bersama. **Hanya lihat**, tanpa aksi.

Di daftar undangan: kolom/filter **Sumber** (Admin / Online). Di detail undangan online: badge *"Dibeli online"*
dan info pesanan di tab Pembayaran.

**Jawaban:** setuju


### F2. Dashboard
**Rekomendasi:** pendapatan bulan ini otomatis memasukkan pembayaran online (C5). Tambahan kecil: daftar D3
(*"Sudah bayar, belum terbit"*). Undangan online selalu punya catatan pembayaran, jadi tidak muncul di daftar
*"Belum ada catatan pembayaran"*.

**Jawaban:** setuju


---

## G. Data (ringkas)

**Rekomendasi:**
- Tabel baru **`orders`**: `id`, `code` (order_id Midtrans, `COME-YYYYMMDD-XXXX`), `token` (halaman pesanan),
  `template_slug`, `amount` (salinan harga), `customer_name`, `customer_phone`, `customer_email?`, `status`
  (`PENDING/PAID/EXPIRED/FAILED/CANCELLED/REFUNDED`), `payment_type?`, `midtrans_transaction_id?`, `snap_token?`,
  `expires_at`, `paid_at?`, `invitation_id?` (unik), `last_notification` (jsonb), `created_at`, `updated_at`.
- `invitations`: kolom `source` (`ADMIN`/`ONLINE`). Waktu terbit cukup memakai `activated_at` yang sudah ada.
- `payments`: enum `payment_method` + `ONLINE`, kolom `order_id?` (unik, FK `orders`).
- `media`: kolom `uploaded_via` (B4).
- Pembaruan `02-model-data.md`, dan `00-overview.md` (prinsip 1 & 4, alur utama, peran customer, ruang lingkup §6).

**Jawaban:** setuju


---

## H. Hal yang Tetap Di Luar Lingkup
**Rekomendasi:** tidak termasuk di fitur 14–16: akun/login customer (tetap link + PIN), kode promo/diskon,
perpanjangan masa aktif berbayar oleh customer, ganti template oleh customer, invoice PDF buatan sendiri (kuitansi
dari Midtrans), email otomatis, refund dari aplikasi, kartu kredit. Semuanya bisa ditambah nanti tanpa mengubah
struktur di atas.

**Jawaban:** setuju
