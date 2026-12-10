# Fitur 10 — Pengiriman WhatsApp

> Status: Draf v2 · 10 Desember 2026
> Keputusan tambahan: [00-kuesioner-fitur-10.md](../00-kuesioner-fitur-10.md)
> Nama folder fitur: `whatsapp` (API dan web).

## 1. Tujuan
Customer mengirim undangan ke setiap tamu dari **nomor WhatsApp mereka sendiri**. Aplikasi menyiapkan pesan personal untuk setiap tamu, lalu membuka WhatsApp dengan pesan yang sudah terisi. Customer cukup menekan **Kirim**.

## 2. Ruang Lingkup
**Termasuk:** editor pesan dengan variabel dan pratinjau, kembali ke pesan default, tombol kirim per tamu (link `wa.me`), penanda "sudah dikirim" (otomatis dan manual), sorotan tamu berikutnya, salin link umum, buat link dengan nama untuk tamu tidak terdaftar, tab "Pesan WA" di dashboard admin.
**Tidak termasuk:** kirim otomatis atau massal lewat API WhatsApp, penjadwalan, status terkirim/dibaca yang sebenarnya, tandai massal, format tebal/miring WhatsApp di pratinjau.

### Bagian yang dibangun fitur lain

| Bagian | Fitur | Keterangan |
|---|---|---|
| Kolom `guests.sent_at`, filter `sent`, penghitung "sudah dikirim", reset `sent_at` saat nomor berubah, tombol "Salin Link" per tamu | [08 Tamu](08-tamu.md) | Sudah ada. |
| `WA_MESSAGE_VARIABLES`, `waMessageField`, pesan default per kategori dan editornya | [02 Kategori](02-kategori-section.md) | Sudah ada. Fitur ini memakai ulang aturan pesan yang sama. |
| API portal `/api/portal/:token/wa-message` dan `…/guests/:guestId/sent`, tab Tamu & Pesan WA di `/kelola/[token]` | [11 Portal](11-portal-customer.md) | `whatsappService` menerima aktor `admin`/`customer` dan aturan aktor customer sudah diuji di service. Komponen web menerima `scope` (`admin`/`portal`) dan `readOnly`. Fitur 11 cukup menambah `whatsapp.portal.routes.ts` dan memasang komponennya. |

## 3. User Story
- Sebagai **customer**, saya ingin mengubah kata-kata pesan undangan sesuai gaya saya.
- Sebagai **customer**, saya ingin mengklik Kirim pada tamu, lalu WhatsApp terbuka dengan pesan yang sudah berisi nama dan link personal tamu itu.
- Sebagai **customer**, saya ingin tahu tamu mana yang sudah dan belum saya kirimi, dan bisa lanjut ke tamu berikutnya dengan mudah.
- Sebagai **customer**, saya ingin link umum (tanpa nama) untuk dibagikan di grup WhatsApp.
- Sebagai **admin**, saya ingin membantu customer mengubah pesan atau mengirim undangan dari dashboard.

## 4. Alur
```
Detail undangan / portal → tab "Pesan WA"
   ──▶ editor pesan (awalnya berisi default kategori) + chip variabel + pratinjau gelembung chat
   ──▶ Simpan / "Kembalikan ke Default" (konfirmasi jika pesan berbeda dari default)
   ──▶ bagian "Link Umum": Salin Link Umum, Buat link dengan nama

Tab "Tamu" → klik "Kirim" pada baris tamu (tautan wa.me yang sudah dibangun di browser)
   ──▶ browser membuka https://wa.me/<nomor>?text=<pesan ter-encode> di tab/aplikasi baru
   ──▶ bersamaan: POST …/guests/:id/sent → sent_at = sekarang
   ──▶ baris diperbarui di tempat menjadi "Sudah dikirim" (daftar tidak dimuat ulang)
   ──▶ tamu berikutnya yang belum dikirim disorot dan tombol Kirim-nya mendapat fokus
Customer menekan Kirim di WhatsApp, kembali ke portal, lalu menekan Enter untuk tamu berikutnya
```

## 5. Aturan Bisnis

