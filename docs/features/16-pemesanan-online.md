# Fitur 16 — Pemesanan & Pembayaran Online (Midtrans)

> Status: Draf v1 · 11 Desember 2026 · **belum dibangun**
> Keputusan: [00-kuesioner-fitur-14.md](../00-kuesioner-fitur-14.md) (A1 tahap 3, A2, C1–C6, D1–D3, F1–F2, G, H)
> Membutuhkan fitur [14](14-landing-katalog.md) dan [15](15-konten-customer.md). Mengubah prinsip 4 di
> [00-overview.md](../00-overview.md): pembayaran bisa di luar aplikasi (admin) **atau** online (Midtrans).

## 1. Tujuan
Customer memesan dan membayar sendiri lewat web, lalu langsung mendapat link kelola + PIN untuk mengisi dan
menerbitkan undangannya tanpa menunggu admin. Alur lewat admin tetap ada.

## 2. Ruang Lingkup
**Termasuk:** halaman checkout `/pesan/<template>`, halaman pesanan `/pesanan/<token>`, Midtrans Snap (popup),
webhook dan cek status, gateway simulasi untuk development, pembuatan undangan otomatis setelah lunas, catatan
pembayaran otomatis, portal mode persiapan + tombol **Terbitkan**, perhitungan `ends_at` otomatis, halaman admin
**Pesanan**, kolom sumber undangan, daftar dashboard *"Sudah bayar, belum terbit"*.

**Tidak termasuk:** akun customer, kode promo, perpanjangan berbayar oleh customer, ganti template oleh customer,
invoice PDF (kuitansi dari Midtrans), email otomatis, refund dari aplikasi, kartu kredit.

## 3. User Story
- Sebagai **calon customer**, saya ingin membayar dengan QRIS/VA/e-wallet dan langsung bisa mengisi undangan.
- Sebagai **customer**, saya ingin menyimpan link kelola dan PIN di WhatsApp saya sendiri.
- Sebagai **customer**, saya ingin menerbitkan undangan sendiri setelah isinya lengkap.
- Sebagai **admin**, saya ingin melihat semua pesanan online, termasuk yang belum dibayar, untuk membantu customer.

## 4. Alur
```
/pesan/<template> ──▶ form: nama, WhatsApp, email (opsional), setuju S&K
   ──▶ POST /api/public/orders ──▶ order PENDING (harga disalin), Snap token
   ──▶ /pesanan/<token> ──▶ popup Snap (mode midtrans) / tombol simulasi (mode mock)
Midtrans ──▶ POST /api/public/payments/midtrans/notification
   ──▶ verifikasi tanda tangan + nominal ──▶ konfirmasi ke Status API
   ──▶ transaksi (kunci baris order):
         order PAID ──▶ undangan DRAF (source ONLINE, slug sementara, konten awal kategori)
                    ──▶ payments (method ONLINE, order_id)
                    ──▶ portal_token + PIN
/pesanan/<token> (cek berkala) ──▶ "Lunas": link kelola, PIN, Buka Halaman Kelola, Kirim ke WhatsApp saya
Portal mode persiapan ──▶ Konten, Pengaturan (slug), Tamu, Pratinjau ──▶ "Terbitkan"
   ──▶ validasi aktivasi ──▶ AKTIF, ends_at = min(acara + 30 hari, bayar + 12 bulan)
```

## 5. Aturan Bisnis

### Pesanan
1. Checkout hanya untuk template di katalog ([14](14-landing-katalog.md) aturan 1). Template nonaktif → 404.
2. Form: nama (wajib, ≤ 100), WhatsApp (wajib, `normalizePhone`), email (opsional, format email), centang setuju
   Syarat & Ketentuan (wajib). Rate limit 10 pesanan per jam per IP.
3. `orders.amount` = harga template **saat checkout**. Perubahan harga setelahnya tidak memengaruhi pesanan itu.
4. Kode pesanan `COME-YYYYMMDD-XXXXXX` (acak, unik) = `order_id` Midtrans. Token halaman pesanan 24 karakter acak.
5. Batas bayar **24 jam** (`expires_at`). Pesanan PENDING yang lewat → EXPIRED (dari notifikasi Midtrans, cek
   status, atau saat halaman dibuka).
