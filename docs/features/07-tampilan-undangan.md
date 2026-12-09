# Fitur 07 — Tampilan Undangan (Publik, Demo, Preview)

> Status: Draf v1 · 7 Desember 2026
> Nama folder fitur: `invitation-view` (fitur "preview" yang dimaksud di kuesioner).

## 1. Tujuan
Menampilkan undangan kepada tamu dengan template yang dipilih, menyapa tamu sesuai nama dari link, dan menampilkan preview link yang menarik saat dibagikan di WhatsApp. Halaman yang sama dipakai untuk **demo** (memilih template) dan **preview** (customer mengecek sebelum aktif).

## 2. Ruang Lingkup
**Termasuk:** tiga mode tampilan (publik, demo, preview), sapaan nama tamu, halaman status (tidak ditemukan, tidak aktif, berakhir), meta tag Open Graph, pembuka cover & musik.
**Tidak termasuk:** desain template itu sendiri ([03](03-template.md)), logika penyimpanan RSVP ([09](09-rsvp.md)).

## 3. User Story
- Sebagai **tamu**, saya ingin melihat nama saya di undangan agar terasa personal.
- Sebagai **customer**, saya ingin membandingkan beberapa template lewat link demo dengan isi yang sama.
- Sebagai **customer**, saya ingin mengecek undangan saya sebelum dibayar dan diaktifkan.
- Sebagai **customer**, saya ingin link undangan di WhatsApp menampilkan judul dan foto.

## 4. Tiga Mode

| Mode | URL | Sumber data | Template | RSVP |
|---|---|---|---|---|
| **Publik** | `/<slug>` | undangan dari slug | template undangan | disimpan |
| **Demo** | `/demo/<slug-template>` | undangan demo kategori template | dari URL | simulasi (tidak disimpan) |
| **Preview** | `/preview/<preview-token>` | undangan dari token | template undangan | simulasi (tidak disimpan) |

Mode demo dan preview menampilkan pita kecil **"DEMO"** atau **"PREVIEW"** di bagian atas layar, dan memasang `noindex`.

## 5. Sapaan Tamu (parameter URL)

| URL | Hasil |
|---|---|
| `/<slug>?g=<kode>` | Kode cocok dengan tamu terdaftar → nama dari database. RSVP terhubung ke tamu itu, dan nama di form RSVP terkunci. |
| `/<slug>?to=<nama>` | Nama dari URL (maks. 100 karakter, ditampilkan sebagai teks biasa). Form RSVP terisi nama itu, tetapi masih bisa diubah. |
| `/<slug>` | Sapaan umum: "Bapak/Ibu/Saudara/i". |
| `?g=` tidak cocok | Diperlakukan seperti tanpa parameter (tidak menampilkan error). |

> Kode tamu memakai parameter `g`, dan nama bebas memakai `to`. Keduanya dipisah agar sistem tidak salah membedakan kode dengan nama (misalnya nama "andi12").

Di mode demo dan preview, `?to=` juga didukung. Jika kosong, ditampilkan "Nama Tamu".

## 6. Status & Halaman yang Tampil

| Status efektif | `/<slug>` | `/preview/<token>` |
|---|---|---|
| DRAF | 404 "Undangan tidak ditemukan" | Tampil + pita PREVIEW |
| AKTIF | Tampil | Tampil + pita PREVIEW |
| NONAKTIF | Halaman "Undangan ini sedang tidak aktif" | Tampil + pita PREVIEW |
| BERAKHIR | Halaman "Undangan ini sudah berakhir. Terima kasih atas doa dan perhatiannya." + judul acara | Tampil + pita PREVIEW |

- Halaman status memakai tampilan netral (bukan template), dan **tidak** menampilkan konten undangan.
- Demo: 404 jika slug template tidak ada di registry.
- Sampai fitur ini dibangun, `/demo/<template>` masih memakai `demoContent` dari kode. Fitur ini mengalihkannya ke undangan demo di database (dibuat dan diedit di [04](04-undangan.md)).

### Musik
- `music` di respons API berisi `{ url }` jika `music_enabled` dan `music_id` terisi, selain itu `null`. Musik yang sudah dinonaktifkan di koleksi tetap diputar ([06](06-musik.md) aturan 3).
- Mode demo dan preview tetap memutar musik ([06](06-musik.md) aturan 8).
- **Pilihan musik undangan demo** dibuat di fitur ini (keputusan C3 di [00-kuesioner-fitur-06.md](../00-kuesioner-fitur-06.md)): editor demo (`/admin/kategori/[code]/demo`) mendapat dropdown musik + toggle dengan aturan yang sama seperti [06](06-musik.md) aturan 11, karena endpoint pengaturan undangan menolak demo.

