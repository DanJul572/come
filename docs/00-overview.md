# Overview — Aplikasi Manajemen Undangan Digital

> Status: Draf v2 · 11 Desember 2026 (pemesanan mandiri: fitur 14–16)
> Sumber keputusan: `00-kuesioner.md`, `00-kuesioner-lanjutan.md`, `00-kuesioner-putaran-3.md`, `00-kuesioner-fitur-14.md`

## 1. Visi

Aplikasi web untuk **membuat, mengelola, dan menyebarkan undangan digital** dengan template yang dibuat developer. Ada dua jalur pemesanan:
- **Lewat admin:** customer menghubungi admin, admin mengisi konten dan mengaktifkan undangan, customer mengecek lewat link preview.
- **Mandiri (online):** customer memilih template di landing page, melihat demonya, membayar lewat Midtrans, lalu mengisi dan menerbitkan undangannya sendiri dari portal ([14](features/14-landing-katalog.md)–[16](features/16-pemesanan-online.md)).

Pada kedua jalur, customer menyebarkan undangan ke tamu lewat WhatsApp dari nomor mereka sendiri.

## 2. Prinsip Produk

1. **Konten dikerjakan admin atau customer.** Admin bisa mengerjakan seluruh konten. Customer bisa mengisi dan merevisi konten dari portal ([15](features/15-konten-customer.md)), tetapi tidak mengubah template, tampilan, tanggal berakhir, maupun status.
2. **Template dapat dipakai ulang.** Satu template bisa dipakai banyak undangan. Kontennya berbeda, tetapi strukturnya mengikuti aturan baku per section.
3. **Satu harga, tanpa paket.** Bayar sekali per undangan (harga per template). Tidak ada versi gratis atau premium.
4. **Dua cara bayar.** Di luar aplikasi (admin mencatat pembayaran dan mengaktifkan undangan, [12](features/12-pembayaran.md)), atau online lewat Midtrans (pembayaran tercatat otomatis dan customer menerbitkan undangan sendiri, [16](features/16-pemesanan-online.md)).
5. **Kirim WA dari nomor customer.** Aplikasi menyiapkan pesan, lalu customer menekan kirim di WhatsApp. Tidak ada API WhatsApp.
6. **Mudah ditambah.** Kategori dan template baru ditambahkan developer lewat kode dengan struktur baku.

## 3. Peran Pengguna

| Peran | Cara akses | Yang bisa dilakukan |
|---|---|---|
| **Developer** | Kode & server | Membuat kategori dan template, menambah atau menonaktifkan akun admin lewat skrip CLI |
| **Admin** | `/admin`, login email + password | Mengelola undangan, konten, tamu, harga template, musik, pesan WA default, catatan pembayaran, dan aktivasi. Hanya bisa mengubah password sendiri. |
| **Calon customer** | `/` (landing), `/demo/<template>`, `/pesan/<template>` | Melihat katalog dan demo template, memesan dan membayar online |
| **Customer** | `/preview/<token>`, `/pesanan/<token>`, dan `/kelola/<token>` + PIN | Melihat preview, mengisi konten (fitur 15), mengelola tamu, mengedit pesan WA, mengirim undangan, melihat rekap RSVP, dan menerbitkan undangan yang dibeli online (fitur 16) |
| **Tamu** | `/<slug>?g=<kode>` atau `/<slug>?to=<nama>` | Melihat undangan, mengisi RSVP, dan melihat amplop digital |

## 4. Alur Utama

### 4.1 Lewat admin

```
 Customer                    Admin                           Sistem
 ────────                    ─────                           ──────
 Menghubungi admin ───────▶  Kirim link demo
 (di luar aplikasi)          /demo/<slug-template>
 Pilih template ──────────▶  Buat undangan (DRAF):
                             template, konten, slug,
                             tanggal berakhir
                ◀─────────── Kirim link preview              /preview/<token>
 Cek preview, minta revisi
 Bayar + kirim bukti ─────▶  Catat pembayaran (opsional)
 (di luar aplikasi)          Aktifkan undangan ─────────────▶ status AKTIF, buat
                ◀─────────── Kirim link kelola + PIN         link kelola + PIN
 Input tamu (manual/CSV)
 Klik "Kirim" per tamu ─────────────────────────────────────▶ buka wa.me + pesan
                                                              tandai "sudah dikirim"
 Tamu buka link ────────────────────────────────────────────▶ tampilkan undangan
 Tamu isi RSVP ─────────────────────────────────────────────▶ simpan RSVP
 Lihat rekap kehadiran
                                                              Lewat tanggal berakhir
                                                              → BERAKHIR
```

### 4.2 Mandiri (online)

```
 Customer                                         Sistem                          Midtrans
 ────────                                         ──────                          ────────
 Buka landing /, lihat katalog & demo
 Pesan template, isi nama + WA ─────────────────▶ buat pesanan (harga template)
 Bayar (QRIS / VA / e-wallet) ─────────────────────────────────────────────────▶
                                                  ◀──── notifikasi lunas ───────
                                                  undangan DRAF + catatan pembayaran
                                                  + link kelola + PIN
 Halaman pesanan: simpan link kelola + PIN
 Portal (mode persiapan): isi konten, pilih slug
 "Terbitkan" ───────────────────────────────────▶ validasi, status AKTIF,
                                                  tanggal berakhir otomatis
 Input tamu, kirim WA, lihat RSVP (sama dengan 4.1)
```

Admin tetap bisa membantu: melihat pesanan, mengedit konten, mengubah tanggal berakhir, atau menonaktifkan undangan.

