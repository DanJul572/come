# Fitur 11 — Portal Customer

> Status: Draf v2 · 10 Desember 2026
> Keputusan tambahan: [00-kuesioner-fitur-11.md](../00-kuesioner-fitur-11.md)
> Nama folder fitur: `customer-portal` (API dan web).

## 1. Tujuan
Memberi customer satu halaman kelola (`/kelola/<token>`) yang dilindungi PIN, untuk mengelola tamu, mengedit pesan WhatsApp, mengirim undangan, dan melihat rekap kehadiran, tanpa perlu membuat akun. Customer hampir selalu membuka halaman ini dari **ponsel**, jadi tampilannya dirancang mulai dari layar 375 px.

## 2. Ruang Lingkup
**Termasuk:** login dengan PIN, penguncian setelah salah PIN, session portal, tampilan sesuai status undangan, tampilan ponsel, pengelolaan akses oleh admin (lihat/buat ulang PIN).

**Sudah dibangun di fitur 04** (bagian dari alur aktivasi): pembuatan `portal_token` dan PIN, enkripsi PIN (`crypto.ts`, env `APP_KEY`), endpoint `GET /api/admin/invitations/:id/portal`, dan tab "Akses Customer" versi sederhana.

**Sudah disiapkan di fitur 08, 09, 10:** `guestService`, `rsvpService`, `whatsappService` menerima aktor `{ kind: "customer" }` dan menerapkan aturan status (diuji di service). Komponen `GuestManager`, `RsvpManager`, `WaMessageEditor`, `PublicLinkTools` menerima `scope` portal dan `readOnly`. Fitur ini memasang route portalnya dan komponennya.

**Tidak termasuk:** akun customer, lupa PIN mandiri (customer menghubungi admin), ganti link kelola.

**Diperluas oleh fitur lanjutan (rencana):**
- [15](15-konten-customer.md): tab **Konten** dan **Pengaturan** (customer mengisi/merevisi konten, upload foto, slug saat DRAF, musik, RSVP).
- [16](16-pemesanan-online.md): link kelola + PIN untuk undangan yang dibeli online dibuat **saat pembayaran lunas** (bukan saat aktivasi admin) dan ditampilkan di halaman pesanan; portal undangan DRAF yang sudah punya link kelola dibuka dalam **mode persiapan** dengan tombol **Terbitkan**.

## 3. User Story
- Sebagai **customer**, saya ingin membuka halaman kelola dari link yang dikirim admin, cukup dengan memasukkan PIN.
- Sebagai **customer**, saya ingin tetap masuk di ponsel yang sama tanpa mengetik PIN berulang kali.
- Sebagai **customer**, saya ingin mengirim undangan ke tamu satu per satu dari ponsel dengan cepat.
- Sebagai **admin**, saya ingin melihat PIN customer dan membuat PIN baru jika customer lupa atau link tersebar.

## 4. Alur

### 4.1 Pembuatan akses
```
Aktivasi pertama undangan (fitur 04)
   ──▶ portal_token = 24 karakter acak
   ──▶ PIN = 6 digit acak ──▶ disimpan terenkripsi
   ──▶ admin menyalin "link kelola + PIN" lalu mengirimkannya ke customer (di luar aplikasi)
```

### 4.2 Masuk ke portal
```
Buka /kelola/<token> ──▶ GET /api/portal/:token
   ├─ 404 token tidak ada ──▶ halaman tidak ditemukan
   ├─ 403 PORTAL_CLOSED (DRAF / NONAKTIF) ──▶ "Halaman kelola sedang tidak tersedia. Hubungi admin."
   ├─ 200 (cookie portal valid) ──▶ langsung masuk
   └─ 401 ──▶ form PIN ──▶ POST /api/portal/:token/login
                    ├─ benar ──▶ cookie portal ──▶ masuk
                    ├─ salah ──▶ "PIN salah, sisa X percobaan"
                    └─ ke-5 salah / terkunci ──▶ "Terlalu banyak percobaan. Coba lagi pukul HH.MM."
```