### Variabel pesan
| Variabel | Nilai |
|---|---|
| `{nama_tamu}` | nama tamu |
| `{link_undangan}` | link personal tamu `https://domain.com/<slug>?g=<kode>` (field `link` di daftar tamu) |
| `{judul_acara}` | `invitations.title` (hasil `getTitle()`), contoh "Budi & Ani" |
| `{tanggal_acara}` | `invitations.event_date` diformat `formatLongDate()`, contoh "Sabtu, 12 Desember 2026" |

1. Variabel peka huruf besar/kecil dan harus persis (`{Nama_Tamu}` atau `{ nama_tamu }` tidak dikenali). Variabel yang tidak dikenal dibiarkan apa adanya. Variabel yang sama boleh muncul lebih dari sekali; semuanya diganti.
2. Penggantian dilakukan **satu kali jalan**: setiap `{…}` dicocokkan sekali dengan daftar variabel, dan hasil penggantian tidak diproses ulang. Nama tamu yang berisi `{link_undangan}` atau `$&` tetap tertulis apa adanya.
3. Jika judul atau tanggal acara masih kosong (undangan DRAF), variabelnya **dibiarkan apa adanya** dan pratinjau menampilkan info *"Judul/tanggal acara belum diisi di tab Konten."* Undangan AKTIF selalu punya keduanya (dicek saat aktivasi).

### Pesan
4. Pesan maksimal 1.000 karakter (sebelum variabel diganti). Pesan tidak boleh kosong dan **wajib** mengandung `{link_undangan}`. Aturan ini (`waMessageField`) sama dengan pesan default kategori. Spasi di awal/akhir dibuang, dan baris baru `\r\n` dinormalisasi menjadi `\n` sebelum disimpan.
5. Pesan yang dipakai: `invitations.wa_message` jika ada; jika null, `category_settings.default_wa_message`.
6. Jika pesan yang disimpan **sama persis** dengan default kategori saat itu, yang disimpan `null` (tetap mengikuti default), agar Simpan tanpa perubahan tidak "membekukan" salinan default.
7. "Kembalikan ke Default" mengosongkan `wa_message` (null), sehingga pesan mengikuti default kategori, termasuk perubahan default berikutnya. Di UI diminta konfirmasi jika pesan sekarang berbeda dari default.
8. **Admin** bisa mengubah pesan di undangan berstatus apa pun. **Customer** hanya saat AKTIF; saat BERAKHIR editor hanya bisa dilihat ([08](08-tamu.md) aturan 24). Semua endpoint WhatsApp untuk **undangan demo** mengembalikan 404, dan editor demo tidak punya tab Pesan WA.

### Link WhatsApp
9. Format: `https://wa.me/<nomor-normal>?text=<encodeURIComponent(pesan)>`. Di ponsel membuka aplikasi WhatsApp; di laptop membuka WhatsApp Web/Desktop. Nomor luar negeri (misalnya `60…`) juga didukung.
10. Pembuatan link dilakukan di browser memakai `renderMessage()` dan `buildWaLink()` dari `packages/shared`, agar hasilnya sama dengan pratinjau.
11. Baris baru dan emoji dalam pesan harus tetap utuh setelah dibuka di WhatsApp.
12. Tombol Kirim berupa **tautan** (`<a target="_blank" rel="noopener noreferrer">`), bukan `window.open()` setelah request, agar tidak diblokir pemblokir pop-up (terutama Safari iOS). Klik dibiarkan membuka link, dan bersamaan memanggil `POST …/sent` di latar belakang. Jika POST gagal, WhatsApp tetap terbuka dan baris menampilkan *"Status kirim gagal disimpan. Tandai manual."* Tombol Kirim nonaktif selama pesan WA belum termuat.

