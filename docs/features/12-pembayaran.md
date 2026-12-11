# Fitur 12 — Catatan Pembayaran

> Status: Draf v2 · 10 Desember 2026
> Keputusan tambahan: [00-kuesioner-fitur-12.md](../00-kuesioner-fitur-12.md)

## 1. Tujuan
Admin mencatat pembayaran yang terjadi **di luar aplikasi** (transfer, tunai, dll.) untuk rekap pendapatan. Catatan ini **tidak** mengaktifkan undangan secara otomatis. Aktivasi tetap dilakukan manual oleh admin ([04](04-undangan.md)).

## 2. Ruang Lingkup
**Termasuk:** tambah/ubah/hapus catatan pembayaran per undangan, foto bukti (opsional), total pembayaran per undangan, peringatan undangan yang pernah aktif tanpa catatan pembayaran, fungsi pendapatan per bulan untuk dashboard ([13](13-dashboard-admin.md)).
**Tidak termasuk:** upload bukti oleh customer, invoice/kuitansi, status lunas/belum lunas otomatis, halaman rekap pembayaran lintas undangan (bisa ditambah nanti tanpa mengubah tabel).

**Pembayaran online** (Midtrans) dibuat di fitur [16](16-pemesanan-online.md): pembayaran yang lunas otomatis dicatat di tabel yang sama dengan metode **`ONLINE`** (`created_by` kosong, terhubung ke pesanan), ikut dihitung di pendapatan bulanan (aturan 14), dan **tidak bisa diubah atau dihapus** admin. Aturan di dokumen ini tetap berlaku untuk catatan yang dibuat admin.

## 3. User Story
- Sebagai **admin**, saya ingin mencatat pembayaran customer beserta buktinya agar tersimpan rapi.
- Sebagai **admin**, saya ingin melihat total pendapatan bulan ini (kartu di dashboard, fitur [13](13-dashboard-admin.md)).
- Sebagai **admin**, saya ingin diingatkan jika undangan yang sudah aktif belum punya catatan pembayaran (di detail undangan dan di dashboard, fitur [13](13-dashboard-admin.md)).

## 4. Alur
```
Detail undangan → tab "Pembayaran" → "Catat Pembayaran"
   ──▶ form: nominal (default = harga template, atau sisanya jika sudah ada DP),
            tanggal bayar (default hari ini WIB), metode (default Transfer), catatan, foto bukti (opsional)
   ──▶ simpan ──▶ muncul di daftar + total tercatat diperbarui + peringatan di header hilang
   ──▶ (terpisah) admin klik "Aktifkan" di header undangan
```

