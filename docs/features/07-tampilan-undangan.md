# Fitur 07 — Tampilan Undangan (Publik, Demo, Preview)

> Status: Draf v2 · 9 Desember 2026
> Keputusan tambahan: [00-kuesioner-fitur-07.md](../00-kuesioner-fitur-07.md)
> Nama folder fitur: `public-invitation` (API) dan `invitation-view` (web).

## 1. Tujuan
Menampilkan undangan kepada tamu dengan template yang dipilih, menyapa tamu sesuai nama dari link, dan menampilkan preview link yang menarik saat dibagikan di WhatsApp. Halaman yang sama dipakai untuk **demo** (memilih template) dan **preview** (customer mengecek sebelum aktif).

## 2. Ruang Lingkup
**Termasuk:** tiga mode tampilan (publik, demo, preview), sapaan nama tamu, halaman status (tidak ditemukan, tidak aktif, berakhir, dalam perbaikan), meta tag Open Graph, pembuka cover & musik, pilihan musik undangan demo, tombol "Buka Undangan" di halaman detail admin.
**Tidak termasuk:** desain template itu sendiri ([03](03-template.md)), logika penyimpanan RSVP ([09](09-rsvp.md)), daftar tamu ([08](08-tamu.md)).

**Ditambahkan fitur [14](14-landing-katalog.md):** halaman demo menampilkan bilah **"Pesan template ini"** (nama, harga, tombol Pesan) di bawah layar untuk template yang ada di katalog ([14](14-landing-katalog.md) aturan 7). Bilah ini berada di luar template, sama seperti pita DEMO.

### Bagian yang menunggu fitur lain

| Bagian | Menunggu | Perilaku sementara |
|---|---|---|
| Rate limit halaman publik | Deployment (Nginx) | Belum ada limit (lihat aturan 11). |

## 3. User Story
- Sebagai **tamu**, saya ingin melihat nama saya di undangan agar terasa personal.
- Sebagai **customer**, saya ingin membandingkan beberapa template lewat link demo dengan isi yang sama.
- Sebagai **customer**, saya ingin mengecek undangan saya sebelum dibayar dan diaktifkan.
- Sebagai **customer**, saya ingin link undangan di WhatsApp menampilkan judul dan foto.
- Sebagai **admin**, saya ingin memilih musik untuk link demo.

## 4. Tiga Mode

| Mode | URL | Sumber data | Template | RSVP |
|---|---|---|---|---|
| **Publik** | `/<slug>` | undangan dari slug | template undangan | disimpan (fitur 09) |
| **Demo** | `/demo/<slug-template>` | undangan demo kategori template (database) | dari URL | simulasi (tidak disimpan) |
| **Preview** | `/preview/<preview-token>` | undangan dari token | template undangan | simulasi (tidak disimpan) |

Mode demo dan preview menampilkan pita kecil **"DEMO"** atau **"PREVIEW"** di bagian atas layar. Semua mode memasang `noindex, nofollow`.

## 5. Sapaan Tamu (parameter URL)

Urutan prioritas: `?g=` yang **cocok** → nama dari database; jika tidak cocok atau tidak ada → `?to=` jika ada; jika tidak → sapaan umum.

| URL | Hasil |
|---|---|
| `/<slug>?g=<kode>` | Kode cocok dengan tamu terdaftar → nama dari database. RSVP terhubung ke tamu itu, dan nama di form RSVP terkunci. |
| `/<slug>?to=<nama>` | Nama dari URL (spasi dirapikan, maks. 100 karakter, ditampilkan sebagai teks biasa). Form RSVP terisi nama itu, tetapi masih bisa diubah. |
| `/<slug>` | Sapaan umum: "Bapak/Ibu/Saudara/i". |
| `?g=` tidak cocok | Diperlakukan seperti tanpa `?g=` (tidak menampilkan error). Format yang jelas salah (bukan 6 karakter dari alfabet kode tamu) tidak dicari ke database. |
| Parameter muncul dua kali | Nilai pertama yang dipakai. |

> Kode tamu memakai parameter `g`, dan nama bebas memakai `to`. Keduanya dipisah agar sistem tidak salah membedakan kode dengan nama (misalnya nama "andi12").

Di mode demo dan preview, hanya `?to=` yang dipakai. Jika kosong, ditampilkan "Nama Tamu".

## 6. Status & Halaman yang Tampil

