# Kuesioner Fitur 13 — Dashboard Admin

> Spesifikasi [features/13-dashboard-admin.md](features/13-dashboard-admin.md) sudah menjelaskan isi halaman
> ringkasan, aturan hitung, layout, dan API. Saat dicocokkan dengan kode fitur 01–12, layout dan navigasi ternyata
> **sudah dibangun** (dipakai sejak fitur 01), sehingga sisa pekerjaannya adalah halaman `/admin` dan endpoint
> ringkasannya. Ada beberapa hal yang belum rinci (batas "7 hari", urutan draf, isi baris, batas jumlah) atau bisa
> ditambah dengan murah (pengingat WA, undangan tanpa catatan pembayaran). Setiap pertanyaan disertai
> **rekomendasi**; cukup tulis *"setuju"* jika sependapat. Setelah kuesioner ini dijawab, spesifikasi 13 diperbarui
> lalu pembangunan dimulai.

---

## Kondisi Sekarang

| Bagian | Rencana di dokumen | Kondisi di kode |
|---|---|---|
| Layout admin (sidebar desktop, drawer ponsel, header nama + Keluar) | §6 | **Sudah ada**: `AdminLayout`, `Sidebar`, `lib/nav.ts` (+ test) di `apps/web/src/features/dashboard/` |
| Menu Ringkasan … Akun | §6 | **Sudah ada**, sesuai tabel §6. Tidak ada menu Pembayaran (fitur 12 A2) |
| `AdminGuard` untuk semua `/admin/*` | §6 | **Sudah ada** di `app/admin/(protected)/layout.tsx` |
| Halaman `/admin` | §4 | **Placeholder**: teks "Dashboard akan dibangun di fitur 13" |
| Status efektif | Aturan 2 | **Sudah ada**: `getEffectiveStatus` (`@come/shared`) dan `statusWhere()` di `invitation.service.ts` (filter status yang dihitung PostgreSQL). Belum diekspor dari fitur invitation |
| Kartu status → daftar terfilter | Kriteria | **Sudah bisa**: `/admin/undangan?status=AKTIF` dibaca `InvitationTable` |
| Pendapatan bulan ini | Aturan 5 | **Sudah ada** `paymentService.revenueOfMonth(year, month)` (demo tidak dihitung, sudah diuji) |
| Endpoint `GET /api/admin/dashboard/summary` | §7 | **Belum ada**. Folder `apps/api/src/features/dashboard/` belum ada |
| Data pengingat customer | User story 2 | `customer_name` dan `customer_phone` (sudah dinormalisasi `628…`) ada di `invitations` |
| Judul undangan draf | — | `title` bisa kosong pada draf; daftar & detail menampilkan *"Belum ada judul"* |

---

## A. Lingkup & Tahap

### A1. Pembagian tahap
Layout dan navigasi sudah selesai, jadi pekerjaannya kecil.

**Rekomendasi:** **satu commit** (API + web):
- **API:** fitur `dashboard` (routes, controller, service, repository), memakai `statusWhere` yang diekspor dari
  fitur invitation dan `paymentService.revenueOfMonth`; tipe respons di `@come/shared`; test integrasi.
- **Web:** `useDashboardSummary`, komponen `StatusCards`, `RevenueCard`, `EndingSoonList`, `RecentDraftList`
  (+ C bila disetujui), halaman `/admin` menggantikan placeholder; pembaruan dokumen.
- Layout/sidebar **tidak** diubah, hanya diperiksa ulang di 375 px dan desktop.

Alternatif: dua commit seperti fitur 12 (13a API, 13b web).

**Jawaban:** setuju


---

## B. Aturan Hitung & Isi Daftar

### B1. Jumlah per status
**Rekomendasi:**
- Empat kartu (Draf, Aktif, Nonaktif, Berakhir) memakai `statusWhere` yang sama dengan filter daftar undangan,
  sehingga angka di kartu **selalu sama** dengan jumlah baris saat kartu diklik. Demo tidak dihitung.
- Empat `COUNT` dalam satu transaksi dengan satu nilai `now`.
- Tidak ada kartu "Semua"; total cukup terlihat di daftar undangan.

