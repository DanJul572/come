# Fitur 09 — RSVP

> Status: Draf v1 · 7 Desember 2026

## 1. Tujuan
Tamu mengonfirmasi kehadiran dari halaman undangan. Customer dan admin melihat rekap kehadiran untuk persiapan acara.

## 2. Ruang Lingkup
**Termasuk:** form RSVP di undangan, aturan pengisian ulang, batas waktu, rekap, daftar respons, unduh CSV.
**Tidak termasuk:** buku ucapan, notifikasi RSVP ke customer, QR check-in.

**Tambahan dari [fitur 08](08-tamu.md)** (keputusan A2 [kuesioner 08](../00-kuesioner-fitur-08.md)), dikerjakan di fitur ini:
- Kolom status RSVP singkat di `GuestManager` dan filter `rsvp` (`all`/`responded`/`none`) di `GET …/guests`.
- Aturan 6 diwujudkan dengan foreign key `rsvps.guest_id → guests ON DELETE SET NULL`. Kriteria "menghapus tamu yang sudah RSVP tetap menyimpan RSVP-nya" diuji di sini.
- Ekspor CSV memakai `toCsv()` dan `escapeCsvCell()` dari `packages/shared/src/guest/csv.ts` (BOM, perlindungan formula Excel).
- `findGuestByCode` (tamu dari `?g=`) sudah ada di `guestService`; endpoint kirim RSVP memakainya untuk mengunci nama.

## 3. User Story
- Sebagai **tamu**, saya ingin mengonfirmasi kehadiran dan jumlah orang yang datang.
- Sebagai **tamu**, saya ingin mengubah jawaban jika rencana saya berubah.
- Sebagai **customer**, saya ingin tahu berapa orang yang akan hadir dan siapa yang belum menjawab.
- Sebagai **customer**, saya ingin mengunduh daftar RSVP untuk persiapan katering.

## 4. Alur
```
Tamu di section RSVP
  ├─ link personal (?g=): nama terkunci; jika sudah pernah RSVP, form terisi jawaban sebelumnya
  │                        dan tombol berubah menjadi "Perbarui Konfirmasi"
  └─ link bebas/tanpa param: nama diisi sendiri
Pilih kehadiran ──▶ (jika Hadir/Ragu) pilih jumlah orang ──▶ Kirim
  ──▶ POST /api/public/invitations/:slug/rsvp
  ──▶ sukses: pesan "Terima kasih atas konfirmasinya"
```

## 5. Aturan Bisnis
1. **Field:**
   - `name`: wajib, 1–100 karakter. Untuk link personal diambil dari data tamu dan diabaikan jika dikirim berbeda.
   - `attendance`: `HADIR` / `TIDAK_HADIR` / `RAGU`.
   - `pax`: `HADIR` dan `RAGU` → 1 sampai `rsvp_max_pax`; `TIDAK_HADIR` → selalu 0.
2. **Pengisian ulang:**
   - Link personal: satu tamu satu RSVP. Pengisian berikutnya **memperbarui** RSVP yang ada.
   - Link bebas atau tanpa parameter: setiap pengisian menjadi **entri baru** dengan tanda "tidak terdaftar".
3. RSVP hanya diterima jika:
   - status efektif undangan **AKTIF**,
   - section `rsvp` aktif,
   - belum melewati `rsvp_deadline` (jika diisi).
   Jika tidak terpenuhi, form diganti teks "Konfirmasi kehadiran sudah ditutup" (API mengembalikan 403 `RSVP_CLOSED`).
   Halaman sudah menerima `rsvp.open` hasil aturan ini dari API publik sejak [fitur 07](07-tampilan-undangan.md) (aturan 12 di sana); fitur ini menambahkan pemeriksaan yang sama di endpoint kirim RSVP.
4. Di mode demo dan preview, form berfungsi normal di layar, tetapi tidak memanggil API (simulasi sukses). Di preview, form terbuka walaupun undangan belum AKTIF (hanya section `rsvp` dan `rsvp_deadline` yang dilihat), agar customer bisa melihat bentuk formnya; di demo selalu terbuka.
5. Rate limit: 10 RSVP per menit per IP.
6. Menghapus tamu tidak menghapus RSVP-nya. RSVP itu berubah menjadi "tidak terdaftar" dengan nama yang tetap tersimpan.
7. Admin dan customer hanya bisa **melihat** RSVP. Admin bisa menghapus RSVP (misalnya spam dari link bebas); customer tidak bisa.