## 7. Alur Render
```
Request /<slug>?g=k7x2p9
  └─ Next.js server component
       ├─ GET {API_INTERNAL}/api/public/invitations/<slug>?g=k7x2p9   (tanpa cache)
       ├─ status bukan AKTIF → render halaman status
       ├─ generateMetadata() → title, description, og:image (versi JPEG), og:url
       └─ render <InvitationRenderer template=... content=... ctx=...>
            ├─ Layout template
            ├─ CoverGate: tampil cover, scroll dikunci
            │    └─ klik "Buka Undangan" → scroll terbuka, musik mulai, gulir ke section berikut
            └─ section aktif sesuai sectionOrder template
```

## 8. Aturan Bisnis
1. API publik **hanya mengirim section yang aktif**. Data section nonaktif tidak pernah dikirim ke browser.
2. API publik **tidak** mengirim data internal: nama/WA pemesan, token portal, PIN, harga, catatan pembayaran, daftar tamu lain.
3. Halaman selalu mengambil data terbaru (tanpa cache), sesuai keputusan "admin simpan, lalu refresh".
4. Meta tag Open Graph:
   - `og:title` = `getTitle()` dengan awalan dari kategori, contoh "The Wedding of Budi & Ani"
   - `og:description` = `getOgDescription()`
   - `og:image` = URL absolut versi JPEG 1200×630 dari `getOgImage()`: API publik mencari `og_path` di tabel `media` berdasarkan `mediaId` foto cover ([05](05-media.md) aturan 6); jika foto cover kosong atau tidak punya versi OG, gambar default template
   - Meta tag ini **tidak** memuat nama tamu, agar preview link sama untuk semua tamu.
5. Halaman publik memasang `noindex, nofollow`, karena undangan bersifat pribadi.
6. Tanggal ditampilkan dalam format Indonesia, contoh "Sabtu, 12 Desember 2026".
7. Tombol Maps membuka `linkMaps` di tab baru. Video YouTube dimuat dengan mode hemat (thumbnail dulu, iframe dimuat saat diklik).
8. Countdown berhenti di 0 dan berganti teks "Acara sedang/telah berlangsung".
9. Halaman harus nyaman di ponsel (target utama), dengan lebar konten maksimal sekitar 480 px di layar lebar.
10. Target performa: Largest Contentful Paint < 2,5 detik di jaringan 4G.

## 9. API

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/api/public/invitations/:slug?g=` | `{ status, templateSlug, categoryCode, title, content (section aktif saja), music, rsvp: { open, maxPax }, guest: { name, code } \| null, og }`. Jika status bukan AKTIF, hanya `{ status, title }`. 404 jika DRAF/tidak ada. |
| GET | `/api/public/demo/:templateSlug` | data undangan demo + `templateSlug` |
| GET | `/api/public/preview/:token` | data seperti publik dengan status apa pun |

Rate limit: 120 request per menit per IP untuk endpoint publik.

## 10. Struktur Kode
```
apps/api/src/features/public-invitation/
├── public-invitation.routes.ts  public-invitation.controller.ts
├── public-invitation.service.ts      # memfilter section aktif & data internal
└── index.ts

apps/web/src/app/[slug]/page.tsx, demo/[template]/page.tsx, preview/[token]/page.tsx
apps/web/src/features/invitation-view/
├── api/            getPublicInvitation(), getDemo(), getPreview()  (server-side)
├── components/
│   ├── InvitationPage.tsx            # memilih: halaman status atau renderer
│   ├── StatusPage.tsx                # tidak ditemukan / nonaktif / berakhir
│   └── ModeRibbon.tsx                # pita DEMO / PREVIEW
├── lib/            buildMetadata(), resolveGuest()
└── index.ts
apps/web/src/templates/_core/         # renderer, CoverGate, MusicPlayer, hooks
```

## 11. Kriteria Penerimaan
- [ ] `/<slug>?g=<kode valid>` menampilkan nama tamu dari database.
- [ ] `/<slug>?to=Pak%20Ahmad` menampilkan "Pak Ahmad". Teks berisi tag HTML ditampilkan apa adanya, tidak dieksekusi.
- [ ] `/<slug>` tanpa parameter menampilkan sapaan umum.
- [ ] Undangan DRAF di `/<slug>` → 404; NONAKTIF → halaman tidak aktif; BERAKHIR → halaman berakhir.
- [ ] Link preview menampilkan undangan dalam status apa pun, dengan pita PREVIEW.
- [ ] Dua link demo dari template berbeda di kategori yang sama menampilkan isi yang sama dengan tampilan berbeda.
- [ ] RSVP di demo/preview menampilkan pesan sukses, tetapi tidak menambah data.
- [ ] Section nonaktif tidak tampil, dan datanya tidak ada di respons API publik.
- [ ] Link yang dikirim di WhatsApp menampilkan judul, deskripsi, dan gambar cover.
- [ ] Scroll terkunci sampai "Buka Undangan" ditekan.
- [ ] Perubahan konten oleh admin terlihat setelah refresh, tanpa menunggu cache.

## 12. Pertanyaan Terbuka
- Tidak ada.
