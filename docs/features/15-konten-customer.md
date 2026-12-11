# Fitur 15 — Konten Undangan oleh Customer (Portal)

> Status: v2 · 11 Desember 2026 · **dibangun** (mode persiapan DRAF dibangun di fitur 16)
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
   DRAF berbayar (mode persiapan, fitur 16) = ubah; DRAF lain dan NONAKTIF = portal tertutup. Aturan ini ada di
   satu tempat, `getPortalAccessLevel()` (`@come/shared`, `portal/access.ts`), dipakai konten, pengaturan, dan
   upload; fitur 16 cukup mengubah fungsi itu.
3. Validasi sama dengan admin: undangan AKTIF tidak boleh disimpan dengan isian wajib kosong di section aktif
   ([04](04-undangan.md)); undangan DRAF boleh disimpan belum lengkap.
4. Penguncian optimistik memakai `updated_at` yang sudah ada: simpanan customer dan admin saling mendeteksi bentrok
   (409 `EDIT_CONFLICT`). Simpanan customer mengisi `updated_by = null` dan kolom baru `updated_via = PORTAL`;
   simpanan admin mengembalikannya ke `ADMIN`. Admin melihat *"Terakhir diubah customer, <waktu>"* di header detail.
   Pesan bentrok untuk customer: *"Undangan baru saja diubah. Muat ulang untuk melihat perubahan terbaru."*; untuk
   admin: *"Undangan sudah diubah oleh admin lain atau customer. …"*.
5. **Yang boleh diubah customer** (tab Pengaturan portal): slug (hanya DRAF, saran dari judul + cek ketersediaan),
   musik (dropdown koleksi aktif + musik yang sedang dipakai walau sudah nonaktif, + on/off), batas waktu RSVP
   (≤ `ends_at` yang diatur admin) dan maks. orang per RSVP. Template, `ends_at`, status, data pemesan **tidak**.
   Karena portal saat ini hanya terbuka untuk undangan yang pernah aktif, slug di portal selalu terkunci sampai
   fitur 16.
6. **Upload gambar**: `POST /api/portal/:token/media`, pemrosesan sama dengan admin ([05](05-media.md)): WebP,
   OG untuk foto cover, batas ukuran sama. Rate limit 60 upload/menit **per undangan** (semua perangkat customer
   berbagi batas). **Kuota 100 media per undangan** (termasuk media yatim yang belum dibersihkan dan upload admin);
   lewat kuota → 422 *"Batas 100 foto tercapai. Hapus foto yang tidak dipakai lalu tunggu pembersihan harian, atau
   hubungi admin."* Hitungan tidak dikunci: dua upload bersamaan bisa melewati 100 satu foto, dapat diterima.
   Field `invitationId` tidak dikirim; endpoint selalu memakai undangan milik portal.
7. Media dari portal: `uploaded_by = null`, `uploaded_via = PORTAL`. Pembersihan yatim harian berlaku sama.
8. Response portal tidak pernah membawa data admin (`updated_by` nama admin, pembayaran, harga).

## 6. Struktur Data
- Enum database `edit_channel` (`ADMIN`, `PORTAL`), migrasi `20261211100000_customer_content`.
- `invitations.updated_via` (default `ADMIN`), juga dikirim di `InvitationDetail.updatedVia` untuk admin.
- `media.uploaded_via` (default `ADMIN`).