**Jawaban:** setuju


### B2. Batas "akan berakhir dalam 7 hari"
`ends_at` selalu pukul 23:59:59 WIB. Jika batasnya "sekarang + 7×24 jam", undangan yang berakhir tepat 7 hari lagi
tidak muncul, dan isi daftar berubah tergantung jam halaman dibuka.

**Rekomendasi:** pakai **hari kalender WIB**: status efektif AKTIF dan `ends_at` dari sekarang sampai **akhir hari
ke-7** dari hari ini. Contoh hari ini Kamis 10 Des → tampil yang berakhir 10–17 Des. Urutan `ends_at` terdekat, lalu
judul. Keterangan sisa waktu: *"hari ini"*, *"besok"*, *"3 hari lagi"*, … *"7 hari lagi"*.

Undangan yang **baru saja** berakhir tidak ditampilkan di daftar ini (sudah masuk kartu Berakhir).

**Jawaban:** setuju


### B3. Isi baris "Akan berakhir" dan pengingat customer
User story: *"agar bisa mengingatkan customer"*. Nomor WA customer sudah tersimpan.

**Rekomendasi:** setiap baris berisi judul (atau *"Belum ada judul"*), slug, nama pemesan, *"Berakhir Kam, 17 Des
2026 · 7 hari lagi"*, tombol **Buka** (detail undangan), dan tombol **WhatsApp** jika `customer_phone` terisi. Tombol
WhatsApp membuka `wa.me/<nomor>` di tab baru dengan teks awal yang masih bisa diubah admin sebelum dikirim:

> Halo {nama pemesan}, undangan "{judul}" akan berakhir pada {Kamis, 17 Desember 2026}. Jika ingin memperpanjang,
> silakan balas pesan ini.

Tanpa nama pemesan, sapaan menjadi *"Halo,"*. Tidak ada catatan "sudah diingatkan".

Alternatif: hanya tombol Buka, sesuai spesifikasi saat ini.

**Jawaban:** setuju


### B4. Jumlah baris "Akan berakhir"
Spesifikasi tidak membatasi, dan daftar undangan tidak bisa difilter per tanggal berakhir.

**Rekomendasi:** tampilkan **semua** (dalam seminggu jumlahnya wajar kecil), dengan batas pengaman **50** baris. Jika
lebih, tampil *"dan N undangan lainnya"* tanpa tautan. Daftar kosong: *"Tidak ada undangan yang berakhir dalam 7 hari."*

**Jawaban:** setuju


### B5. "Draf terbaru": urutan dan keterangan waktu
Aturan 4 mengurutkan dari **terakhir diubah**, tetapi mockup menulis *"dibuat 3 hari lalu"*.

**Rekomendasi:**
- Urutan `updated_at` terbaru (draf yang sedang dikerjakan ada di atas), maksimal 5.
- Baris: judul (atau *"Belum ada judul"*), nama pemesan, *"diubah 3 hari lalu"*, tombol **Buka**.
- Waktu relatif dihitung per hari kalender WIB: *"hari ini"*, *"kemarin"*, *"N hari lalu"*; lebih dari 30 hari →
  tanggal (*"Sen, 2 Nov 2026"*).
- Di bawah daftar: tautan *"Lihat semua draf (N)"* → `/admin/undangan?status=DRAF` (N dari kartu Draf).
- Kosong: *"Tidak ada draf."*

**Jawaban:** setuju


### B6. Pendapatan bulan ini
**Rekomendasi:**
- Bulan berjalan menurut **Asia/Jakarta** dihitung di server, lalu `revenueOfMonth(year, month)`.
- Tampil *"Pendapatan Desember 2026 · Rp1.350.000 (9 pembayaran)"*; jika kosong *"Rp0 (belum ada pembayaran)"*.
- Kartu **tidak** bisa diklik (tidak ada halaman rekap, fitur 12 A2) dan tanpa perbandingan bulan lalu (laporan
  lanjutan di luar lingkup).

**Jawaban:** setuju


---

## C. Tambahan: Undangan Tanpa Catatan Pembayaran