| Status efektif | `/<slug>` | `/preview/<token>` |
|---|---|---|
| DRAF | 404 "Undangan tidak ditemukan" | Tampil + pita PREVIEW |
| AKTIF | Tampil | Tampil + pita PREVIEW |
| NONAKTIF | Halaman "Undangan ini sedang tidak aktif." + judul | Tampil + pita PREVIEW |
| BERAKHIR | Halaman "Undangan ini sudah berakhir. Terima kasih atas doa dan perhatiannya." + judul | Tampil + pita PREVIEW |
| Template dihapus dari kode | Halaman "Undangan sedang dalam perbaikan. Silakan buka kembali nanti." + judul | Sama |

- **Tidak ditemukan** (DRAF, slug tidak ada atau formatnya salah, token preview salah, template demo tidak ada, URL lain yang tidak dikenal): halaman 404 milik aplikasi (`app/not-found.tsx`) dengan teks *"Undangan tidak ditemukan. Periksa kembali link yang Anda terima."*
- Halaman status bergaya netral (bukan template), tanpa konten undangan dan tanpa musik. Kode HTTP: 404 untuk tidak ditemukan, 200 untuk lainnya. Meta Open Graph-nya hanya berisi judul, tanpa foto.
- Slug dengan huruf besar (`/Budi-Ani`) di-*redirect* permanen (308) ke huruf kecil, dengan `?g=`/`?to=` tetap dibawa.
- Preview undangan DRAF yang kontennya belum lengkap tetap tampil: field kosong disembunyikan template atau memakai placeholder (misalnya foto kosong → bingkai polos dengan inisial).
- Demo: 404 jika slug template tidak ada di registry kode. Template yang nonaktif tetap punya demo ([03](03-template.md) §11). Jika undangan demo kategorinya tidak ada di database (seharusnya selalu dibuat saat API start), 404 + log error, tanpa cadangan `demoContent` dari kode.

### Musik
- `music` di respons API berisi `{ url }` jika `music_enabled` dan `music_id` terisi, selain itu `null`. Musik yang sudah dinonaktifkan di koleksi tetap diputar ([06](06-musik.md) aturan 3).
- Mode demo dan preview tetap memutar musik ([06](06-musik.md) aturan 8).
- **Musik undangan demo:** editor demo (`/admin/kategori/[code]/demo`) punya kartu **"Musik Demo"** berisi dropdown musik + toggle "Musik aktif" dan tombol simpan sendiri, terpisah dari simpan konten. Aturannya sama dengan [06](06-musik.md) aturan 11. Tanpa kunci optimistik `updatedAt`; versi baru dicatat sebagai simpanan tab itu sendiri sehingga simpan konten berikutnya di halaman yang sama tidak dianggap bentrok.

## 7. Alur Render
```
Request /<slug>?g=k7x2p9&to=...
  └─ Next.js server component (app/[slug]/page.tsx)
       ├─ slug huruf besar → 308 ke huruf kecil; format salah → 404 tanpa memanggil API
       ├─ GET {API_INTERNAL_URL}/api/public/invitations/<slug>?g=k7x2p9   (cache: no-store,
       │     dibagi generateMetadata & halaman lewat React cache() dalam satu request)
       ├─ 404 → app/not-found.tsx
       ├─ view bukan "invitation" → StatusPage
       ├─ generateMetadata() → title, description, og:*, twitter:* (URL absolut dari APP_URL)
       └─ InvitationPage → <InvitationRenderer template=... content=... ctx=... music=...>
            ├─ Layout template
            ├─ CoverGate: tampil cover, scroll dikunci
            │    └─ klik "Buka Undangan" → scroll terbuka, musik mulai, gulir ke section berikut
            └─ section aktif sesuai sectionOrder template
```

## 8. Aturan Bisnis
1. API publik **hanya mengirim section yang aktif**, tanpa pembungkus `{ enabled, data }`. Data section nonaktif tidak pernah dikirim ke browser.
2. API publik **tidak** mengirim data internal: nama/WA pemesan, token preview & portal, PIN, harga, pesan WA, catatan pembayaran, daftar tamu lain. Respons dibangun field per field (daftar putih), dan repository hanya membaca kolom yang dibutuhkan halaman.
3. Halaman selalu mengambil data terbaru (`Cache-Control: no-store` di API, `cache: "no-store"` di Next.js), sesuai keputusan "admin simpan, lalu refresh".
4. Meta tag Open Graph:
   - `<title>` = `og:title` = `getPageTitle(ogTitlePrefix, title)`, contoh "The Wedding of Budi & Ani". Awalan disimpan di definisi kategori (`ogTitlePrefix`). Judul kosong (DRAF) → "Undangan Digital".
   - `og:description` = `getOgDescription()`.
   - `og:image` = URL absolut versi JPEG 1200×630: API mencari `og_path` di tabel `media` berdasarkan `mediaId` foto cover milik undangan itu ([05](05-media.md) aturan 6); jika foto cover kosong atau tidak punya versi OG, gambar default template. Selalu disertai `og:image:width`/`height` 1200×630.
   - `og:url` = alamat halaman itu tanpa parameter; `og:type=website`; `twitter:card=summary_large_image`.
   - **Preview** memakai meta yang sama dengan publik. **Demo** memakai judul "Demo Undangan — <nama template>", deskripsi dari konten demo, dan gambar default template.
   - Meta tag ini **tidak** memuat nama tamu, agar preview link sama untuk semua tamu.
   - URL absolut dibuat dari env `APP_URL` web (nilai sama dengan `APP_URL` API), divalidasi saat server Next.js start (`instrumentation.ts`).
   - WhatsApp termasuk bot yang ditunggu Next.js sebelum mengirim HTML, jadi meta tag selalu ada di `<head>`.