## 5. Aturan Bisnis
1. Satu undangan bisa punya **beberapa** catatan pembayaran (misalnya DP dan pelunasan, atau perpanjangan masa aktif).
2. `amount`: bilangan bulat rupiah, > 0, maksimal 100.000.000 (juga CHECK di database).
3. `paid_at`: tanggal `YYYY-MM-DD`, paling awal **1 Januari 2020** (mencegah salah ketik tahun) dan **tidak boleh di masa depan**. "Masa depan" dibandingkan dengan tanggal hari ini menurut **Asia/Jakarta**, jadi pembayaran pukul 00.30 WIB bisa dicatat untuk hari itu. Tidak dibatasi tanggal pembuatan undangan.
4. `method`: `TRANSFER`, `TUNAI`, atau `LAINNYA`.
5. `note`: opsional, maksimal 500 karakter (spasi di awal/akhir dibuang; kosong disimpan sebagai `null`).
6. Foto bukti diunggah lewat fitur media ([05](05-media.md)) dengan `invitationId` undangan yang sama, dan hanya ditampilkan di halaman admin. File-nya tetap berada di `/uploads` dengan nama UUID acak yang tidak bisa ditebak ([05](05-media.md) aturan 11; tidak dipindah ke folder privat). `proof_media_id` harus media milik undangan itu; jika tidak ada atau milik undangan lain → 422 di field `proofMediaId` dengan pesan *"Gambar tidak ditemukan, silakan upload ulang"*.
7. Bukti bayar adalah **sumber rujukan** pembersihan media yatim ([05](05-media.md) aturan 14). Mengganti/menghapus bukti, atau menghapus catatan pembayaran, tidak langsung menghapus file: media lama menjadi yatim dan dibersihkan oleh pembersihan harian. FK `proof_media_id` memakai `ON DELETE NO ACTION`, sehingga database menolak penghapusan media yang masih dirujuk (bukti tidak pernah hilang diam-diam).
8. Pembayaran bisa dicatat, diubah, dan dihapus untuk undangan dengan **status apa pun** (DRAF, AKTIF, NONAKTIF, BERAKHIR). Undangan **demo** → semua endpoint pembayaran 404, sehingga demo tidak pernah masuk pendapatan. `paymentId` milik undangan lain → 404.
9. Mencatat pembayaran **tidak wajib** untuk mengaktifkan undangan, dan aktivasi tidak wajib ada catatan pembayaran.
10. Peringatan *"Belum ada catatan pembayaran"* muncul di header detail undangan jika undangan **pernah diaktifkan** (`activated_at` terisi: AKTIF, NONAKTIF, atau BERAKHIR) dan belum punya satu pun catatan pembayaran, dengan tautan *"Catat sekarang"* ke tab Pembayaran. Dialog hasil aktivasi yang berhasil juga menampilkannya (tanpa konfirmasi tambahan sebelum aktivasi). Detail undangan membawa `paymentCount`. Undangan dengan kondisi yang sama juga didaftar di dashboard, bagian *"Belum ada catatan pembayaran"* ([13](13-dashboard-admin.md) aturan 10–11).
11. Nominal default di form **Catat Pembayaran** memakai **harga template saat ini** (tidak ada salinan harga per undangan):
    - belum ada catatan → harga template;
    - total tercatat < harga → sisa (harga − total);
    - total ≥ harga (misalnya perpanjangan) → harga template;
    - harga template 0 → kosong.
    Form **ubah** selalu memakai nominal yang tersimpan.
12. Catatan pembayaran bisa diubah dan dihapus (dengan konfirmasi), tanpa penguncian: yang terakhir menyimpan yang berlaku. Mengubah atau menghapus catatan yang sudah dihapus admin lain → 404 *"Catatan pembayaran tidak ditemukan"*.
13. Mengubah atau menghapus pembayaran **tidak** mengubah `invitations.updated_at` (versi simpan konten, [04](04-undangan.md) aturan 26).
14. Pendapatan bulanan (`paymentService.revenueOfMonth(year, month)` → `{ amount, count }`) dihitung dari `paid_at` dalam bulan kalender Asia/Jakarta (`paid_at` adalah tanggal, jadi cukup antara tanggal 1 dan akhir bulan), dan undangan demo tidak dihitung. Kartu dashboard dibuat di fitur [13](13-dashboard-admin.md).
15. Data pembayaran hanya ada di API admin: tidak ada di portal customer ([11](11-portal-customer.md) aturan 11) maupun API publik.