### Rekap
| Angka | Cara hitung |
|---|---|
| Total respons | jumlah baris RSVP |
| Hadir | jumlah respons `HADIR` + total `pax`-nya ("45 respons · 82 orang") |
| Masih ragu | jumlah respons `RAGU` + total `pax`-nya |
| Tidak hadir | jumlah respons `TIDAK_HADIR` |
| Belum merespons | tamu terdaftar yang belum punya RSVP |

### Ekspor CSV
Kolom: `nama, terdaftar (ya/tidak), nomor_hp (jika terdaftar), kehadiran, jumlah_orang, waktu_respons`. Nama file `rsvp-<slug>-<YYYYMMDD>.csv`, berformat UTF-8 dengan BOM agar terbaca benar di Excel.

## 6. Struktur Data
Tabel `rsvps`, serta kolom `rsvp_deadline` dan `rsvp_max_pax` di `invitations`. Lihat [02-model-data.md](../02-model-data.md#29-rsvps).

## 7. API

| Method | Endpoint | Keterangan |
|---|---|---|
| POST | `/api/public/invitations/:slug/rsvp` | `{ guestCode?, name, attendance, pax }` |
| GET | `/api/public/invitations/:slug/rsvp?g=` | RSVP milik tamu terdaftar (untuk mengisi ulang form) |
| GET | `/api/admin/invitations/:id/rsvps` | query: `attendance`, `registered`, `q`, `page` → daftar |
| GET | `/api/admin/invitations/:id/rsvps/summary` | rekap |
| GET | `/api/admin/invitations/:id/rsvps/export.csv` | |
| DELETE | `/api/admin/invitations/:id/rsvps/:rsvpId` | hanya admin |
| GET | `/api/portal/:token/rsvps`, `/rsvps/summary`, `/rsvps/export.csv` | sama seperti admin, tanpa hapus |

## 8. Halaman / UI
- **Halaman undangan**: komponen section `Rsvp` dari template, memakai hook `useRsvpForm` dari `_core` (state, validasi, kirim/simulasi).
- **Tab RSVP (admin) & tab Kehadiran (portal)**: kartu rekap di atas (Hadir, Ragu, Tidak Hadir, Belum Merespons), lalu tabel respons dengan filter dan tombol "Unduh CSV".

## 9. Struktur Kode
```
apps/api/src/features/rsvp/
├── rsvp.public.routes.ts  rsvp.admin.routes.ts  rsvp.portal.routes.ts
├── rsvp.controller.ts  rsvp.service.ts  rsvp.repository.ts  rsvp.export.ts
└── index.ts

apps/web/src/features/rsvp/
├── api/  queries/ (useRsvps, useRsvpSummary, useDeleteRsvp)
├── components/ (RsvpSummaryCards, RsvpTable, ExportButton)
└── index.ts
apps/web/src/templates/_core/hooks/useRsvpForm.ts
```

## 10. Kriteria Penerimaan
- [ ] Tamu dengan link personal mengisi RSVP dua kali → hanya ada satu RSVP dengan jawaban terbaru.
- [ ] Tamu dari link bebas mengisi dua kali → ada dua entri "tidak terdaftar".
- [ ] `pax` di atas `rsvp_max_pax` ditolak; `TIDAK_HADIR` selalu tersimpan dengan pax 0.
- [ ] Setelah `rsvp_deadline`, form tertutup dan API menolak.
- [ ] RSVP di demo/preview tidak tersimpan.
- [ ] Rekap menghitung respons, jumlah orang, dan tamu yang belum merespons dengan benar.
- [ ] CSV terbuka rapi di Excel (karakter Indonesia tidak rusak).
- [ ] Customer tidak bisa menghapus RSVP; admin bisa.

## 11. Pertanyaan Terbuka
- Tidak ada.
