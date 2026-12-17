# Fitur 09 — RSVP

> Status: Draf v2 · 9 Desember 2026
> Keputusan tambahan: [00-kuesioner-fitur-09.md](../00-kuesioner-fitur-09.md)
> Nama folder fitur: `rsvp` (API dan web).

## 1. Tujuan
Tamu mengonfirmasi kehadiran dari halaman undangan. Customer dan admin melihat rekap kehadiran untuk persiapan acara.

## 2. Ruang Lingkup
**Termasuk:** form RSVP di undangan, aturan pengisian ulang, batas waktu, rekap, daftar respons, unduh CSV, hapus RSVP (admin), status RSVP di daftar tamu, tab "RSVP" di dashboard admin.
**Tidak termasuk:** buku ucapan (dibuat terpisah di [fitur 17](17-ucapan.md)), notifikasi RSVP ke customer, QR check-in, CAPTCHA.

### Bagian dari fitur lain yang dipakai atau disiapkan

| Bagian | Fitur | Keterangan |
|---|---|---|
| Skema form `createRsvpSchema`, hook `useRsvpForm`, section `Rsvp` | [03](03-template.md) | Sudah ada; fitur ini menambah isi ulang jawaban, honeypot, dan `canEdit`. |
| `rsvp.open` di API publik | [07](07-tampilan-undangan.md) aturan 12 | Sudah ada; endpoint kirim RSVP memeriksa aturan yang sama (fungsi `isRsvpOpen` kini milik fitur ini). |
| `findGuestByCode`, `toCsv()`, `escapeCsvCell()`, `formatPhone()` | [08](08-tamu.md) | Dipakai ulang. |
| Kolom status RSVP & filter `rsvp` di daftar tamu | [08](08-tamu.md) | Dibangun di fitur ini (keputusan A2 [kuesioner 08](../00-kuesioner-fitur-08.md)). |
| API portal `/api/portal/:token/rsvps` dan tab Kehadiran di `/kelola/[token]` | [11 Portal](11-portal-customer.md) | `rsvp.service.ts` menerima aktor `admin`/`customer` dan memeriksa aturan 7 & 12 di service (sudah diuji). Komponen web menerima `scope` (`admin`/`portal`) dan `canDelete`. Fitur 11 cukup menambah `rsvp.portal.routes.ts` dan memasang `RsvpManager`. |

## 3. User Story
- Sebagai **tamu**, saya ingin mengonfirmasi kehadiran dan jumlah orang yang datang.
- Sebagai **tamu**, saya ingin mengubah jawaban jika rencana saya berubah.
- Sebagai **customer**, saya ingin tahu berapa orang yang akan hadir dan siapa yang belum menjawab.
- Sebagai **customer**, saya ingin mengunduh daftar RSVP untuk persiapan katering.

## 4. Alur
```
Tamu di section RSVP
  ├─ link personal (?g=): nama terkunci; jika sudah pernah RSVP, form terisi jawaban sebelumnya
  │                        (dari field guest.rsvp di API halaman publik) dan tombol menjadi "Perbarui Konfirmasi"
  └─ link bebas (?to=) / tanpa param: nama diisi sendiri
Pilih kehadiran ──▶ (jika Hadir/Ragu) pilih jumlah orang ──▶ Kirim
  ──▶ POST /api/public/invitations/:slug/rsvp
  ──▶ sukses: "Terima kasih atas konfirmasinya"
        ├─ link personal: tombol "Ubah Jawaban" (kembali ke form yang terisi)
        └─ link bebas: tanpa tombol, ditambah "Jika ingin mengubah jawaban, hubungi pengundang."
```

## 5. Aturan Bisnis

### Form & kirim
1. **Field:**
   - `name`: wajib, 1–100 karakter. Untuk link personal diambil dari data tamu; nama yang dikirim diabaikan.
   - `attendance`: `HADIR` / `TIDAK_HADIR` / `RAGU`.
   - `pax`: `HADIR` dan `RAGU` → 1 sampai `rsvp_max_pax`; `TIDAK_HADIR` → selalu 0.
   - Validasi memakai `createRsvpSchema(rsvp_max_pax)` yang sama di browser dan API. Error field dikirim sebagai 422.
