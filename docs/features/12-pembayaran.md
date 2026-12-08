# Fitur 12 — Catatan Pembayaran

> Status: Draf v1 · 7 Desember 2026

## 1. Tujuan
Admin mencatat pembayaran yang terjadi **di luar aplikasi** (transfer, tunai, dll.) untuk rekap pendapatan. Catatan ini **tidak** mengaktifkan undangan secara otomatis. Aktivasi tetap dilakukan manual oleh admin ([04](04-undangan.md)).

## 2. Ruang Lingkup
**Termasuk:** tambah/ubah/hapus catatan pembayaran per undangan, foto bukti (opsional), total pembayaran per undangan, data pendapatan untuk dashboard.
**Tidak termasuk:** pembayaran online (Midtrans, ditunda), upload bukti oleh customer, invoice/kuitansi, status lunas/belum lunas otomatis.

## 3. User Story
- Sebagai **admin**, saya ingin mencatat pembayaran customer beserta buktinya agar tersimpan rapi.
- Sebagai **admin**, saya ingin melihat total pendapatan per bulan.

## 4. Alur
```
Detail undangan → tab "Pembayaran" → "Catat Pembayaran"
   ──▶ form: nominal (default = harga template), tanggal bayar (default hari ini),
            metode, catatan, foto bukti (opsional)
   ──▶ simpan ──▶ muncul di daftar + total terbayar diperbarui
   ──▶ (terpisah) admin klik "Aktifkan" di header undangan
```

## 5. Aturan Bisnis
1. Satu undangan bisa punya **beberapa** catatan pembayaran (misalnya DP dan pelunasan, atau perpanjangan masa aktif).
2. `amount`: bilangan bulat rupiah, > 0, maksimal 100.000.000.
3. `paid_at`: tanggal, tidak boleh di masa depan.
4. `method`: `TRANSFER`, `TUNAI`, atau `LAINNYA`.
5. `note`: opsional, maksimal 500 karakter.
6. Foto bukti diunggah lewat fitur media ([05](05-media.md)) dengan `invitationId` undangan yang sama, dan hanya ditampilkan di halaman admin. File-nya tetap berada di `/uploads` dengan nama UUID acak yang tidak bisa ditebak ([05](05-media.md) aturan 11). `proof_media_id` harus media milik undangan itu dan dihitung sebagai rujukan oleh pembersihan media yatim (tambahkan sumber rujukan di `media.cleanup.ts`).
7. Mencatat pembayaran **tidak wajib** untuk mengaktifkan undangan, dan aktivasi tidak wajib ada catatan pembayaran.
8. Jika undangan aktif belum punya catatan pembayaran, tampil peringatan kecil "Belum ada catatan pembayaran" di detail undangan.
9. Catatan pembayaran bisa diubah dan dihapus (dengan konfirmasi).
10. Pendapatan bulanan dihitung dari `paid_at` dalam zona Asia/Jakarta, dan undangan demo tidak dihitung.

## 6. Struktur Data
Tabel `payments`. Lihat [02-model-data.md](../02-model-data.md#210-payments).

## 7. API

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/api/admin/invitations/:id/payments` | daftar + `total` + `templatePrice` |
| POST | `/api/admin/invitations/:id/payments` | `{ amount, paidAt, method, note?, proofMediaId? }` |
| PUT | `/api/admin/invitations/:id/payments/:paymentId` | sama dengan POST |
| DELETE | `/api/admin/invitations/:id/payments/:paymentId` | |

## 8. Halaman / UI
- **Tab Pembayaran**: ringkasan "Harga template Rp150.000 · Total tercatat Rp150.000", tabel catatan (tanggal, nominal, metode, catatan, ikon bukti), dan tombol "Catat Pembayaran".
- **Form**: input nominal dengan format rupiah (`Rp150.000`), pemilih tanggal, pilihan metode, catatan, dan `ImageField` untuk bukti.
- Klik ikon bukti membuka gambar dalam ukuran penuh.

## 9. Struktur Kode
```
apps/api/src/features/payment/
├── payment.routes.ts  payment.controller.ts  payment.service.ts  payment.repository.ts
└── index.ts

apps/web/src/features/payment/
├── api/  queries/ (usePayments, useCreatePayment, useUpdatePayment, useDeletePayment)
├── components/ (PaymentTab, PaymentTable, PaymentFormDialog)
└── index.ts
```

## 10. Kriteria Penerimaan
- [ ] Nominal default di form sama dengan harga template undangan.
- [ ] Admin bisa mencatat lebih dari satu pembayaran, dan total diperbarui.
- [ ] Tanggal di masa depan dan nominal ≤ 0 ditolak.
- [ ] Undangan bisa diaktifkan tanpa catatan pembayaran, tetapi muncul peringatan.
- [ ] Data pembayaran tidak muncul di portal customer maupun API publik.
- [ ] Pendapatan bulan ini di dashboard sesuai jumlah catatan dengan `paid_at` di bulan berjalan.

## 11. Pertanyaan Terbuka
- Tidak ada.
