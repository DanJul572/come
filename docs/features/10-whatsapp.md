# Fitur 10 — Pengiriman WhatsApp

> Status: Draf v1 · 7 Desember 2026

## 1. Tujuan
Customer mengirim undangan ke setiap tamu dari **nomor WhatsApp mereka sendiri**. Aplikasi menyiapkan pesan personal untuk setiap tamu, lalu membuka WhatsApp dengan pesan yang sudah terisi. Customer cukup menekan **Kirim**.

## 2. Ruang Lingkup
**Termasuk:** editor pesan dengan variabel, kembali ke pesan default, tombol kirim per tamu (link `wa.me`), penanda "sudah dikirim", salin link personal, link umum untuk grup.
**Tidak termasuk:** kirim otomatis atau massal lewat API WhatsApp, penjadwalan, status terkirim/dibaca yang sebenarnya.

**Sudah dibangun di [fitur 08](08-tamu.md):** kolom `guests.sent_at`, filter `sent` dan penghitung "sudah dikirim" di daftar tamu, tombol "Salin Link" per tamu, serta reset `sent_at` saat nomor tamu diubah (aturan 7 fitur 08). Fitur ini menambahkan tombol Kirim di `GuestManager`, endpoint `…/guests/:guestId/sent`, dan "Pesan WA" di tab Tamu admin.

## 3. User Story
- Sebagai **customer**, saya ingin mengubah kata-kata pesan undangan sesuai gaya saya.
- Sebagai **customer**, saya ingin mengklik nama tamu, lalu WhatsApp terbuka dengan pesan yang sudah berisi nama dan link personal tamu itu.
- Sebagai **customer**, saya ingin tahu tamu mana yang sudah dan belum saya kirimi.
- Sebagai **customer**, saya ingin link umum (tanpa nama) untuk dibagikan di grup WhatsApp.

## 4. Alur
```
Portal → tab "Pesan WA"
   ──▶ editor pesan (awalnya berisi default kategori) + daftar variabel + pratinjau
   ──▶ Simpan / "Kembalikan ke default"

Portal → tab "Tamu" → klik "Kirim" pada baris tamu
   ──▶ pesan dirender: {nama_tamu} → nama, {link_undangan} → link personal, dst.
   ──▶ buka https://wa.me/<nomor>?text=<pesan ter-encode> di tab/aplikasi baru
   ──▶ bersamaan: POST .../guests/:id/sent → sent_at = sekarang
   ──▶ baris berubah menjadi "Sudah dikirim ✓"
Customer menekan Kirim di WhatsApp, lalu kembali ke portal untuk tamu berikutnya
```

## 5. Aturan Bisnis

### Variabel pesan
| Variabel | Nilai |
|---|---|
| `{nama_tamu}` | nama tamu |
| `{link_undangan}` | `https://domain.com/<slug>?g=<kode>` |
| `{judul_acara}` | `getTitle()`, contoh "Budi & Ani" |
| `{tanggal_acara}` | `getEventDate()` dalam format "Sabtu, 12 Desember 2026" |

1. Variabel yang tidak dikenal dibiarkan apa adanya.
2. Pesan maksimal 1.000 karakter (sebelum variabel diganti). Pesan tidak boleh kosong dan **wajib** mengandung `{link_undangan}`.
3. Pesan yang dipakai: `invitations.wa_message` jika ada; jika null, `category_settings.default_wa_message`.
4. "Kembalikan ke default" mengosongkan `wa_message` (null), sehingga pesan mengikuti default kategori, termasuk perubahan default berikutnya.
5. Admin juga bisa mengubah pesan WA undangan dari dashboard (tab Tamu → "Pesan WA").

### Link WhatsApp
6. Format: `https://wa.me/<nomor-normal>?text=<encodeURIComponent(pesan)>`. Di ponsel membuka aplikasi WhatsApp; di laptop membuka WhatsApp Web/Desktop.
7. Pembuatan link dilakukan di browser memakai `renderMessage()` dan `buildWaLink()` dari `packages/shared`, agar hasilnya sama dengan pratinjau.
8. Baris baru dan emoji dalam pesan harus tetap utuh setelah dibuka di WhatsApp.