### Status kirim
13. "Sudah dikirim" hanya berarti tombol Kirim **sudah diklik**. Sistem tidak tahu apakah pesan benar-benar terkirim, dan tidak mencatat siapa yang mengklik.
14. Pengirim bisa mengubah status secara manual lewat menu ⋯ (Tandai sudah dikirim / Tandai belum dikirim).
15. Mengklik Kirim untuk tamu yang sudah dikirim tetap membuka WhatsApp (kirim ulang) dan memperbarui `sent_at`.
16. **Tombol Kirim** (admin dan customer) hanya aktif saat undangan **AKTIF**. Di status lain tombolnya nonaktif dengan keterangan bahwa link personal belum/tidak bisa dibuka tamu.
17. **Tandai manual:** admin di semua status; customer hanya saat AKTIF (BERAKHIR hanya lihat). `POST …/sent` tidak dikunci status untuk admin; untuk customer, status selain AKTIF → 403.
18. Di dashboard admin, tombol Kirim tetap ada, dengan info di atas daftar: *"Kirim membuka WhatsApp di perangkat ini. Pesan terkirim dari nomor WhatsApp yang sedang login di perangkat ini."*

### Daftar setelah Kirim
19. Setelah Kirim atau tandai manual, baris diperbarui **di tempat** dan penghitung "sudah dikirim" ikut diperbarui, tetapi daftar **tidak** dimuat ulang. Baris yang sudah tidak cocok dengan filter (misalnya filter "Belum dikirim") hilang saat filter, pencarian, atau halaman diganti.
20. Setelah Kirim, tamu **berikutnya** yang belum dikirim di daftar yang tampil (ke bawah dari baris yang diklik) disorot dan tombol Kirim-nya mendapat fokus. Jika tidak ada lagi di halaman itu, tidak ada sorotan.

### Link umum
21. Bagian "Link Umum" di tab Pesan WA berisi tombol "Salin Link Umum" (`https://domain.com/<slug>`, sapaan umum) dan kolom "Buat link dengan nama" yang menghasilkan `…/<slug>?to=<nama>` untuk tamu yang tidak terdaftar. Nama dirapikan (spasi berlebih dibuang), dibatasi 100 karakter (sama dengan [07](07-tampilan-undangan.md)), dan di-encode dengan `encodeURIComponent`. Link dibuat di browser, tanpa endpoint. Jika undangan belum AKTIF, ditampilkan info yang sama dengan [08](08-tamu.md) aturan 25.

## 6. Struktur Data
Kolom `invitations.wa_message`, `guests.sent_at`, `category_settings.default_wa_message` (sudah ada, tanpa migrasi).

## 7. API
| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/api/admin/invitations/:id/wa-message` | `{ message, isDefault, defaultMessage, context: { title, eventDate } }`. `eventDate` berupa `YYYY-MM-DD` atau null. Daftar variabel tidak dikirim (konstanta `WA_MESSAGE_VARIABLES` di `packages/shared`) |
| PUT | `/api/admin/invitations/:id/wa-message` | `{ message }` → respons sama dengan GET (aturan 4, 6) |
| DELETE | `/api/admin/invitations/:id/wa-message` | kembali ke default → respons sama dengan GET |
| POST | `/api/admin/invitations/:id/guests/:guestId/sent` | `sent_at = now()` → item tamu (bentuk sama dengan daftar tamu) |
| DELETE | `/api/admin/invitations/:id/guests/:guestId/sent` | `sent_at = null` → item tamu |
| (sama) | `/api/portal/:token/wa-message`, `/api/portal/:token/guests/:guestId/sent` | versi customer, dipasang di [fitur 11](11-portal-customer.md) |

Tamu milik undangan lain → 404. Undangan demo → 404. Pesan tidak valid → 422 dengan error field `message`.

## 8. Halaman / UI
- **Tab Pesan WA** (admin: Konten · Pengaturan · Tamu · **Pesan WA** · RSVP · Akses Customer; portal: tab sendiri):
  - Textarea dengan penghitung karakter; chip variabel yang bisa diklik untuk menyisipkan di posisi kursor; label "Mengikuti pesan default kategori" atau "Pesan khusus undangan ini".
  - Pratinjau gelembung chat ala WhatsApp (`white-space: pre-wrap`) memakai tamu **terbaru** pertama di daftar. Jika belum ada tamu, dipakai contoh *"Bapak Ahmad Fauzi"* dengan link `https://domain.com/<slug>?g=contoh`, diberi label "Contoh".
  - Tombol Simpan, Batalkan perubahan, dan Kembalikan ke Default.
  - Tab ini ikut tanda ● "perubahan belum disimpan" seperti Konten dan Pengaturan.
  - Bagian "Link Umum" (aturan 21).