## 7. API (portal, di bawah `requirePortal`)

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/api/portal/:token/content` | `{ categoryCode, templateSlug, content, effectiveStatus, readOnly, updatedAt }` |
| PUT | `/api/portal/:token/content` | `{ content, updatedAt }` |
| GET | `/api/portal/:token/settings` | `{ title, slug, slugLocked, endsAt, rsvpDeadline, rsvpMaxPax, musicId, musicEnabled, readOnly, updatedAt }` |
| PUT | `/api/portal/:token/settings` | field aturan 5 + `updatedAt` |
| GET | `/api/portal/:token/check-slug?slug=` | sama dengan versi admin |
| GET | `/api/portal/:token/music` | `[{ id, title, url, isActive }]`: musik aktif + musik undangan ini (tanpa jumlah pemakaian) |
| POST | `/api/portal/:token/media` | multipart `file` (+ `og`) → `{ id, url, ogUrl, width, height }` |

Kesalahan: 403 `FORBIDDEN` *"Undangan sudah berakhir. Isi undangan hanya bisa dilihat."* untuk menyimpan/upload
saat BERAKHIR; 403 `PORTAL_CLOSED` saat DRAF/NONAKTIF; 409 `EDIT_CONFLICT`; 422 `VALIDATION_ERROR`.

Service: `invitationService.saveContent` menerima aktor `InvitationActor` (`{ kind: "admin", adminId } |
{ kind: "customer" }`); bagian customer lewat `getPortalContent`, `savePortalContent`, `getPortalSettings`,
`updatePortalSettings`, `checkPortalSlug`. `mediaService.upload` menerima `uploader` dengan bentuk yang sama.
Skema PUT pengaturan: `updatePortalSettingsSchema` di `@come/shared`.

## 8. Halaman / UI
- Navigasi tab portal: **Konten** · Tamu · Pesan WA · Kehadiran (di bawah layar pada ponsel, di atas dari 768 px).
  **Pengaturan** dibuka dari menu ⋯ di header (bersama Lihat Undangan dan Keluar), jadi bilah bawah tetap 4 tombol
  besar. Default `?tab=konten`; `?tab=pengaturan` juga diterima.
- Inti editor admin dipisah menjadi `ContentEditorCore` (sumber data, fungsi simpan, dan target upload sebagai
  parameter); admin tetap memakai `ContentEditor`. Di portal: bilah Simpan/Batalkan menempel di atas navigasi tab
  (`bottom-[var(--portal-bottom)]`), tombol selebar layar di ponsel, kolom isian 16 px (sudah dari komponen `Input`).
- BERAKHIR: semua section tetap bisa dibuka dan dibaca, isian dan switch section nonaktif (`fieldset disabled`),
  tanpa bilah Simpan.
- Konten dan Pengaturan dimuat saat pertama dibuka lalu tetap terpasang (tersembunyi) agar perubahan tidak hilang
  saat pindah tab. Peringatan keluar halaman dan konfirmasi Keluar berlaku untuk Konten, Pengaturan, dan Pesan WA;
  tanda ● di tab Konten dan di menu Pengaturan.
- Admin: header detail menampilkan *"Terakhir diubah customer, <tanggal jam>"* jika `updated_via = PORTAL`.

## 9. Struktur Kode
```
packages/shared/src/portal/access.ts                 # getPortalAccessLevel (aturan 2)
packages/shared/src/portal/constants.ts              # kuota, pesan read-only & bentrok
packages/shared/src/schemas/invitation.ts            # updatePortalSettingsSchema
packages/shared/src/types/portal.ts                  # PortalContent, PortalSettings, PortalMusicOption
apps/api/src/features/invitation/invitation.portal.routes.ts   # content, settings, check-slug
apps/api/src/features/invitation/invitation.portal.test.ts     # test fitur 15 (API)
apps/api/src/features/media/media.routes.ts          # + createMediaPortalRouter (kuota di media.service.ts)
apps/api/src/features/media/media.rateLimit.ts       # + createPortalUploadRateLimiter
apps/api/src/features/music/music.routes.ts          # + createMusicPortalRouter
apps/web/src/features/customer-portal/components/    # PortalContentTab, PortalSettingsTab
apps/web/src/features/customer-portal/queries/usePortalContent.ts
apps/web/src/features/invitation/components/editor/ContentEditor.tsx   # ContentEditorCore
apps/web/src/features/media/                         # target upload admin | portal
```

## 10. Kriteria Penerimaan
- [ ] Customer undangan AKTIF bisa mengubah konten dan foto dari ponsel 375 px; perubahan langsung tampil di undangan.
- [x] Undangan BERAKHIR: Konten hanya bisa dilihat; API menolak simpan (test API).
- [x] Simpanan customer dan admin yang bersamaan menghasilkan 409 untuk yang kedua (test API).
- [x] Upload lewat portal ditolak setelah 100 media (test API).
- [x] Customer tidak bisa mengubah template, tanggal berakhir, status, atau slug setelah pernah aktif (test API).
- [x] Response portal tidak memuat data admin, harga, atau pembayaran (test API).

## 11. Pertanyaan Terbuka
- Tidak ada.
