# Fitur 11 — Portal Customer

> Status: Draf v1 · 7 Desember 2026

## 1. Tujuan
Memberi customer satu halaman kelola (`/kelola/<token>`) yang dilindungi PIN, untuk mengelola tamu, mengedit pesan WhatsApp, mengirim undangan, dan melihat rekap kehadiran, tanpa perlu membuat akun.

## 2. Ruang Lingkup
**Termasuk:** pembuatan token & PIN, login dengan PIN, penguncian setelah salah PIN, session portal, tampilan sesuai status undangan, pengelolaan akses oleh admin (lihat/buat ulang PIN).
**Sudah dibangun di fitur 04** (bagian dari alur aktivasi): pembuatan `portal_token` dan PIN, enkripsi PIN (`crypto.ts`, env `APP_KEY`), endpoint `GET /api/admin/invitations/:id/portal`, dan tab "Akses Customer" versi sederhana. Fitur ini menambahkan login PIN, penguncian, session portal, halaman `/kelola/[token]`, dan "Buat PIN Baru".

**Sudah disiapkan di [fitur 08](08-tamu.md):** `guestService` menerima aktor `{ kind: "customer" }` dan sudah menolak perubahan saat undangan tidak AKTIF (diuji di service). `GuestManager` menerima `scope="portal"` dan `readOnly`. Fitur ini menambahkan `apps/api/src/features/guest/guest.portal.routes.ts` (endpoint sama seperti admin, di bawah `requirePortal`) dan memasang `GuestManager` di tab Tamu portal.

**Tidak termasuk:** edit konten undangan oleh customer, akun customer, lupa PIN mandiri (customer menghubungi admin).

## 3. User Story
- Sebagai **customer**, saya ingin membuka halaman kelola dari link yang dikirim admin, cukup dengan memasukkan PIN.
- Sebagai **customer**, saya ingin tetap masuk di perangkat yang sama tanpa mengetik PIN berulang kali.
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
Buka /kelola/<token>
   ├─ token tidak ada ──▶ 404
   ├─ status DRAF / NONAKTIF ──▶ "Halaman kelola sedang tidak tersedia. Hubungi admin."
   ├─ sudah punya session portal yang valid ──▶ langsung masuk
   └─ belum ──▶ form PIN ──▶ POST /api/portal/:token/login
                    ├─ benar ──▶ set cookie session portal ──▶ masuk
                    └─ salah ──▶ "PIN salah, sisa X percobaan"
                                 5x salah ──▶ dikunci 15 menit
```

### 4.3 Admin membuat ulang PIN
```
Tab "Akses Customer" ──▶ "Buat PIN Baru" ──▶ konfirmasi
   ──▶ PIN baru, portal_pin_version + 1 ──▶ semua session portal lama tidak berlaku