5. Semua halaman undangan memasang `noindex, nofollow`, karena undangan bersifat pribadi.
6. Tanggal ditampilkan dalam format Indonesia, contoh "Sabtu, 12 Desember 2026".
7. Tombol Maps membuka `linkMaps` di tab baru. Video YouTube dimuat dengan mode hemat (thumbnail dulu, iframe dimuat saat diklik).
8. Countdown berhenti di 0 dan berganti teks "Acara sedang/telah berlangsung".
9. Halaman harus nyaman di ponsel (target utama), dengan lebar konten maksimal sekitar 480 px di layar lebar.
10. Target performa: Largest Contentful Paint < 2,5 detik di jaringan 4G. Foto cover (elemen LCP) dimuat dengan `loading="eager"` + `fetchPriority="high"`; foto lain `loading="lazy"`. Tetap memakai `<img>` biasa karena gambar sudah dikompres WebP saat upload.
11. **Rate limit** halaman publik (120 request per menit per IP) dipasang di **Nginx** (`limit_req`) saat deployment. API publik dipanggil server Next.js, sehingga di API semua tamu terlihat dengan satu IP; karena itu API publik GET tidak memakai limiter per IP. Endpoint yang dipanggil langsung dari browser (kirim RSVP fitur 09, PIN portal fitur 11) tetap memakai limiter per IP di API.
12. **`rsvp.open`** ([09](09-rsvp.md) aturan 3):
    - Publik: section `rsvp` aktif **dan** belum lewat `rsvp_deadline` **dan** status AKTIF. Fungsi `isRsvpOpen` ada di fitur RSVP dan dipakai juga oleh endpoint kirim RSVP.
    - Preview: section `rsvp` aktif **dan** belum lewat `rsvp_deadline` (status tidak dilihat, agar customer bisa melihat form undangan draf). Kirim tetap simulasi.
    - Demo: selalu terbuka. `maxPax` dari kolom `rsvp_max_pax` undangan demo (default 2).
13. Undangan yang template atau kategorinya sudah tidak ada di kode tampil sebagai halaman "dalam perbaikan" (bukan 404, karena link sudah tersebar), dan API mencatat peringatan di log. Admin sudah melihat tanda merah di daftar undangan ([04](04-undangan.md)).

