# Fitur 13 — Dashboard Admin

> Status: Draf v1 · 7 Desember 2026

## 1. Tujuan
Memberi admin gambaran cepat saat pertama login: kondisi semua undangan, undangan yang perlu perhatian, dan pendapatan bulan ini. Dokumen ini juga mengatur layout dan navigasi dashboard.

## 2. Ruang Lingkup
**Termasuk:** halaman ringkasan `/admin`, layout & menu navigasi dashboard.
**Tidak termasuk:** laporan atau grafik lanjutan, ekspor laporan keuangan.

## 3. User Story
- Sebagai **admin**, saya ingin langsung melihat berapa undangan yang sedang aktif, masih draf, dan sudah berakhir.
- Sebagai **admin**, saya ingin tahu undangan mana yang akan berakhir dalam 7 hari, agar bisa mengingatkan customer.
- Sebagai **admin**, saya ingin melihat pendapatan bulan ini.

## 4. Isi Halaman Ringkasan

```
┌────────────────────────────────────────────────────────────────┐
│  Draf: 2     Aktif: 7     Nonaktif: 1     Berakhir: 24          │  ← kartu, klik = daftar terfilter
├────────────────────────────────────────────────────────────────┤
│  Pendapatan Desember 2026: Rp1.350.000  (9 pembayaran)          │
├────────────────────────────────────────────────────────────────┤
│  Akan berakhir dalam 7 hari                                    │
│  Budi & Ani      budi-ani      berakhir Sel, 15 Des 2026  [Buka] │
│  ...                                                           │
├────────────────────────────────────────────────────────────────┤
│  Draf terbaru (belum diaktifkan)                               │
│  Rudi & Sari     dibuat 3 hari lalu                     [Buka] │
└────────────────────────────────────────────────────────────────┘
```

## 5. Aturan Bisnis
1. Semua angka **tidak** menghitung undangan demo.
2. Jumlah per status memakai status efektif ([02-model-data.md](../02-model-data.md#25-invitations)).
3. "Akan berakhir": status efektif AKTIF dan `ends_at` antara sekarang dan 7 hari ke depan, diurutkan dari yang paling dekat.
4. "Draf terbaru": maksimal 5 undangan DRAF, diurutkan dari yang terakhir diubah.
5. Pendapatan: jumlah `payments.amount` dengan `paid_at` di bulan berjalan (Asia/Jakarta), dari `paymentService.revenueOfMonth()` yang sudah dibuat di fitur [12](12-pembayaran.md) (aturan 14).
6. Angka diambil saat halaman dibuka (tanpa pembaruan real-time).

## 6. Layout & Navigasi Dashboard

| Menu | Halaman |
|---|---|
| Ringkasan | `/admin` |
| Undangan | `/admin/undangan` |
| Template | `/admin/template` |
| Kategori | `/admin/kategori` |
| Musik | `/admin/musik` |
| Akun | `/admin/akun` |

- Sidebar di desktop, menu laci (drawer) di ponsel.
- Header berisi nama admin dan tombol Keluar.
- Semua halaman `/admin/*` (kecuali login) dibungkus `AdminGuard` ([01](01-auth-admin.md)).

## 7. API

| Method | Endpoint | Respons |
|---|---|---|
| GET | `/api/admin/dashboard/summary` | `{ statusCounts: { DRAF, AKTIF, NONAKTIF, BERAKHIR }, revenueThisMonth: { amount, count }, endingSoon: [...], recentDrafts: [...] }` |

## 8. Struktur Kode
```
apps/api/src/features/dashboard/
├── dashboard.routes.ts  dashboard.controller.ts  dashboard.service.ts  dashboard.repository.ts
└── index.ts

apps/web/src/features/dashboard/
├── api/  queries/ (useDashboardSummary)
├── components/ (StatusCards, RevenueCard, EndingSoonList, RecentDraftList, AdminLayout, Sidebar)
└── index.ts
```

## 9. Kriteria Penerimaan
- [ ] Jumlah per status sesuai data dan tidak menghitung undangan demo.
- [ ] Klik kartu status membuka daftar undangan dengan filter status tersebut.
- [ ] Undangan aktif yang berakhir dalam 7 hari muncul di daftar "Akan berakhir"; yang lebih dari 7 hari tidak.
- [ ] Pendapatan bulan ini sesuai catatan pembayaran bulan berjalan.
- [ ] Navigasi berfungsi di desktop dan ponsel.

## 10. Pertanyaan Terbuka
- Tidak ada.
