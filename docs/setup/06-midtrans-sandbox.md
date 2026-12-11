# 6. Midtrans Sandbox (pembayaran online)

Tanpa langkah ini, pemesanan online tetap bisa dicoba dengan gateway simulasi (`mock`,
[04-menjalankan-development.md](04-menjalankan-development.md)). Sandbox dipakai untuk menguji dengan Midtrans
sungguhan memakai uang uji. Aturan bisnisnya ada di [fitur 16](../features/16-pemesanan-online.md).

## 1. Ambil kunci Sandbox
1. Daftar atau masuk di **dashboard.midtrans.com**. Sandbox bisa dipakai tanpa verifikasi usaha.
2. Pindah ke lingkungan **Sandbox** lewat pilihan di bagian atas dashboard.
3. Buka **Settings → Access Keys** (nama menu bisa sedikit berbeda) dan salin:
   - **Server Key** `SB-Mid-server-…` — rahasia, hanya untuk API.
   - **Client Key** `SB-Mid-client-…` — publik, dipakai `snap.js` di browser.

## 2. Isi `apps/api/.env`

```
PAYMENT_GATEWAY=
MIDTRANS_SERVER_KEY=SB-Mid-server-xxxxxxxx
MIDTRANS_CLIENT_KEY=SB-Mid-client-xxxxxxxx
MIDTRANS_IS_PRODUCTION=false
```

- `PAYMENT_GATEWAY` biarkan kosong: dengan kedua kunci terisi, API otomatis memakai Midtrans. Isi `mock` untuk kembali
  ke simulasi sementara tanpa menghapus kunci.
- `.env` tidak di-commit. Jangan menempel kunci di chat, issue, atau dokumen.
- `apps/web/.env` tidak perlu diubah.

Restart API (`pnpm dev:api` atau `pnpm dev:app`). Tombol simulasi di halaman pesanan hilang dan diganti tombol
**Bayar Sekarang**.

## 3. URL notifikasi (webhook) — opsional untuk uji awal
Tanpa webhook pun pesanan tetap menjadi **Lunas**: selama halaman `/pesanan/<token>` terbuka, web meminta API
mengecek status ke Midtrans setiap 10 detik. Webhook dibutuhkan agar pesanan tetap diproses walaupun pembeli menutup
halaman sebelum membayar.

1. Buka tunnel publik ke API lokal (port 4000), salah satu:

   ```bash
   cloudflared tunnel --url http://localhost:4000
   ngrok http 4000
   ```

2. Di dashboard Sandbox, buka **Settings → Configuration** (atau *Payment → Notification URL*) dan isi
   **Payment Notification URL**:

   ```
   https://<alamat-tunnel>/api/public/payments/midtrans/notification
   ```

3. *Finish / Unfinish / Error Redirect URL* boleh kosong: aplikasi memakai popup Snap dan tetap di halaman pesanan.

Tunnel membuka API lokal ke internet. Matikan setelah selesai, dan ganti URL-nya di dashboard setiap kali alamat
tunnel berubah (alamat gratis biasanya berganti tiap dijalankan).

Notifikasi aman walau URL-nya publik: API memeriksa tanda tangan (Server Key), lalu memastikan ulang status ke
Midtrans dan mencocokkan nominal sebelum mengubah pesanan. Notifikasi yang sama dua kali hanya diproses sekali.

## 4. Uji bayar
1. Buka http://localhost:3000/pesan/elegan-01, isi form, lalu **Bayar** → halaman pesanan.
2. Tekan **Bayar Sekarang**, pilih metode: QRIS, VA BCA, VA BNI, atau VA BRI.
3. Bayar lewat **Midtrans Payment Simulator** (simulator.sandbox.midtrans.com): tempel nomor VA, atau URL gambar QRIS
   dari popup.
4. Dalam beberapa detik halaman pesanan menjadi **Lunas** dan menampilkan link kelola + PIN.

Skenario yang perlu dicek:

| Skenario | Hasil yang diharapkan |
|---|---|
| Bayar VA / QRIS | Lunas, undangan DRAF dibuat, pembayaran ONLINE tercatat, muncul di menu **Pesanan** admin |
| Tutup halaman sebelum bayar, bayar lewat simulator, buka lagi (butuh webhook) | Sudah Lunas |
| Tidak dibayar sampai batas waktu | Kedaluwarsa, tombol *Pesan lagi* |
| Buka portal dengan PIN, isi konten, **Terbitkan** | Undangan AKTIF |

Bersihkan data uji di database development setelahnya (hapus undangan uji dulu, lalu pesanannya).

## 5. Menuju Production
- Kunci Production (tanpa awalan `SB-`) baru tersedia setelah akun Midtrans lolos **verifikasi usaha**. Halaman
  Syarat & Ketentuan, Kebijakan Refund, dan Kontak di landing biasanya ikut diperiksa — tinjau dulu teks drafnya.
- Isi `MIDTRANS_IS_PRODUCTION=true` beserta kunci Production di server, dan Notification URL Production
  `https://<domain>/api/public/payments/midtrans/notification`. Lihat [08-deploy-docker.md](08-deploy-docker.md).
- `PAYMENT_GATEWAY=mock` membuat API **menolak start** di produksi. Tanpa kunci, pemesanan online mati dan tombol
  Pesan kembali membuka WhatsApp admin.