## 6. Struktur Data
Tabel `payments`. Lihat [02-model-data.md](../02-model-data.md#210-payments).

## 7. API

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/api/admin/invitations/:id/payments` | `{ items: PaymentItem[], total, count, templatePrice }` |
| POST | `/api/admin/invitations/:id/payments` | `{ amount, paidAt, method, note?, proofMediaId? }` → 201 + `PaymentItem` |
| PUT | `/api/admin/invitations/:id/payments/:paymentId` | body sama dengan POST (`note` dan `proofMediaId` boleh `null` untuk mengosongkan) → 200 + `PaymentItem` |
| DELETE | `/api/admin/invitations/:id/payments/:paymentId` | 204 |

- `PaymentItem` = `{ id, amount, paidAt, method, note, proof: { mediaId, url } | null, createdByName, createdAt, updatedAt }`.
- Daftar diurutkan dari `paid_at` terbaru, lalu `created_at` terbaru. Tanpa pagination.
- Error validasi per field (`amount`, `paidAt`, `method`, `note`, `proofMediaId`) memakai format `VALIDATION_ERROR`. Skema Zod ada di `@come/shared` agar form dan API memakai aturan yang sama.

## 8. Halaman / UI
- **Tab Pembayaran** (urutan: Konten, Pengaturan, Tamu, Pesan WA, RSVP, **Pembayaran**, Akses Customer): ringkasan *"Harga template saat ini Rp150.000 · Total tercatat Rp200.000 (2 pembayaran)"*, daftar catatan (tanggal `Sen, 8 Des 2026`, nominal, metode, catatan dipotong satu baris dan lengkap saat diarahkan kursor, ikon bukti, menu ⋯ Ubah/Hapus), dan tombol "Catat Pembayaran". Di layar sempit, tabel menjadi kartu (tanpa gulir ke samping).
- **Form** (dialog): input nominal dengan format rupiah saat diketik (`Rp150.000`, hanya angka), `<input type="date">` dengan `max` hari ini (WIB), pilihan metode (Transfer, Tunai, Lainnya; default Transfer), catatan dengan penghitung 0/500, dan `ImageField` "Bukti bayar" di dalam `MediaUploadScope` (Simpan nonaktif selama upload berjalan).
- Klik ikon bukti membuka **dialog** berisi gambar ukuran penuh dan tautan *"Buka di tab baru"*.
- **Hapus**: dialog konfirmasi *"Hapus catatan pembayaran Rp150.000 tanggal 8 Des 2026?"*.
- **Peringatan** (aturan 10): teks kecil berwarna peringatan di header detail undangan + baris di dialog hasil aktivasi dengan tombol "Catat Pembayaran".

## 9. Struktur Kode
```
packages/shared/src/
├── schemas/payment.ts       # skema Zod, batas, pesan
├── payment/constants.ts     # metode & label, batas, pesan
├── payment/amount.ts        # parse input rupiah, nominal default
└── types/payment.ts

apps/api/src/features/payment/
├── payment.routes.ts  payment.controller.ts  payment.service.ts  payment.repository.ts
├── payment.test.ts
└── index.ts                 # createPaymentRouter, paymentService (revenueOfMonth)

apps/web/src/features/payment/
├── api/  queries/ (usePayments, useCreatePayment, useUpdatePayment, useDeletePayment)
├── components/ (PaymentTab, PaymentList (tabel + kartu), PaymentFormDialog, DeletePaymentDialog, ProofDialog)
├── lib/format.ts            # "Sel, 8 Des 2026"
└── index.ts                 # PaymentTab

Peringatan "Belum ada catatan pembayaran" ada di InvitationDetailView dan ActivationDialog (fitur invitation).
```

## 10. Kriteria Penerimaan
- [ ] Nominal default di form sama dengan harga template undangan (atau sisanya jika sudah ada DP).
- [ ] Admin bisa mencatat lebih dari satu pembayaran, dan total diperbarui.
- [ ] Tanggal di masa depan (WIB), sebelum 2020, dan nominal ≤ 0 atau > 100.000.000 ditolak.
- [ ] Bukti dari undangan lain ditolak; bukti yang dipakai tidak dihapus pembersihan yatim.
- [ ] Undangan bisa diaktifkan tanpa catatan pembayaran, tetapi muncul peringatan.
- [ ] Undangan demo tidak punya pembayaran (404).
- [ ] Data pembayaran tidak muncul di portal customer maupun API publik.
- [ ] Pendapatan bulan ini sesuai jumlah catatan dengan `paid_at` di bulan berjalan (WIB), tanpa undangan demo.

## 11. Pertanyaan Terbuka
- Tidak ada.