2. **Pengisian ulang:**
   - Link personal: satu tamu satu RSVP. Pengisian berikutnya **memperbarui** RSVP yang ada. Disimpan dengan upsert pada indeks unik `guest_id` (`INSERT … ON CONFLICT (guest_id) DO UPDATE`), sehingga dua kiriman bersamaan tetap menghasilkan satu baris dengan jawaban terakhir.
   - Link bebas atau tanpa parameter: setiap pengisian menjadi **entri baru** dengan tanda "tidak terdaftar". Karena itu, setelah sukses tidak ada tombol "Ubah Jawaban"; pesan sukses ditambah *"Jika ingin mengubah jawaban, hubungi pengundang."* `useRsvpForm` memberi flag `canEdit` agar setiap template mengikuti aturan ini.
3. **Kapan RSVP diterima** (`isRsvpOpen`):
   - status efektif undangan **AKTIF**,
   - section `rsvp` aktif,
   - belum melewati `rsvp_deadline` (jika diisi).
   Jika tidak terpenuhi, form diganti teks "Konfirmasi kehadiran sudah ditutup". API halaman publik mengirim `rsvp.open` hasil aturan ini ([07](07-tampilan-undangan.md) aturan 12), dan endpoint kirim memeriksanya lagi.
4. **Respons `POST …/rsvp`:**
   - Slug tidak ada, undangan demo, atau undangan **DRAF** → **404**.
   - Undangan **NONAKTIF/BERAKHIR**, section `rsvp` nonaktif, atau lewat `rsvp_deadline` → **403 `FORBIDDEN`** dengan pesan "Konfirmasi kehadiran sudah ditutup".
   - `guestCode` dikirim tetapi **tidak ditemukan** di undangan itu (misalnya tamu dihapus setelah halaman dibuka) → disimpan sebagai **entri tidak terdaftar** dengan nama yang dikirim, agar jawaban tamu tidak hilang.
   - `guestCode` ditemukan → nama diambil dari data tamu.
   - Sukses → **201** `{ attendance, pax }`.
5. Di mode demo dan preview, form berfungsi normal di layar, tetapi tidak memanggil API (simulasi sukses). Di preview, form terbuka walaupun undangan belum AKTIF (hanya section `rsvp` dan `rsvp_deadline` yang dilihat); di demo selalu terbuka.
6. **Rate limit:** 10 kiriman per menit per **IP + slug** (IPv6 dikelompokkan dengan `ipKeyGenerator`). Pengguna seluler yang berbagi IP (CGNAT) tidak saling menghabiskan kuota undangan lain. Pesan 429: *"Terlalu banyak percobaan. Coba lagi dalam 1 menit."* `TRUST_PROXY` wajib diisi di server produksi ([01-arsitektur](../01-arsitektur.md) §6).
7. **Honeypot:** form punya field tersembunyi `website` (tidak terlihat, tidak bisa di-tab, `autocomplete="off"`). Jika terisi, API membalas sukses tanpa menyimpan.
8. **Jawaban sebelumnya** untuk link personal ikut di respons API halaman publik: `guest: { name, code, rsvp: { attendance, pax } | null }`. Tidak ada endpoint `GET …/rsvp?g=` terpisah: halaman publik dimuat server Next.js dan dilindungi `limit_req` Nginx ([07](07-tampilan-undangan.md) aturan 11), sedangkan endpoint yang dipanggil browser akan butuh limiter sendiri.

### Data
9. Menghapus tamu tidak menghapus RSVP-nya (`rsvps.guest_id → guests ON DELETE SET NULL`). RSVP itu berubah menjadi "tidak terdaftar" dengan nama yang tetap tersimpan.
10. Saat **nama** tamu diubah (`PUT …/guests/:guestId`), `rsvps.name` miliknya ikut diperbarui dalam transaksi yang sama. Daftar, rekap, dan CSV selalu memakai `rsvps.name`.
11. `responded_at` diisi setiap kali tamu mengirim atau memperbarui RSVP. Kolom ini (bukan `updated_at`) menjadi "waktu respons", karena mengganti nama tamu (aturan 10) tidak boleh mengubah waktu respons.

### Akses
12. Admin dan customer hanya bisa **melihat** RSVP. Admin bisa menghapus RSVP (misalnya spam dari link bebas); customer tidak bisa. Customer bisa melihat daftar, rekap, dan CSV saat undangan **AKTIF** maupun **BERAKHIR**; saat DRAF/NONAKTIF portal tertutup ([11](11-portal-customer.md)). Di portal ditampilkan info *"Ada entri yang tidak dikenal? Hubungi admin untuk menghapusnya."*
13. Semua endpoint RSVP admin untuk **undangan demo** mengembalikan 404, dan editor demo tidak punya tab RSVP.