### Status kirim
9. "Sudah dikirim" hanya berarti tombol Kirim **sudah diklik**. Sistem tidak tahu apakah pesan benar-benar terkirim.
10. Customer bisa mengubah status secara manual (tandai sudah/belum dikirim).
11. Mengklik Kirim untuk tamu yang sudah dikirim tetap membuka WhatsApp (kirim ulang) dan memperbarui `sent_at`.
12. Pengiriman hanya bisa dilakukan saat undangan **AKTIF**. Saat BERAKHIR, tombol Kirim nonaktif.

### Link umum
13. Tombol "Salin Link Umum" menyalin `https://domain.com/<slug>` (sapaan umum). Ada juga kolom kecil "Buat link dengan nama" yang menghasilkan `…/<slug>?to=<nama>` untuk tamu yang tidak terdaftar.

## 6. Struktur Data
Kolom `invitations.wa_message`, `guests.sent_at`, `category_settings.default_wa_message`.

## 7. API
| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/api/portal/:token/wa-message` | `{ message, isDefault, defaultMessage, variables }` |
| PUT | `/api/portal/:token/wa-message` | `{ message }` |
| DELETE | `/api/portal/:token/wa-message` | kembali ke default |
| POST | `/api/portal/:token/guests/:guestId/sent` | tandai sudah dikirim |
| DELETE | `/api/portal/:token/guests/:guestId/sent` | tandai belum dikirim |
| (sama) | `/api/admin/invitations/:id/wa-message`, `/api/admin/invitations/:id/guests/:guestId/sent` | versi admin |

## 8. Halaman / UI
- **Tab Pesan WA**: textarea; chip variabel yang bisa diklik untuk menyisipkan; pratinjau dengan contoh tamu pertama (gelembung chat ala WhatsApp); tombol Simpan dan Kembalikan ke Default; penghitung karakter.
- **Tab Tamu**: tombol hijau "Kirim" per baris; badge "Sudah dikirim" dengan waktu; menu "Tandai belum dikirim"; filter "Belum dikirim" yang bisa dipakai sebagai antrean kerja.
- Setelah klik Kirim, baris berikutnya yang belum dikirim disorot agar customer mudah melanjutkan.

## 9. Struktur Kode
```
packages/shared/src/whatsapp/message.ts    # renderMessage(), buildWaLink(), WA_VARIABLES

apps/api/src/features/whatsapp/
├── whatsapp.admin.routes.ts  whatsapp.portal.routes.ts
├── whatsapp.controller.ts  whatsapp.service.ts   # pesan + penanda kirim
└── index.ts

apps/web/src/features/whatsapp/
├── api/  queries/ (useWaMessage, useSaveWaMessage, useResetWaMessage, useMarkSent)
├── hooks/ (useSendWhatsapp)   # buka link + tandai dikirim
├── components/ (WaMessageEditor, WaPreviewBubble, SendButton, PublicLinkTools)
└── index.ts
```

## 10. Kriteria Penerimaan
- [ ] Klik Kirim membuka WhatsApp ke nomor tamu dengan pesan berisi nama dan link personal yang benar.
- [ ] Baris baru dan emoji di pesan tetap utuh di WhatsApp.
- [ ] Setelah klik, tamu berstatus "Sudah dikirim" dan bisa dikembalikan secara manual.
- [ ] Pesan tanpa `{link_undangan}` tidak bisa disimpan.
- [ ] "Kembalikan ke default" membuat pesan mengikuti default kategori.
- [ ] Pratinjau pesan sama persis dengan pesan yang terbuka di WhatsApp.
- [ ] Tombol Kirim nonaktif saat undangan berakhir.

## 11. Pertanyaan Terbuka
- Tidak ada.