## 9. API

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/api/public/invitations/:slug?g=` | Lihat bentuk respons di bawah. 404 jika DRAF, demo, atau tidak ada. |
| GET | `/api/public/preview/:token` | Bentuk sama dengan publik, status apa pun. 404 jika token salah. |
| GET | `/api/public/demo/:templateSlug` | Selalu `view: "invitation"`, `slug: null`, `guest: null`. 404 jika template tidak ada di kode. |
| PUT | `/api/admin/categories/:code/demo/music` | `{ musicId, musicEnabled }` (admin). Mengembalikan detail undangan demo. |

Respons publik/preview (`PublicInvitationResult` di `packages/shared/src/types/public-invitation.ts`):

```jsonc
// Undangan ditampilkan
{
  "view": "invitation",
  "status": "AKTIF",                // status efektif
  "categoryCode": "pernikahan",
  "templateSlug": "elegan-01",
  "slug": "budi-ani",
  "title": "Budi & Ani",
  "content": { "cover": { … }, "mempelai": { … } },   // section aktif saja
  "music": { "url": "https://…" } | null,
  "rsvp": { "open": true, "maxPax": 2 },
  "guest": { "name": "Pak Ahmad", "code": "k7x2p9",
             "rsvp": { "attendance": "HADIR", "pax": 2 } | null,   // jawaban sebelumnya (fitur 09 aturan 8)
             "wish": { "message": "…" } | null } | null,             // ucapan sebelumnya (fitur 17 aturan 5)
  "wishes": { "items": [ … ], "nextCursor": "…" | null, "total": 32, "open": true } | null,   // 20 ucapan pertama (fitur 17 aturan 16)
  "og": { "title": "The Wedding of Budi & Ani", "description": "…", "image": "/uploads/…-og.jpg",
          "imageWidth": 1200, "imageHeight": 630 }
}
// Undangan tidak ditampilkan (NONAKTIF / BERAKHIR / template dihapus)
{ "view": "inactive" | "ended" | "unavailable", "title": "Budi & Ani", "pageTitle": "The Wedding of Budi & Ani" }
```

Semua respons `/api/public/*` memakai `Cache-Control: no-store`. Tanpa rate limit di API (aturan 11).

## 10. Struktur Kode
```
apps/api/src/features/public-invitation/
├── public-invitation.routes.ts  public-invitation.controller.ts
├── public-invitation.service.ts      # daftar putih respons, status, rsvp.open (isRsvpOpen dari fitur 09), OG, findGuestByCode + jawaban RSVP sebelumnya
├── public-invitation.repository.ts   # hanya kolom yang dipakai halaman
└── index.ts
apps/api/src/features/invitation/      # PUT …/categories/:code/demo/music (updateDemoMusic)
apps/api/src/features/media/           # mediaService.ogUrlOf()

apps/web/src/app/[slug]/page.tsx, demo/[template]/page.tsx, preview/[token]/page.tsx, not-found.tsx
apps/web/src/instrumentation.ts        # validasi env server saat start
apps/web/src/shared/lib/server-env.ts  # API_INTERNAL_URL, APP_URL
apps/web/src/features/invitation-view/
├── api/            getPublicInvitation(), getPreviewInvitation(), getDemoInvitation()  (server-side, React cache)
├── components/
│   ├── InvitationPage.tsx            # memilih: halaman status atau renderer + pita
│   ├── StatusPage.tsx                # tidak ditemukan / nonaktif / berakhir / dalam perbaikan
│   └── ModeRibbon.tsx                # pita DEMO / PREVIEW
├── lib/            buildInvitationMetadata(), resolveGuest(), resolveSlugRoute(), readGuestNameParam()
└── index.ts
apps/web/src/features/invitation/components/DemoMusicCard.tsx   # kartu "Musik Demo"
apps/web/src/templates/_core/         # renderer, CoverGate, MusicPlayer, hooks

packages/shared/src/
├── invitation/page-title.ts          # getPageTitle(), getDemoPageTitle(), ukuran gambar OG
├── guest/code.ts                     # alfabet & format kode tamu
├── types/public-invitation.ts        # bentuk respons publik
└── schemas/invitation.ts             # updateDemoMusicSchema
```

## 11. Kriteria Penerimaan
- [ ] `/<slug>?g=<kode valid>` menampilkan nama tamu dari database (dibangun di fitur 08).
- [ ] `/<slug>?to=Pak%20Ahmad` menampilkan "Pak Ahmad". Teks berisi tag HTML ditampilkan apa adanya, tidak dieksekusi.
- [ ] `/<slug>` tanpa parameter menampilkan sapaan umum.
- [ ] Undangan DRAF di `/<slug>` → 404; NONAKTIF → halaman tidak aktif; BERAKHIR → halaman berakhir.
- [ ] `/Budi-Ani` diarahkan ke `/budi-ani` dengan parameter yang sama.
- [ ] Link preview menampilkan undangan dalam status apa pun, dengan pita PREVIEW, termasuk draf yang kontennya belum lengkap.
- [ ] Dua link demo dari template berbeda di kategori yang sama menampilkan isi yang sama (dari undangan demo di database) dengan tampilan berbeda.
- [ ] RSVP di demo/preview menampilkan pesan sukses, tetapi tidak menambah data.
- [ ] Section nonaktif tidak tampil, dan datanya tidak ada di respons API publik.
- [ ] Respons API publik tidak memuat data pemesan, token, PIN, maupun pesan WA.
- [ ] Link yang dikirim di WhatsApp menampilkan judul, deskripsi, dan gambar cover. *(meta tag sudah dicek di HTML; preview WhatsApp sungguhan dicek saat deployment dengan domain publik)*
- [ ] Scroll terkunci sampai "Buka Undangan" ditekan.
- [ ] Perubahan konten oleh admin terlihat setelah refresh, tanpa menunggu cache.
- [ ] Musik demo bisa dipilih di editor demo dan diputar di semua link demo kategori itu.

## 12. Pertanyaan Terbuka
- Tidak ada. Keputusan ada di [00-kuesioner-fitur-07.md](../00-kuesioner-fitur-07.md).