### Daftar respons
14. Filter `attendance`: `all`/`HADIR`/`TIDAK_HADIR`/`RAGU`. Filter `registered`: `all`/`yes`/`no`.
15. `q` minimal 2 karakter, mencari di **nama** (tidak peka huruf besar/kecil) dan **nomor HP** tamu terdaftar (dinormalisasi seperti aturan 21 fitur 08).
16. `pageSize` default 10, maksimal 100. Urutan: **jawaban terbaru di atas** (`responded_at DESC`, lalu `id`).
17. Setiap baris: nama (dengan keterangan "Tidak terdaftar" bila bukan tamu terdaftar), nomor HP (jika terdaftar), kehadiran dan jumlah orang (badge "Hadir · 2"), waktu respons, dan tombol Hapus (admin saja, konfirmasi menyebut nama). Di bawah 1024 px tabel berganti menjadi kartu yang dimuat otomatis saat digulir, dengan penanda jumlah, tombol cadangan "Muat lebih banyak", dan tombol ↑; mulai 1024 px tabel dengan pagination bersama (Baris 10/20/50/100, default 10). Semuanya sama seperti daftar tamu ([08](08-tamu.md) §8).

### Rekap
| Angka | Cara hitung | Tampilan |
|---|---|---|
| Total respons | jumlah baris RSVP | baris kecil di atas kartu |
| Hadir | jumlah respons `HADIR` + total `pax`-nya | kartu "45 respons · 82 orang" |
| Masih ragu | jumlah respons `RAGU` + total `pax`-nya | kartu "6 respons · 9 orang" |
| Tidak hadir | jumlah respons `TIDAK_HADIR` | kartu "12 respons" |
| Belum merespons | tamu terdaftar yang belum punya RSVP | kartu "38 dari 101 tamu" |

Rekap selalu menghitung semua RSVP undangan, bukan hasil filter.

### Status RSVP di daftar tamu
18. Setiap item `GET …/guests` mendapat `rsvp: { attendance, pax, respondedAt } | null`. Filter `rsvp`: `all`/`responded`/`none`.
19. Status RSVP tampil di bawah status kirim (satu kolom "Status" di tabel, agar tabel tetap muat di 1024 px; juga di kartu ponsel): badge "Hadir · 2", "Ragu · 1", "Tidak Hadir", atau "Belum RSVP". Penghitung "Total X tamu · Y sudah dikirim" tidak berubah.

### Ekspor CSV
20. Header: `nama,terdaftar,nomor_hp,kehadiran,jumlah_orang,waktu_respons`.
    - `terdaftar`: `ya`/`tidak`.
    - `nomor_hp`: format `formatPhone()` (`0812-3456-7890`) agar Excel membacanya sebagai teks, bukan `6,28123E+12`; kosong untuk tamu tidak terdaftar.
    - `kehadiran`: label (`Hadir`, `Tidak Hadir`, `Masih Ragu`).
    - `waktu_respons`: `responded_at` dalam WIB, format `YYYY-MM-DD HH:mm`.
21. Ekspor berisi **semua** RSVP undangan (tidak mengikuti filter di layar), urutan sama dengan daftar.
22. Nama file `rsvp-<slug>-<YYYYMMDD>.csv` (tanggal WIB). Dibuat dengan `toCsv()`: UTF-8 dengan BOM, pemisah **koma**, perlindungan formula Excel (aturan 19 fitur 08). Jika di Excel customer file terbuka sebagai satu kolom, unduhan RSVP dan unduhan baris gagal fitur 08 diganti bersama ke `;` di commit terpisah.

