# Fitur 13 — Dashboard Admin

> Status: Draf v2 · 10 Desember 2026
> Keputusan tambahan: [00-kuesioner-fitur-13.md](../00-kuesioner-fitur-13.md)

## 1. Tujuan
Memberi admin gambaran cepat saat pertama login: kondisi semua undangan, undangan yang perlu perhatian, dan pendapatan bulan ini. Dokumen ini juga mengatur layout dan navigasi dashboard.

## 2. Ruang Lingkup
**Termasuk:** halaman ringkasan `/admin` (jumlah per status, pendapatan bulan ini, undangan yang akan berakhir beserta tombol pengingat WhatsApp ke customer, undangan pernah aktif tanpa catatan pembayaran, draf terbaru), layout & menu navigasi dashboard.
**Tidak termasuk:** laporan atau grafik lanjutan, perbandingan dengan bulan lalu, halaman rekap pembayaran lintas undangan ([12](12-pembayaran.md)), ekspor laporan keuangan, catatan "sudah diingatkan", pembaruan real-time.

> Layout dan navigasi (§6) sudah dibangun sejak fitur 01 dan dipakai semua halaman admin. Fitur 13 menambah halaman ringkasan dan endpoint-nya.

> **Rencana fitur [16](16-pemesanan-online.md):** menu **Pesanan** di sidebar, dan daftar *"Sudah bayar, belum terbit"* di ringkasan (undangan online yang lunas lebih dari 7 hari tetapi belum diterbitkan customer). Pembayaran online otomatis masuk pendapatan bulan ini, sehingga undangan online tidak pernah muncul di *"Belum ada catatan pembayaran"*.

## 3. User Story
- Sebagai **admin**, saya ingin langsung melihat berapa undangan yang sedang aktif, masih draf, nonaktif, dan sudah berakhir.
- Sebagai **admin**, saya ingin tahu undangan mana yang akan berakhir dalam 7 hari dan bisa langsung mengingatkan customer lewat WhatsApp.
- Sebagai **admin**, saya ingin melihat undangan yang sudah pernah aktif tetapi belum punya catatan pembayaran.
- Sebagai **admin**, saya ingin melihat pendapatan bulan ini.

## 4. Isi Halaman Ringkasan

```
Ringkasan
┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐
│ 2  Draf  │ │ 7  Aktif │ │ 1 Nonaktif│ │ 24 Berakhir│   ← kartu, klik = daftar terfilter
└──────────┘ └──────────┘ └──────────┘ └──────────┘     (ponsel: 2×2)
┌───────────────────────────────────────────────────────────────────┐
│ Pendapatan Desember 2026 · Rp1.350.000 (9 pembayaran)             │
├───────────────────────────────────────────────────────────────────┤
│ Akan berakhir dalam 7 hari                                        │
│ Budi & Ani · budi-ani · Budi Santoso                              │
│ Berakhir Sel, 15 Des 2026 · 5 hari lagi        [WhatsApp] [Buka]  │
│ ...                                                               │
├───────────────────────────────────────────────────────────────────┤
│ Belum ada catatan pembayaran (3)          ← disembunyikan jika 0 │
│ Andi & Sinta · Andi · Aktif                               [Buka]  │
├───────────────────────────────────────────────────────────────────┤
│ Draf terbaru                                                      │
│ Rudi & Sari · Rudi · diubah 3 hari lalu                   [Buka]  │
│ Lihat semua draf (2)                                              │
└───────────────────────────────────────────────────────────────────┘
```

## 5. Aturan Bisnis

**Umum**
1. Semua angka dan daftar **tidak** memuat undangan demo.
2. Angka diambil setiap kali halaman dibuka (tanpa pembaruan real-time, tanpa muat ulang saat jendela kembali difokuskan, tanpa polling). Selama memuat ulang, angka lama tetap tampil.
3. Semua perhitungan "hari ini", "bulan ini", dan "N hari lagi/lalu" memakai hari kalender **Asia/Jakarta**, dihitung di server. Server mengirim `today` (`YYYY-MM-DD` WIB) agar tampilan tidak bergantung jam perangkat.