## 5. Daftar Modul

| No | Fitur | Dokumen | Pengguna |
|---|---|---|---|
| 1 | Autentikasi Admin | [features/01-auth-admin.md](features/01-auth-admin.md) | Admin, Developer |
| 2 | Kategori & Section | [features/02-kategori-section.md](features/02-kategori-section.md) | Developer, Admin |
| 3 | Template | [features/03-template.md](features/03-template.md) | Developer, Admin |
| 4 | Manajemen Undangan | [features/04-undangan.md](features/04-undangan.md) | Admin |
| 5 | Media (Upload Gambar) | [features/05-media.md](features/05-media.md) | Admin |
| 6 | Koleksi Musik | [features/06-musik.md](features/06-musik.md) | Admin |
| 7 | Tampilan Undangan (publik, demo, preview) | [features/07-tampilan-undangan.md](features/07-tampilan-undangan.md) | Tamu, Customer |
| 8 | Manajemen Tamu | [features/08-tamu.md](features/08-tamu.md) | Admin, Customer |
| 9 | RSVP | [features/09-rsvp.md](features/09-rsvp.md) | Tamu, Admin, Customer |
| 10 | Pengiriman WhatsApp | [features/10-whatsapp.md](features/10-whatsapp.md) | Customer, Admin |
| 11 | Portal Customer | [features/11-portal-customer.md](features/11-portal-customer.md) | Customer |
| 12 | Catatan Pembayaran | [features/12-pembayaran.md](features/12-pembayaran.md) | Admin |
| 13 | Dashboard Admin | [features/13-dashboard-admin.md](features/13-dashboard-admin.md) | Admin |
| 14 | Landing Page & Katalog Template | [features/14-landing-katalog.md](features/14-landing-katalog.md) | Calon customer |
| 15 | Konten oleh Customer (Portal) | [features/15-konten-customer.md](features/15-konten-customer.md) | Customer, Admin |
| 16 | Pemesanan & Pembayaran Online (Midtrans) | [features/16-pemesanan-online.md](features/16-pemesanan-online.md) | Calon customer, Customer, Admin |

Dokumen pendukung:
- [01-arsitektur.md](01-arsitektur.md): stack, struktur monorepo, struktur per fitur, deployment
- [02-model-data.md](02-model-data.md): tabel database dan relasinya

## 6. Ruang Lingkup Tahap 1

**Termasuk:**
- Kategori **Pernikahan** (arsitektur siap untuk kategori lain)
- Semua modul di tabel atas, termasuk landing page, pemesanan mandiri, dan pembayaran online Midtrans (fitur 14–16, ditambahkan 11 Desember 2026)
- Ucapan & doa dari tamu yang tampil di undangan ([fitur 17](features/17-ucapan.md), ditambahkan 15 Desember 2026)
- Template unggulan di halaman utama, halaman `/katalog`, dan filter gaya template ([fitur 18](features/18-katalog-gaya.md), ditambahkan 17 Desember 2026)
- Deployment ke VPS

**Tidak termasuk (ditunda):**
- Kategori selain pernikahan (khitanan, aqiqah, ulang tahun, dll.)
- QR check-in, pembagian sesi acara per tamu
- Akun customer, kode promo, perpanjangan berbayar oleh customer, email otomatis
- Pengiriman WA otomatis (API WhatsApp)
- Multi-bahasa, custom domain per customer

## 7. Glosarium

| Istilah | Arti |
|---|---|
| **Kategori** | Jenis acara (Pernikahan, Khitanan, dll.). Menentukan daftar section dan field form. |
| **Section** | Bagian undangan (Cover, Mempelai, Acara, dll.) dengan skema field baku. |
| **Template** | Desain visual untuk satu kategori: tampilan semua section dan urutannya. |
| **Undangan** | Satu pesanan customer: kategori + template + konten + tamu. |
| **Konten** | Data yang diisi admin atau customer untuk setiap section, beserta status aktif/nonaktifnya. |
| **Katalog** | Daftar template aktif beserta harganya di landing page `/`. |
| **Pesanan** | Pemesanan online lewat Midtrans; halaman statusnya `domain.com/pesanan/<token>`. |
| **Mode persiapan** | Portal undangan online yang sudah dibayar tetapi belum diterbitkan customer. |
| **Undangan demo** | Satu undangan khusus per kategori berisi data contoh, dipakai oleh semua link demo. |
| **Slug** | Bagian URL undangan, contoh `budi-ani` pada `domain.com/budi-ani`. |
| **Link personal** | Link undangan untuk satu tamu terdaftar: `domain.com/<slug>?g=<kode-tamu>`. |
| **Link bebas** | Link dengan nama ketik bebas: `domain.com/<slug>?to=<nama>`, misalnya untuk grup WA. |
| **Link preview** | `domain.com/preview/<token>`, untuk customer mengecek undangan sebelum aktif. |
| **Portal customer** | Halaman kelola customer: `domain.com/kelola/<token>`, dilindungi PIN. |
| **Status efektif** | Status yang dihitung sistem: Draf, Aktif, Nonaktif, atau Berakhir. |

## 8. Format Dokumen Fitur

Setiap dokumen di `features/` memakai susunan yang sama:

1. Tujuan
2. Ruang lingkup
3. User story
4. Alur
5. Aturan bisnis
6. Struktur data
7. API
8. Halaman / UI
9. Struktur kode
10. Kriteria penerimaan
11. Pertanyaan terbuka