### 4.3 Admin membuat ulang PIN
```
Tab "Akses Customer" ──▶ "Buat PIN Baru" ──▶ konfirmasi
   ──▶ PIN baru, portal_pin_version + 1, penguncian undangan dihapus
   ──▶ semua cookie portal lama tidak berlaku ──▶ PIN baru ditampilkan
```

## 5. Aturan Bisnis
1. `portal_token` dibuat sekali saat aktivasi pertama dan tidak berubah (link kelola tetap sama). Undangan demo dan undangan yang belum pernah aktif tidak punya portal (404).
2. PIN berupa 6 digit angka, dibuat acak oleh sistem dengan generator yang aman, dan disimpan terenkripsi (AES-256-GCM) agar admin bisa melihatnya kembali. PIN dibandingkan dengan `timingSafeEqual`.
3. **Penguncian per undangan + IP:** 5 kali salah → dikunci 15 menit. Kesalahan yang lebih dari 15 menit lalu tidak dihitung lagi (hitungan mulai dari 0). Selama terkunci, PIN tidak diperiksa (PIN benar pun ditolak). Setelah kunci lewat, ada 5 kesempatan lagi. PIN benar menghapus catatan IP itu. IPv6 dikelompokkan per /56, sama dengan pembatas login admin.
4. **Batas per undangan:** 50 kali salah dari semua IP dalam 1 jam (dihitung beruntun, setiap kesalahan berjarak kurang dari 1 jam dari kesalahan sebelumnya) → login portal undangan itu ditutup 1 jam. Customer yang sudah masuk tidak terpengaruh. "Buat PIN Baru" membuka kembali.
5. Body login yang bukan tepat 6 digit → 422, tidak dihitung salah. Login undangan DRAF/NONAKTIF → 403 tanpa memeriksa atau menghitung PIN.
6. **Cookie portal** `come_portal`, path `/api/portal/<token>`, `httpOnly`, `SameSite=Lax`, `secure` mengikuti `COOKIE_SECURE`. Isinya `{ invitationId, pinVersion, issuedAt }`, ditandatangani HMAC-SHA256 dengan kunci turunan `SESSION_SECRET`. Tanpa tabel session. Karena path-nya per token, beberapa portal bisa dibuka di satu browser.
7. Session berlaku **30 hari sejak terakhir dipakai**: `GET /api/portal/:token` menerbitkan cookie baru jika cookie sudah berumur lebih dari 1 hari. Masa berlaku diperiksa di server dari `issuedAt`.
8. Setiap request portal (middleware `requirePortal`) memeriksa: token ada, status undangan mengizinkan, cookie sah, `invitationId` di cookie sama dengan undangan token, `pinVersion` masih sama. Cookie yang tidak sah dihapus dan dijawab 401.
9. **Hak akses berdasarkan status efektif:**

| Status | Akses portal |
|---|---|
| DRAF | Tertutup (403 `PORTAL_CLOSED`). Pengecualian fitur [16](16-pemesanan-online.md): DRAF yang dibeli online (`source = ONLINE`) → mode persiapan (Konten, Tamu, Pengaturan, Terbitkan) |
| AKTIF | Penuh: kelola tamu, pesan WA, kirim, lihat & unduh RSVP |
| NONAKTIF | Tertutup (403 `PORTAL_CLOSED`) |
| BERAKHIR | Hanya baca: lihat tamu, lihat pesan WA, lihat & unduh RSVP |

10. Sebelum PIN benar, API tidak mengirim data undangan apa pun (hanya 401/403/404). Form PIN memakai judul umum "Halaman Kelola Undangan".
11. Portal tidak menampilkan harga, catatan pembayaran, data customer, atau data admin.
12. Tombol "Keluar" menghapus cookie portal di perangkat itu.
13. "Buat PIN Baru" bisa dilakukan admin di status apa pun selama link kelola sudah ada. Menyimpan pesan WA (admin maupun customer) dan membuat PIN baru **tidak mengubah** `updated_at` undangan, agar tidak memicu 409 `EDIT_CONFLICT` di form Konten/Pengaturan admin.