### C1. Daftar "Belum ada catatan pembayaran"
Tujuan dashboard menyebut *"undangan yang perlu perhatian"*. Fitur 12 (C1, C2) sudah menandai undangan yang
**pernah diaktifkan** tetapi belum punya catatan pembayaran, hanya di header detail; daftar undangan tidak punya filter
untuk itu, sehingga admin harus membuka satu per satu.

**Rekomendasi:** tambah satu daftar kecil di dashboard dengan aturan yang sama dengan fitur 12 C1: `activated_at`
terisi (AKTIF, NONAKTIF, BERAKHIR), bukan demo, nol catatan pembayaran. Maksimal 5, urut `activated_at` terbaru;
judul memuat jumlah totalnya (*"Belum ada catatan pembayaran (3)"*). Baris: judul, nama pemesan, status, tombol
**Buka** yang langsung membuka tab Pembayaran. Jika kosong, bagian ini **disembunyikan**.

Alternatif: tidak ditambah (sesuai spesifikasi saat ini).

**Jawaban:** setuju


---

## D. Tampilan & API

### D1. Susunan halaman
**Rekomendasi:**
- Judul *"Ringkasan"*, lalu kartu status (4 kolom di desktop, 2×2 di ponsel), kartu pendapatan, *Akan berakhir*,
  *Belum ada catatan pembayaran* (jika C1 disetujui), *Draf terbaru*.
- Daftar memakai kartu/baris yang tetap rapi di 375 px (tanpa gulir ke samping); tombol Buka/WhatsApp turun ke baris
  bawah di layar sempit.
- Kartu status menampilkan angka besar + label, seluruh kartu bisa diklik (link), fokus keyboard terlihat.
- Saat memuat: kerangka abu-abu; gagal: `LoadError` dengan tombol Coba lagi (seperti halaman lain).
- Belum ada undangan sama sekali: kartu tetap tampil dengan angka 0, plus tombol *"Buat Undangan"*.

**Jawaban:** setuju


### D2. Kapan angka dimuat
Aturan 6: diambil saat halaman dibuka. Default query web `staleTime` 30 detik, jadi kembali ke Ringkasan setelah
mengaktifkan undangan bisa menampilkan angka lama.

**Rekomendasi:** `staleTime: 0` dan dimuat ulang **setiap kali halaman dibuka**, tanpa muat ulang saat jendela kembali
difokuskan dan tanpa polling. Selama memuat ulang, angka lama tetap tampil (tidak berkedip).

**Jawaban:** setuju


### D3. Bentuk API
**Rekomendasi:** `GET /api/admin/dashboard/summary` →

```ts
{
  statusCounts: { DRAF: number; AKTIF: number; NONAKTIF: number; BERAKHIR: number };
  revenueThisMonth: { year: number; month: number; amount: number; count: number };
  endingSoon: { items: EndingSoonItem[]; total: number };          // B4: items maks. 50
  recentDrafts: RecentDraftItem[];                                  // maks. 5
  unpaidActivated: { items: UnpaidItem[]; total: number };          // C1, items maks. 5
  today: string;                                                    // YYYY-MM-DD WIB, untuk "N hari lagi/lalu"
}
EndingSoonItem  = { id, title, slug, customerName, customerPhone, endsAt }
RecentDraftItem = { id, title, customerName, updatedAt }
UnpaidItem      = { id, title, customerName, status: EffectiveStatus, activatedAt }
```

- Tipe di `@come/shared/types/dashboard.ts`; `today` dari server agar "sisa hari" tidak bergantung jam perangkat.
- Fitur dashboard memanggil fitur lain hanya lewat `index.ts` (`statusWhere` diekspor dari invitation,
  `paymentService` dari payment).
- Test integrasi: jumlah per status sama dengan `GET /api/admin/invitations?status=…` dan demo tidak dihitung; batas
  7 hari (hari ke-7 masuk, hari ke-8 tidak, BERAKHIR/DRAF tidak); urutan & batas 5 draf; pendapatan bulan berjalan
  WIB (pembayaran 1 Des masuk, 30 Nov tidak); daftar tanpa pembayaran (DRAF tidak masuk, punya pembayaran tidak
  masuk, demo tidak masuk); tanpa login → 401.

**Jawaban:** setuju