6. Metode yang dibuka di Snap: QRIS, VA (BCA, BNI, BRI, Mandiri, Permata), GoPay, ShopeePay. Tanpa kartu kredit.
7. Customer membayar tepat harga template; biaya Midtrans ditanggung penjual.

### Verifikasi pembayaran
8. Webhook dikecualikan dari `csrfGuard` **hanya** untuk path notifikasi. Wajib:
   `signature_key = SHA512(order_id + status_code + gross_amount + ServerKey)` cocok, `gross_amount` sama dengan
   `orders.amount`, lalu status dikonfirmasi ulang ke Status API sebelum diproses.
9. Lunas = `settlement`, atau `capture` dengan `fraud_status = accept`. `deny/failure` → FAILED, `cancel` →
   CANCELLED, `expire` → EXPIRED, `refund/partial_refund` → REFUNDED.
10. Pemrosesan **idempoten** dalam satu transaksi dengan kunci baris `orders`: notifikasi ganda tidak membuat
    undangan atau pembayaran kedua. Transisi dari PAID hanya ke REFUNDED.
11. Halaman pesanan memicu cek status ke Midtrans (paling sering sekali per 10 detik per pesanan) sebagai cadangan.
12. **Gateway**: modul dengan `createTransaction`, `getStatus`, `verifySignature`. Implementasi `midtrans` dan
    `mock`, dipilih env `PAYMENT_GATEWAY` (default `mock` jika `MIDTRANS_SERVER_KEY` kosong). `mock` **ditolak
    saat `NODE_ENV=production`**. Mode `mock` menampilkan tombol *Simulasikan lunas / gagal / kedaluwarsa* di
    halaman pesanan, yang memakai jalur pemrosesan yang sama (kecuali cek tanda tangan).

### Setelah lunas
13. Undangan dibuat: DRAF, `source = ONLINE`, template pesanan, konten awal kategori, `customer_name/phone` dari
    pesanan, slug sementara `u-xxxxxxxx`, `portal_token` + PIN (aturan [11](11-portal-customer.md) aturan 2).
14. Catatan pembayaran otomatis: `method = ONLINE`, `paid_at` = tanggal lunas (WIB), `created_by = null`, catatan
    *"Midtrans · {jenis} · {kode pesanan}"*, `order_id`. Catatan ONLINE tidak bisa diubah/dihapus admin.
15. Halaman pesanan setelah lunas menampilkan link kelola, PIN, **Buka Halaman Kelola**, **Salin**, dan **Kirim ke
    WhatsApp saya** (`wa.me/<nomor customer>`), dengan peringatan untuk menyimpannya.
16. **Refund** manual di dashboard Midtrans; notifikasi refund → order REFUNDED + peringatan di detail undangan.
    Undangan tidak dinonaktifkan otomatis.

### Mode persiapan & terbit
17. Portal undangan DRAF yang **sudah punya `portal_token`** dibuka dalam **mode persiapan**: tab Konten (default),
    Pengaturan (slug), Tamu, Pratinjau. Pesan WA dan Kirim belum aktif. DRAF tanpa portal dan NONAKTIF tetap tertutup.
18. **Terbitkan** (`POST /api/portal/:token/publish`) menjalankan validasi aktivasi [04](04-undangan.md) §4.3
    (konten wajib, slug valid, template tersedia), lalu AKTIF. Error ditandai per section.
19. `ends_at` dihitung saat terbit **pertama**: `min(tanggal acara + 30 hari, tanggal lunas + 12 bulan)`, pukul
    23:59:59 WIB. Tanggal acara dari konten (`getEventDate`); tanpa tanggal acara → tanggal lunas + 12 bulan.
    Konstanta di `@come/shared`. Setelah itu hanya admin yang bisa mengubah `ends_at`.
20. Undangan online yang belum terbit tidak dihapus otomatis. Admin bisa menonaktifkan/mengaktifkan seperti biasa.

### Admin
21. Menu **Pesanan** (`/admin/pesanan`): kode, waktu, template, pemesan, nominal, status, jenis pembayaran,
    tautan undangan. Filter status, pencarian, pagination. Hanya lihat.