**Jumlah per status**
4. Empat kartu (Draf, Aktif, Nonaktif, Berakhir) memakai status efektif ([02-model-data.md](../02-model-data.md#25-invitations)) dengan **filter yang sama** dengan daftar undangan (`statusWhere`), sehingga angka di kartu selalu sama dengan jumlah baris saat kartu diklik (`/admin/undangan?status=…`). Empat `COUNT` dihitung dalam satu transaksi dengan satu nilai `now`. Tidak ada kartu "Semua".

**Pendapatan**
5. Jumlah `payments.amount` dengan `paid_at` di bulan berjalan (Asia/Jakarta), dari `paymentService.revenueOfMonth()` fitur [12](12-pembayaran.md) (aturan 14). Tampil *"Pendapatan Desember 2026 · Rp1.350.000 (9 pembayaran)"*; jika kosong *"Rp0 (belum ada pembayaran)"*. Kartu tidak bisa diklik.

**Akan berakhir**
6. Status efektif AKTIF dan `ends_at` dari sekarang sampai **akhir hari ke-7** dari hari ini (WIB). Contoh: hari ini Kamis 10 Des → tampil yang berakhir 10–17 Des. Undangan yang sudah berakhir tidak ditampilkan di sini.
7. Urutan `ends_at` terdekat, lalu judul. Semua ditampilkan, dengan batas pengaman **50** baris; jika lebih, tampil *"dan N undangan lainnya"* (tanpa tautan). Kosong: *"Tidak ada undangan yang berakhir dalam 7 hari."*
8. Baris: judul (atau *"Belum ada judul"*), slug, nama pemesan, *"Berakhir Kam, 17 Des 2026 · 7 hari lagi"* (sisa: *"hari ini"*, *"besok"*, *"N hari lagi"*), tombol **Buka** (detail undangan), dan tombol **WhatsApp** jika `customer_phone` terisi.
9. Tombol WhatsApp membuka `wa.me/<customer_phone>` di tab baru dengan teks awal yang masih bisa diubah admin sebelum dikirim:
   > Halo {nama pemesan}, undangan "{judul}" akan berakhir pada {Kamis, 17 Desember 2026}. Jika ingin memperpanjang, silakan balas pesan ini.

   Tanpa nama pemesan, sapaan menjadi *"Halo,"*. Tanpa judul, bagian `"{judul}"` menjadi slug. Tidak ada catatan "sudah diingatkan".

**Belum ada catatan pembayaran**
10. Aturan sama dengan peringatan fitur [12](12-pembayaran.md) aturan 10: `activated_at` terisi (AKTIF, NONAKTIF, atau BERAKHIR), bukan demo, dan nol catatan pembayaran.
11. Maksimal 5, urut `activated_at` terbaru; judul bagian memuat jumlah totalnya (*"Belum ada catatan pembayaran (3)"*). Baris: judul, nama pemesan, status efektif, tombol **Buka** yang langsung membuka tab Pembayaran. Jika jumlahnya 0, bagian ini **disembunyikan**.

**Draf terbaru**
12. Maksimal 5 undangan DRAF, urut `updated_at` terbaru (draf yang sedang dikerjakan di atas).
13. Baris: judul (atau *"Belum ada judul"*), nama pemesan, *"diubah 3 hari lalu"*, tombol **Buka**. Waktu relatif per hari kalender WIB: *"hari ini"*, *"kemarin"*, *"N hari lalu"*; lebih dari 30 hari → tanggal (*"Sen, 2 Nov 2026"*).
14. Di bawah daftar: tautan *"Lihat semua draf (N)"* → `/admin/undangan?status=DRAF` (N dari kartu Draf). Kosong: *"Tidak ada draf."*

## 6. Layout & Navigasi Dashboard

| Menu | Halaman |
|---|---|
| Ringkasan | `/admin` |
| Undangan | `/admin/undangan` |
| Template | `/admin/template` |
| Kategori | `/admin/kategori` |
| Musik | `/admin/musik` |

- Sidebar di desktop (mulai breakpoint `md`), menu laci (drawer) di ponsel yang tertutup saat menu diklik, latar diklik, atau Escape.
- Header berisi menu akun: tombol berinisial dan nama admin (nama disembunyikan di ponsel) yang membuka menu **Akun** (`/admin/akun`) dan **Keluar**. Akun tidak lagi ada di sidebar.
- Semua halaman `/admin/*` (kecuali login) ada di route group `app/admin/(protected)/` yang dibungkus `AdminGuard` ([01](01-auth-admin.md)) dan `AdminLayout`.
- Tidak ada menu Pembayaran ([12](12-pembayaran.md), rekap lintas undangan di luar lingkup).

## 7. API

| Method | Endpoint | Respons |
|---|---|---|
| GET | `/api/admin/dashboard/summary` | `DashboardSummary` (di bawah) |

```ts
DashboardSummary = {
  statusCounts: { DRAF: number; AKTIF: number; NONAKTIF: number; BERAKHIR: number };
  revenueThisMonth: { year: number; month: number; amount: number; count: number };
  endingSoon: { items: EndingSoonItem[]; total: number };      // items maks. 50
  recentDrafts: RecentDraftItem[];                              // maks. 5
  unpaidActivated: { items: UnpaidItem[]; total: number };      // items maks. 5
  today: string;                                                // YYYY-MM-DD WIB
}
EndingSoonItem  = { id, title, slug, customerName, customerPhone, endsAt }
RecentDraftItem = { id, title, customerName, updatedAt }
UnpaidItem      = { id, title, customerName, status: EffectiveStatus, activatedAt }
```

- Wajib session admin (tanpa login → 401). Waktu dalam ISO 8601.
- Fitur dashboard memanggil fitur lain hanya lewat `index.ts`: `statusWhere` diekspor dari fitur invitation, `paymentService` dari fitur payment.
- Tombol Buka di daftar tanpa pembayaran memakai `/admin/undangan/<id>?tab=pembayaran`; halaman detail undangan membuka tab dari `?tab=` (nilai tidak dikenal → Konten).

## 8. Halaman / UI
- Judul *"Ringkasan"*, lalu kartu status (4 kolom di desktop, 2×2 di ponsel), kartu pendapatan, *Akan berakhir*, *Belum ada catatan pembayaran* (jika ada), *Draf terbaru*.
- Kartu status: angka besar + label; seluruh kartu adalah tautan, fokus keyboard terlihat.
- Daftar tetap rapi di 375 px tanpa gulir ke samping; tombol Buka/WhatsApp turun ke baris bawah di layar sempit.
- Memuat: kerangka abu-abu. Gagal: `LoadError` dengan tombol Coba lagi.
- Belum ada undangan sama sekali: kartu tetap tampil dengan angka 0, ditambah tombol *"Buat Undangan"*.
- Query `useDashboardSummary`: `staleTime: 0`, `refetchOnWindowFocus: false` (aturan 2).

## 9. Struktur Kode
```
packages/shared/src/
└── types/dashboard.ts       # DashboardSummary & item

apps/api/src/features/dashboard/
├── dashboard.routes.ts  dashboard.controller.ts  dashboard.service.ts  dashboard.repository.ts
├── dashboard.test.ts
└── index.ts

apps/web/src/features/dashboard/
├── api/  queries/ (useDashboardSummary)
├── components/ (DashboardSummaryView, StatusCards, RevenueCard, EndingSoonList, UnpaidList,
│                RecentDraftList, SummarySection, AdminLayout, Sidebar)
├── lib/ (nav.ts, summary-text.ts: waktu relatif, nama bulan, teks pengingat WA)
└── index.ts
```

## 10. Kriteria Penerimaan
- [ ] Jumlah per status sama dengan jumlah baris daftar undangan dengan filter yang sama, dan tidak menghitung undangan demo.
- [ ] Klik kartu status membuka daftar undangan dengan filter status tersebut.
- [ ] Undangan aktif yang berakhir sampai akhir hari ke-7 (WIB) muncul di daftar "Akan berakhir"; hari ke-8, DRAF, dan yang sudah berakhir tidak.
- [ ] Tombol WhatsApp hanya muncul jika nomor customer ada, dan membuka `wa.me` dengan teks pengingat.
- [ ] Undangan pernah aktif tanpa catatan pembayaran muncul di daftarnya; DRAF, yang sudah punya pembayaran, dan demo tidak. Bagian ini hilang jika kosong.
- [ ] Draf terbaru maksimal 5, urut terakhir diubah, dengan tautan ke semua draf.
- [ ] Pendapatan bulan ini sesuai catatan pembayaran bulan berjalan (WIB): pembayaran 1 Des masuk, 30 Nov tidak.
- [ ] Angka diperbarui setiap kali halaman Ringkasan dibuka.
- [ ] Navigasi dan halaman Ringkasan berfungsi di desktop dan ponsel (375 px).

## 11. Pertanyaan Terbuka
- Tidak ada.