## 6. Struktur Data
Tabel `rsvps` (dengan `responded_at`), serta kolom `rsvp_deadline` dan `rsvp_max_pax` di `invitations`. Lihat [02-model-data.md](../02-model-data.md#29-rsvps).

## 7. API

| Method | Endpoint | Keterangan |
|---|---|---|
| POST | `/api/public/invitations/:slug/rsvp` | `{ guestCode?, name, attendance, pax, website? }` → 201 `{ attendance, pax }` (aturan 4, 6, 7) |
| GET | `/api/admin/invitations/:id/rsvps` | query: `attendance`, `registered`, `q`, `page`, `pageSize` → `{ items, total, page, pageSize }`. Setiap item: `id, name, registered, phone, phoneDisplay, attendance, pax, respondedAt` |
| GET | `/api/admin/invitations/:id/rsvps/summary` | `{ total, hadir: { responses, pax }, ragu: { responses, pax }, tidakHadir: { responses }, guests: { total, notResponded } }` |
| GET | `/api/admin/invitations/:id/rsvps/export.csv` | aturan 20–22 |
| DELETE | `/api/admin/invitations/:id/rsvps/:rsvpId` | 204; hanya admin |
| GET | `/api/portal/:token/rsvps`, `/rsvps/summary`, `/rsvps/export.csv` | sama seperti admin, tanpa hapus (dipasang [fitur 11](11-portal-customer.md)) |

Jawaban sebelumnya tamu terdaftar ada di `guest.rsvp` pada `GET /api/public/invitations/:slug?g=` (aturan 8).

## 8. Halaman / UI
- **Halaman undangan**: komponen section `Rsvp` dari template, memakai hook `useRsvpForm` (state, validasi, isi ulang, kirim/simulasi, `canEdit`, `submitLabel`) dan komponen `RsvpHoneypot` dari `_core`.
- **Tab RSVP (admin)**, urutan tab **Konten · Pengaturan · Tamu · RSVP · Akses Customer**, dan nanti **tab Kehadiran (portal)**: komponen `RsvpManager` berisi baris total respons, 4 kartu rekap (Hadir, Masih Ragu, Tidak Hadir, Belum Merespons), tombol "Unduh CSV", cari, filter kehadiran & terdaftar, lalu tabel (≥ 1024 px) atau kartu (< 1024 px).
- **Tab Tamu**: kolom & filter RSVP (aturan 18–19).

## 9. Struktur Kode
```
packages/shared/src/rsvp/constants.ts      # batas, pesan, nama field honeypot
packages/shared/src/schemas/rsvp.ts        # createRsvpSchema (form & API), listRsvpsQuerySchema
packages/shared/src/types/rsvp.ts          # RsvpItem, RsvpListPage, RsvpSummary, GuestRsvp

apps/api/src/features/rsvp/
├── rsvp.public.routes.ts  rsvp.admin.routes.ts   # rsvp.portal.routes.ts menyusul di fitur 11
├── rsvp.controller.ts  rsvp.service.ts  rsvp.repository.ts
├── rsvp.rules.ts        # isRsvpOpen (dipakai juga API halaman publik)
├── rsvp.export.ts       # baris & nama file CSV
├── rsvp.rateLimit.ts
└── index.ts

apps/web/src/features/rsvp/
├── api/  queries/ (useRsvps, useRsvpsInfinite, useRsvpSummary, useDeleteRsvp)
├── components/ (RsvpManager, RsvpSummaryCards, RsvpTable, RsvpCardList, DeleteRsvpDialog, AttendanceBadge)
└── index.ts
apps/web/src/templates/_core/hooks/useRsvpForm.ts
apps/web/src/templates/_core/components/RsvpHoneypot.tsx
```

## 10. Kriteria Penerimaan
- [ ] Tamu dengan link personal mengisi RSVP dua kali (juga bersamaan) → hanya ada satu RSVP dengan jawaban terbaru.
- [ ] Tamu dari link bebas mengisi dua kali → ada dua entri "tidak terdaftar", dan tidak ada tombol "Ubah Jawaban".
- [ ] Link personal yang sudah RSVP membuka form berisi jawaban sebelumnya dengan tombol "Perbarui Konfirmasi".
- [ ] `pax` di atas `rsvp_max_pax` ditolak; `TIDAK_HADIR` selalu tersimpan dengan pax 0.
- [ ] Setelah `rsvp_deadline`, form tertutup dan API menolak (403); DRAF 404.
- [ ] `guestCode` yang tidak ditemukan tersimpan sebagai entri tidak terdaftar; honeypot terisi tidak tersimpan.
- [ ] Kiriman ke-11 dalam satu menit dari IP yang sama ke undangan yang sama ditolak (429).
- [ ] RSVP di demo/preview tidak tersimpan.
- [ ] Rekap menghitung respons, jumlah orang, dan tamu yang belum merespons dengan benar.
- [ ] CSV terbuka rapi di Excel (karakter Indonesia tidak rusak, nomor HP tidak berubah menjadi angka).
- [ ] Customer tidak bisa menghapus RSVP; admin bisa (diuji di service; route portal di fitur 11).
- [ ] Menghapus tamu yang sudah RSVP tetap menyimpan RSVP-nya; mengubah nama tamu ikut mengubah nama di RSVP.
- [ ] Endpoint RSVP undangan demo mengembalikan 404.

## 11. Pertanyaan Terbuka
- Tidak ada.