22. Daftar undangan: filter/kolom **Sumber** (Admin/Online). Detail undangan online: badge *"Dibeli online"*.
23. Dashboard: daftar *"Sudah bayar, belum terbit"* (online, DRAF, lunas > 7 hari lalu), tombol WhatsApp ke customer.
    Pendapatan bulan ini otomatis termasuk pembayaran online.

## 6. Struktur Data
- Tabel baru **`orders`** ([02](../02-model-data.md#212-orders)).
- `invitations.source` enum `ADMIN`/`ONLINE` (default `ADMIN`).
- `payment_method` + `ONLINE`; `payments.order_id` uuid null unik FK → `orders`.

## 7. API

| Method | Endpoint | Keterangan |
|---|---|---|
| POST | `/api/public/orders` | `{ templateSlug, customerName, customerPhone, customerEmail?, agree }` → `{ token }` |
| GET | `/api/public/orders/:token` | status, template, nominal, batas bayar, `snapToken` (PENDING), link kelola + PIN (PAID) |
| POST | `/api/public/orders/:token/check` | cek status ke gateway (dibatasi aturan 11) |
| POST | `/api/public/orders/:token/simulate` | hanya mode `mock`: `{ result: "paid" \| "failed" \| "expired" }` |
| POST | `/api/public/payments/midtrans/notification` | webhook Midtrans |
| POST | `/api/portal/:token/publish` | terbitkan (aturan 18–19) |
| GET | `/api/admin/orders` | daftar pesanan (filter, pagination) |

Env API: `PAYMENT_GATEWAY`, `MIDTRANS_SERVER_KEY`, `MIDTRANS_CLIENT_KEY`, `MIDTRANS_IS_PRODUCTION`.
Env web: `MIDTRANS_CLIENT_KEY` dan `MIDTRANS_IS_PRODUCTION` untuk memuat `snap.js`.

## 8. Halaman / UI
- **`/pesan/<template>`**: ringkasan template (gambar mini, nama, harga), form aturan 2, tombol **Bayar
  Rp150.000**. Mobile-first.
- **`/pesanan/<token>`** (`noindex`, `no-referrer`): status (Menunggu + hitung mundur + "Bayar sekarang" / Lunas /
  Kedaluwarsa / Gagal), aturan 15 saat lunas.
- **Portal mode persiapan**: banner *"Undangan belum terbit. Lengkapi isi lalu tekan Terbitkan."*, tombol
  **Terbitkan** menempel di bawah, dialog hasil berisi link undangan.
- **Admin**: menu Pesanan, badge sumber, daftar dashboard aturan 23, info pesanan di tab Pembayaran.

## 9. Struktur Kode (rencana)
```
apps/api/src/features/order/
├── order.public.routes.ts  order.admin.routes.ts  order.controller.ts
├── order.service.ts        # checkout, proses notifikasi (idempoten), kedaluwarsa
├── order.repository.ts
├── gateway/ (gateway.ts, midtrans.gateway.ts, mock.gateway.ts)
└── order.test.ts
apps/web/src/app/pesan/[template]/page.tsx  pesanan/[token]/page.tsx  admin/(protected)/pesanan/page.tsx
apps/web/src/features/order/
```

## 10. Kriteria Penerimaan
- [ ] Pesanan baru berharga sama dengan harga template saat checkout.
- [ ] Notifikasi dengan tanda tangan atau nominal salah ditolak dan tidak mengubah apa pun.
- [ ] Notifikasi lunas yang dikirim dua kali hanya membuat satu undangan dan satu catatan pembayaran.
- [ ] Setelah lunas, halaman pesanan menampilkan link kelola + PIN yang bisa dipakai masuk portal.
- [ ] Mode persiapan: konten bisa diisi; Terbitkan ditolak jika konten wajib belum lengkap; berhasil → AKTIF dengan
      `ends_at` sesuai aturan 19.
- [ ] Pembayaran online masuk pendapatan bulan ini dan tidak bisa diubah/dihapus admin.
- [ ] Mode `mock` tidak bisa aktif di produksi.
- [ ] Seluruh alur bisa diuji di development tanpa akun Midtrans (mode `mock`), dan dengan Sandbox setelah kunci diisi.

## 11. Pertanyaan Terbuka
- Kunci Sandbox Midtrans disiapkan pemilik usaha menjelang pengujian akhir fitur ini.
