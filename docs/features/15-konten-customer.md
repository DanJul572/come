# Fitur 15 — Konten Undangan oleh Customer (Portal)

> Status: Draf v1 · 11 Desember 2026 · **belum dibangun**
> Keputusan: [00-kuesioner-fitur-14.md](../00-kuesioner-fitur-14.md) (A1 tahap 2, B1–B4)
> Mengubah prinsip 1 di [00-overview.md](../00-overview.md): konten tidak lagi hanya dikerjakan admin.

## 1. Tujuan
Customer bisa mengisi dan merevisi konten undangannya sendiri dari portal (`/kelola/<token>`), dengan form yang
sama dengan admin. Ini syarat pemesanan online ([16](16-pemesanan-online.md)), dan juga mengurangi permintaan revisi
kecil ke admin untuk undangan buatan admin.

## 2. Ruang Lingkup
**Termasuk:** tab **Konten** di portal (semua section, toggle section), upload gambar dari portal, tab
**Pengaturan** terbatas (slug saat DRAF, musik, RSVP), penyesuaian ponsel untuk `ContentEditor`.

**Tidak termasuk:** ganti template, tanggal berakhir, status, data pemesan, pembayaran (tetap admin). Mode
persiapan untuk undangan DRAF dan tombol **Terbitkan** ada di fitur [16](16-pemesanan-online.md).

## 3. User Story
- Sebagai **customer**, saya ingin memperbaiki salah ketik atau mengganti foto tanpa menunggu admin.
- Sebagai **customer** yang membeli online, saya ingin mengisi seluruh isi undangan sendiri dari ponsel.
- Sebagai **admin**, saya ingin tetap bisa mengedit undangan customer tanpa menimpa perubahan mereka diam-diam.

## 4. Alur
```
Portal ──▶ tab Konten ──▶ accordion section ──▶ ubah isian / upload foto ──▶ Simpan (menempel di bawah)
                                  │
                                  └── PUT /api/portal/:token/content { content, updatedAt }
                                        ├─ 200 ──▶ tersimpan
                                        ├─ 409 EDIT_CONFLICT ──▶ "Undangan baru saja diubah. Muat ulang."
                                        └─ 422 ──▶ isian yang salah ditandai per section
```

## 5. Aturan Bisnis
1. Tab Konten tersedia untuk **semua** undangan yang punya portal (buatan admin maupun online).
2. Hak akses mengikuti status ([11](11-portal-customer.md) aturan 9): AKTIF = ubah; BERAKHIR = hanya baca;
   DRAF berbayar (mode persiapan, fitur 16) = ubah; DRAF lain dan NONAKTIF = portal tertutup.
3. Validasi sama dengan admin: undangan AKTIF tidak boleh disimpan dengan isian wajib kosong di section aktif
   ([04](04-undangan.md)); undangan DRAF boleh disimpan belum lengkap.
4. Penguncian optimistik memakai `updated_at` yang sudah ada: simpanan customer dan admin saling mendeteksi bentrok
   (409 `EDIT_CONFLICT`). Simpanan customer mengisi `updated_by = null` dan kolom baru `updated_via = PORTAL`;
   admin melihat *"Diubah oleh customer"*.
5. **Yang boleh diubah customer** (tab Pengaturan portal): slug (hanya DRAF, saran dari judul + cek ketersediaan),
   musik (dropdown koleksi aktif + on/off), batas waktu RSVP (≤ `ends_at`) dan maks. orang per RSVP.
   Template, `ends_at`, status, data pemesan **tidak**.
6. **Upload gambar**: `POST /api/portal/:token/media`, pemrosesan sama dengan admin ([05](05-media.md)): WebP,
   OG untuk foto cover, batas ukuran sama. Rate limit per undangan + IP. **Kuota 100 media per undangan** (termasuk
   media yatim yang belum dibersihkan); lewat kuota → 422 *"Batas 100 foto tercapai. Hapus foto yang tidak dipakai
   lalu tunggu pembersihan harian, atau hubungi admin."*
7. Media dari portal: `uploaded_by = null`, `uploaded_via = PORTAL`. Pembersihan yatim harian berlaku sama.
8. Response portal tidak pernah membawa data admin (`updated_by` nama admin, pembayaran, harga).

## 6. Struktur Data
- `invitations.updated_via` enum `ADMIN`/`PORTAL` (default `ADMIN`).
- `media.uploaded_via` enum `ADMIN`/`PORTAL` (default `ADMIN`).

## 7. API (portal, di bawah `requirePortal`)

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/api/portal/:token/content` | `{ categoryCode, templateSlug, content, updatedAt, readOnly }` + URL gambar |
| PUT | `/api/portal/:token/content` | `{ content, updatedAt }` |
| GET | `/api/portal/:token/settings` | `{ slug, slugLocked, musicId, musicEnabled, rsvpDeadline, rsvpMaxPax, endsAt, updatedAt }` |
| PUT | `/api/portal/:token/settings` | field aturan 5 + `updatedAt` |
| GET | `/api/portal/:token/check-slug?slug=` | sama dengan versi admin |
| GET | `/api/portal/:token/music` | daftar musik aktif (judul + URL untuk pratinjau) |
| POST | `/api/portal/:token/media` | multipart `file` → `{ mediaId, url }` |

Service `invitationService.saveContent/updateSettings` menerima aktor `{ kind: "admin", adminId } |
{ kind: "customer" }` seperti fitur 08–10.

## 8. Halaman / UI
- Portal mendapat tab **Konten** dan **Pengaturan**. Navigasi bawah ponsel menjadi: Konten · Tamu · Pesan WA ·
  Kehadiran · menu ⋯ (Pengaturan, Lihat Undangan, Keluar).
- `ContentEditor` dipakai ulang dengan `scope` portal (endpoint & upload berbeda). Penyesuaian ponsel: accordion
  satu kolom, tombol Simpan/Batalkan menempel di bawah di atas navigasi tab, kolom isian 16 px, dialog dari bawah.
- Peringatan keluar halaman saat ada perubahan (`useBeforeUnload`), tanda ● di tab.
- Admin: header detail menampilkan *"Terakhir diubah customer, 11 Des 14.20"* jika `updated_via = PORTAL`.

## 9. Struktur Kode (rencana)
```
apps/api/src/features/invitation/invitation.portal.routes.ts   # content, settings, check-slug
apps/api/src/features/media/media.portal.routes.ts             # upload portal + kuota
apps/api/src/features/music/music.portal.routes.ts             # daftar musik aktif
apps/web/src/features/customer-portal/components/ (PortalContentTab, PortalSettingsTab)
apps/web/src/features/invitation/components/editor/*           # + scope portal
apps/web/src/features/media/*                                  # + target upload portal
```

## 10. Kriteria Penerimaan
- [ ] Customer undangan AKTIF bisa mengubah konten dan foto dari ponsel 375 px; perubahan langsung tampil di undangan.
- [ ] Undangan BERAKHIR: Konten hanya bisa dilihat; API menolak simpan.
- [ ] Simpanan customer dan admin yang bersamaan menghasilkan 409 untuk yang kedua.
- [ ] Upload lewat portal ditolak setelah 100 media.
- [ ] Customer tidak bisa mengubah template, tanggal berakhir, status, atau slug setelah pernah aktif.
- [ ] Response portal tidak memuat data admin, harga, atau pembayaran.

## 11. Pertanyaan Terbuka
- Tidak ada.