- **Tab Tamu**:
  - Tautan kecil *"Ubah pesan WA"* yang membuka tab Pesan WA, dan info aturan 18 (admin).
  - Kolom Aksi: tombol hijau **Kirim** dan **Salin Link** terlihat langsung; menu ⋯ berisi Ubah, Tandai sudah dikirim / Tandai belum dikirim, Hapus. Kartu ponsel memakai susunan yang sama.
  - Badge "Sudah dikirim" dengan waktu; filter "Belum dikirim" bisa dipakai sebagai antrean kerja (aturan 19–20).

## 9. Struktur Kode
```
packages/shared/src/whatsapp/
├── variables.ts     # WA_MESSAGE_VARIABLES, waMessageField (fitur 02)
└── message.ts       # renderMessage(), buildWaLink(), tidyFreeGuestName(), buildNamedInvitationLink()
packages/shared/src/schemas/whatsapp.ts   # updateWaMessageSchema
packages/shared/src/types/whatsapp.ts     # WaMessageDetail

apps/api/src/features/whatsapp/
├── whatsapp.admin.routes.ts   # /api/admin/invitations/:id/{wa-message, guests/:guestId/sent}
├── whatsapp.controller.ts
├── whatsapp.service.ts        # pesan + aktor admin/customer; penanda kirim lewat guestService
├── whatsapp.repository.ts
└── index.ts

apps/web/src/features/whatsapp/
├── api/        # pesan WA; menerima "scope" (admin/portal)
├── queries/    useWaMessage, useSaveWaMessage, useResetWaMessage, useRefreshWaMessage
├── hooks/      useWaLinkBuilder   # link wa.me per tamu dari pesan + konteks
├── components/ WaMessageEditor, WaPreviewBubble, SendButton, PublicLinkTools
└── index.ts
apps/web/src/features/guest/
├── api/        guestApi.setSent   # endpoint …/guests/:id/sent
├── queries/    useSetGuestSent (perbarui baris di cache tanpa memuat ulang), useLatestGuest (pratinjau)
└── components/ GuestRowActions    # Kirim, Salin Link, menu ⋯
apps/web/src/shared/ui/dropdown-menu.tsx  # menu ⋯ (Popover API)
apps/web/src/shared/lib/insert-text.ts    # sisipkan variabel di posisi kursor (dipakai juga fitur 02)
```

Arah impor: `invitation` → `guest` → `whatsapp`. Fitur `whatsapp` tidak mengimpor fitur `guest`; tamu terbaru untuk pratinjau diberikan oleh halaman lewat prop `previewGuest`.

## 10. Kriteria Penerimaan
- [ ] Klik Kirim membuka WhatsApp ke nomor tamu dengan pesan berisi nama dan link personal yang benar.
- [ ] Baris baru dan emoji di pesan tetap utuh di WhatsApp. *(dicek manual di Android, iPhone, dan WhatsApp Desktop/Web dengan pesan 1.000 karakter)*
- [ ] Setelah klik, tamu berstatus "Sudah dikirim", baris tidak bergeser, dan tamu berikutnya disorot.
- [ ] Status bisa diubah manual (sudah/belum dikirim).
- [ ] Pesan tanpa `{link_undangan}` tidak bisa disimpan.
- [ ] "Kembalikan ke Default" (dan menyimpan pesan yang sama dengan default) membuat pesan mengikuti default kategori.
- [ ] Pratinjau pesan sama persis dengan pesan yang terbuka di WhatsApp.
- [ ] Tombol Kirim nonaktif saat undangan tidak AKTIF.
- [ ] Endpoint WhatsApp undangan demo mengembalikan 404.
- [ ] Aktor customer tidak bisa mengubah pesan atau menandai kirim saat undangan berakhir (diuji di service; route portal di fitur 11).

## 11. Pertanyaan Terbuka
- Tidak ada.