```

## 5. Aturan Bisnis
1. `portal_token` dibuat sekali saat aktivasi pertama dan tidak berubah (link kelola tetap sama).
2. PIN berupa 6 digit angka, dibuat acak oleh sistem dengan generator yang aman, dan disimpan terenkripsi (AES-256-GCM) agar admin bisa melihatnya kembali.
3. Penguncian dihitung per **undangan + IP**: 5 kali salah dalam satu periode → dikunci 15 menit. Penghitung direset setelah PIN benar.
4. Session portal disimpan di cookie `httpOnly` yang ditandatangani, berisi `invitationId` dan `pinVersion`, berlaku 30 hari, dengan path `/`. Nama cookie unik per undangan, sehingga satu browser bisa membuka beberapa portal.
5. Setiap request portal memeriksa: token cocok, `pinVersion` masih sama, dan status undangan mengizinkan.
6. **Hak akses berdasarkan status efektif:**

| Status | Akses portal |
|---|---|
| DRAF | Tertutup |
| AKTIF | Penuh: kelola tamu, pesan WA, kirim, lihat & unduh RSVP |
| NONAKTIF | Tertutup |
| BERAKHIR | Hanya baca: lihat tamu, lihat & unduh RSVP |

7. Portal tidak menampilkan harga, catatan pembayaran, atau data admin.
8. Tombol "Keluar" menghapus cookie portal di perangkat itu.

## 6. Struktur Data
Kolom `portal_token`, `portal_pin_encrypted`, `portal_pin_version` di `invitations`, serta tabel `portal_lockouts`. Lihat [02-model-data.md](../02-model-data.md#25-invitations).

## 7. API

| Method | Endpoint | Keterangan |
|---|---|---|
| POST | `/api/portal/:token/login` | `{ pin }` → 204 + cookie; 401 `INVALID_PIN` + `remainingAttempts`; 429 `LOCKED` + `lockedUntil` |
| POST | `/api/portal/:token/logout` | |
| GET | `/api/portal/:token` | `{ title, slug, publicUrl, effectiveStatus, endsAt, readOnly, guestCount, sentCount }` |
| GET | `/api/admin/invitations/:id/portal` | `{ portalUrl, pin, previewUrl }` |
| POST | `/api/admin/invitations/:id/portal/regenerate-pin` | `{ pin }` |

Fitur tamu, RSVP, dan WhatsApp untuk portal ada di `/api/portal/:token/...` dan dijelaskan di dokumen masing-masing. Semuanya dilindungi middleware `requirePortal`.

Yang sudah disiapkan fitur lain dan tinggal dipasang di fitur ini:
- **Tamu** ([08](08-tamu.md)): `guestService` dengan aktor `customer`; tambah `guest.portal.routes.ts`, pasang `GuestManager` dengan `scope` portal dan `readOnly` saat BERAKHIR.
- **WhatsApp** ([10](10-whatsapp.md)): `whatsappService` dengan aktor `customer` (ubah pesan dan tandai kirim hanya saat AKTIF, lihat saat BERAKHIR); tambah `whatsapp.portal.routes.ts` (`/wa-message` GET/PUT/DELETE, `/guests/:guestId/sent` POST/DELETE), pasang `WaMessageEditor` + `PublicLinkTools` di tab Pesan WA dengan `scope` portal dan `readOnly` saat BERAKHIR. Tombol Kirim sudah menjadi bagian `GuestManager`.
- **RSVP** ([09](09-rsvp.md)): `rsvpService` dengan aktor `customer` (lihat saat AKTIF/BERAKHIR, tidak bisa hapus); tambah `rsvp.portal.routes.ts` (`/rsvps`, `/rsvps/summary`, `/rsvps/export.csv`, tanpa DELETE), pasang `RsvpManager` dengan `scope` portal dan `canDelete={false}`.

## 8. Halaman / UI
**`/kelola/[token]`** (dioptimalkan untuk ponsel):
- **Header:** judul undangan, badge status, tanggal berakhir, tombol "Lihat Undangan", tombol "Keluar".
- **Tab:**
  - **Tamu**: `GuestManager` + tombol Kirim WA ([08](08-tamu.md), [10](10-whatsapp.md))
  - **Pesan WA**: editor pesan ([10](10-whatsapp.md))
  - **Kehadiran**: `RsvpManager` (rekap, tabel, Unduh CSV, info "hubungi admin" untuk entri tak dikenal) ([09](09-rsvp.md))
- Saat BERAKHIR, tampil banner "Undangan sudah berakhir. Data hanya bisa dilihat."
- **Form PIN**: 6 kotak angka, otomatis pindah ke kotak berikut, keyboard angka di ponsel.

**Tab "Akses Customer" (admin)**: link preview, link kelola, PIN (disembunyikan, tombol tampilkan), tombol "Salin pesan untuk customer" (teks siap kirim berisi link undangan, link kelola, dan PIN), dan tombol "Buat PIN Baru".

## 9. Struktur Kode
```
apps/api/src/features/customer-portal/
├── portal.routes.ts  portal.controller.ts
├── portal.service.ts            # login, lockout, buat/enkripsi PIN
├── portal.repository.ts
└── index.ts
apps/api/src/shared/middlewares/requirePortal.ts
apps/api/src/shared/lib/crypto.ts            # enkripsi PIN, token acak

apps/web/src/app/kelola/[token]/page.tsx
apps/web/src/features/customer-portal/
├── api/  queries/ (usePortal, usePortalLogin, usePortalLogout)
├── components/ (PinForm, PortalLayout, PortalHeader, ReadOnlyBanner, CustomerAccessPanel)
└── index.ts
```

## 10. Kriteria Penerimaan
- [ ] Aktivasi pertama menghasilkan link kelola dan PIN 6 digit; aktivasi ulang tidak mengubah keduanya.
- [ ] PIN benar membuka portal; customer tetap masuk setelah browser ditutup lalu dibuka lagi (sampai 30 hari).
- [ ] Salah PIN 5 kali mengunci akses selama 15 menit dari IP tersebut.
- [ ] Setelah admin membuat PIN baru, session lama langsung keluar dan PIN lama tidak berlaku.
- [ ] Portal undangan DRAF/NONAKTIF tidak bisa dibuka.
- [ ] Portal undangan BERAKHIR hanya bisa dilihat; semua aksi ubah ditolak API.
- [ ] Token portal undangan A tidak bisa dipakai untuk mengakses data undangan B.

## 11. Pertanyaan Terbuka
- Tidak ada.