## 6. Struktur Data
Kolom `portal_token`, `portal_pin_encrypted`, `portal_pin_version` di `invitations`, serta tabel `portal_lockouts` (`invitation_id`, `ip`, `failed_count`, `last_failed_at`, `locked_until`). Batas per undangan memakai baris `ip = '*'`. Lihat [02-model-data.md](../02-model-data.md#211-portal_lockouts).

## 7. API

| Method | Endpoint | Keterangan |
|---|---|---|
| POST | `/api/portal/:token/login` | `{ pin }` → 204 + cookie; 401 `INVALID_PIN` + `meta.remainingAttempts`; 429 `LOCKED` + `meta.lockedUntil`; 403 `PORTAL_CLOSED`; 422 |
| POST | `/api/portal/:token/logout` | 204, menghapus cookie (tanpa perlu session) |
| GET | `/api/portal/:token` | `{ title, publicUrl, effectiveStatus, endsAt, eventDate, readOnly }`; 401 tanpa session |
| GET | `/api/admin/invitations/:id/portal` | `{ previewUrl, publicUrl, portalUrl, pin }` |
| POST | `/api/admin/invitations/:id/portal/regenerate-pin` | `{ pin }`; 409 jika belum pernah aktif; 404 untuk demo |

Kode error baru: `INVALID_PIN` (401), `LOCKED` (429), `PORTAL_CLOSED` (403). `ApiErrorBody.error` mendapat field opsional `meta`.

Route portal fitur lain (semua di bawah `requirePortal`, aktor `customer`):
- **Tamu** ([08](08-tamu.md)): `guest.portal.routes.ts`, endpoint sama dengan admin.
- **WhatsApp** ([10](10-whatsapp.md)): `whatsapp.portal.routes.ts` (`/wa-message` GET/PUT/DELETE, `/guests/:guestId/sent` POST/DELETE).
- **RSVP** ([09](09-rsvp.md)): `rsvp.portal.routes.ts` (`/rsvps`, `/rsvps/summary`, `/rsvps/export.csv`, tanpa DELETE).

## 8. Halaman / UI

**`/kelola/[token]`** (dirancang untuk ponsel, `noindex`, `Referrer-Policy: no-referrer`):
- **Header ringkas:** judul undangan, badge status, tanggal berakhir (baris kecil), menu ⋯ berisi "Pengaturan" (fitur 15), "Lihat Undangan" (tab baru) dan "Keluar".
- **Navigasi tab di bawah layar** di ponsel (Konten · Tamu · Pesan WA · Kehadiran, dengan ikon, memperhitungkan area aman iPhone); dari 768 px tab pindah ke atas. Tab aktif disimpan di URL (`?tab=konten|tamu|pesan|kehadiran|pengaturan`), default Konten sejak fitur 15. Konten dan Pengaturan: lihat [15](15-konten-customer.md).
  - **Tamu**: `GuestManager` — ringkasan kemajuan kirim dengan bilah, chip filter status kirim, pencarian lebar penuh, kartu tamu dengan tombol Kirim besar, tombol melayang "+ Tambah Tamu", Import CSV di menu ⋯ daftar.
  - **Pesan WA**: `WaMessageEditor` + `PublicLinkTools`, tombol Simpan/Batalkan menempel di bawah saat ada perubahan, tanda ● di tab dan peringatan keluar halaman.
  - **Kehadiran**: `RsvpManager` tanpa hapus (rekap 2 × 2, kartu, Unduh CSV, info "hubungi admin"). Sejak [fitur 17](17-ucapan.md) ada pilihan **Konfirmasi | Ucapan** di atasnya (`?view=ucapan`); Ucapan memakai `WishManager` dengan sembunyikan/hapus.
- Saat BERAKHIR, tampil banner "Undangan sudah berakhir. Data hanya bisa dilihat."
- Respons 401 di tengah pemakaian → kembali ke form PIN dengan pesan "Sesi berakhir. Masukkan PIN lagi." Respons 403 `PORTAL_CLOSED` → halaman "tidak tersedia". Info portal dimuat ulang saat jendela kembali fokus.
- **Form PIN**: judul "Halaman Kelola Undangan", 6 kotak angka (`inputMode="numeric"`, `autocomplete="one-time-code"`), otomatis pindah kotak, Backspace ke kotak sebelumnya, tempel 6 digit sekaligus, otomatis dikirim saat lengkap, tombol Masuk tetap ada. Salah → kotak dikosongkan, "PIN salah, sisa X percobaan". Terkunci → kotak nonaktif sampai waktunya lewat. Teks "Lupa PIN? Hubungi admin."
- **Aturan ponsel untuk semua komponen portal:** tombol minimal 44 px, huruf kolom isian 16 px di bawah 640 px (iPhone tidak memperbesar halaman), dialog muncul dari bawah selebar layar, tanpa gulir ke samping di 360 px.

**Tab "Akses Customer" (admin)**: link preview, link kelola, PIN (disembunyikan, tombol tampilkan), "Salin pesan untuk customer", dan "Buat PIN Baru" (konfirmasi; setelah berhasil PIN baru langsung ditampilkan).

## 9. Struktur Kode
```
apps/api/src/features/customer-portal/
├── portal.routes.ts  portal.controller.ts
├── portal.service.ts            # login, penguncian, info portal, buat PIN baru
├── portal.repository.ts         # invitations (portal), portal_lockouts
├── portal.cookie.ts             # tanda tangan & baca cookie portal
├── portal.middleware.ts         # requirePortal
├── portal.test.ts
└── index.ts
apps/api/src/features/{guest,rsvp,whatsapp}/*.portal.routes.ts

apps/web/src/app/kelola/[token]/page.tsx
apps/web/src/features/customer-portal/
├── api/  queries/ (keys, usePortal: usePortalAccess, usePortalLogin, usePortalLogout)
├── components/ (PortalScreen, PinForm, PortalHeader, PortalTabs, PortalCard, icons)
└── index.ts
apps/web/src/features/invitation/components/CustomerAccessPanel.tsx   # + Buat PIN Baru
apps/web/src/shared/ui/status-badge.tsx       # dipakai admin dan portal (pindah dari fitur invitation)
apps/web/src/shared/hooks/useBeforeUnload.ts  # peringatan keluar halaman, admin dan portal
```

## 10. Kriteria Penerimaan
- [ ] Aktivasi pertama menghasilkan link kelola dan PIN 6 digit; aktivasi ulang tidak mengubah keduanya.
- [ ] PIN benar membuka portal; customer tetap masuk setelah browser ditutup lalu dibuka lagi (sampai 30 hari tidak dipakai).
- [ ] Salah PIN 5 kali mengunci akses selama 15 menit dari IP tersebut; PIN benar pun ditolak selama terkunci.
- [ ] 50 kali salah dalam 1 jam dari banyak IP menutup login undangan itu selama 1 jam.
- [ ] Setelah admin membuat PIN baru, session lama langsung keluar dan PIN lama tidak berlaku.
- [ ] Portal undangan DRAF/NONAKTIF tidak bisa dibuka.
- [ ] Portal undangan BERAKHIR hanya bisa dilihat; semua aksi ubah ditolak API.
- [ ] Cookie portal undangan A tidak bisa dipakai untuk mengakses data undangan B.
- [ ] Menyimpan pesan WA atau membuat PIN baru tidak membuat form Konten admin mendapat 409.
- [ ] Semua tab portal nyaman dipakai di ponsel 360–375 px: tanpa gulir ke samping, tombol mudah diketuk, kolom isian tidak memperbesar halaman.

## 11. Pertanyaan Terbuka
- Tidak ada.
