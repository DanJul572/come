# Kuesioner Fitur 07 — Tampilan Undangan (Publik, Demo, Preview)

> Spesifikasi [features/07-tampilan-undangan.md](features/07-tampilan-undangan.md) sudah menjelaskan tiga mode
> tampilan, sapaan tamu, halaman status, Open Graph, dan alur render. Saat dicocokkan dengan model data dan kode
> fitur 01–06, ada beberapa hal yang belum diputuskan, bertentangan, atau bergantung pada fitur 08/09. Setiap
> pertanyaan disertai **rekomendasi**; cukup tulis *"setuju"* jika sependapat. Setelah kuesioner ini dijawab,
> spesifikasi 07 diperbarui lalu pembangunan dimulai.

---

## Kondisi Sekarang

| Bagian | Rencana di dokumen | Kondisi di kode |
|---|---|---|
| API publik `/api/public/*` | 3 endpoint (publik, demo, preview), rate limit 120/menit/IP | Belum ada. `app.ts` hanya punya `/api/auth` dan `/api/admin` |
| Halaman `/<slug>` | Undangan publik + halaman status | Belum ada (`app/page.tsx` masih placeholder) |
| Halaman `/preview/<token>` | Undangan status apa pun + pita PREVIEW | Belum ada → tombol "Buka Preview" di admin masih 404 |
| Halaman `/demo/<template>` | Undangan demo dari database | **Sudah ada**, tetapi memakai `demoContent` dari kode dan `music={null}` (`features/invitation-view/lib/demo.ts`) |
| Renderer, `CoverGate`, `MusicPlayer`, `ModeRibbon`, `readGuestNameParam`, `getGuestDisplayName` | `_core` + `invitation-view` | **Sudah ada** sejak fitur 03 |
| `useRsvpForm` | Kirim di mode publik, simulasi di demo/preview | **Sudah ada**, tetapi endpoint `POST …/rsvp` baru dibuat fitur 09 |
| Tabel `guests` (kode `?g=`) | Fitur 08 | Belum ada |
| `getTitle`, `getOgDescription`, `getOgImage`, `getEffectiveStatus` | `packages/shared` | **Sudah ada**. Awalan judul "The Wedding of" **belum ada** di definisi kategori |
| Alamat publik web (untuk `og:image`/`og:url` absolut) | — | API punya `APP_URL`, web **tidak** punya (hanya `API_INTERNAL_URL`) |
| Slug terlarang (`admin`, `demo`, `preview`, `kelola`, …) | Fitur 04 | **Sudah ada** di `RESERVED_SLUGS` |
| Pilihan musik undangan demo | Fitur 07 (keputusan C3 kuesioner 06) | Belum ada; editor demo tidak punya pengaturan musik |

---

## A. API Publik

### A1. Bentuk respons & data yang dikirim
Aturan 1–2 melarang data internal bocor ke browser. Cara paling aman adalah **daftar putih**: respons dibangun
field per field, bukan dengan menghapus field dari baris database.

**Rekomendasi:**

```jsonc
// GET /api/public/invitations/:slug?g=   (status AKTIF)
{
  "status": "AKTIF",
  "categoryCode": "pernikahan",
  "templateSlug": "elegan-01",
  "slug": "budi-ani",
  "title": "Budi & Ani",
  "content": { /* section aktif saja, bentuk { cover: {...data}, ... } */ },
  "music": { "url": "https://…" } | null,
  "rsvp": { "open": true, "maxPax": 2 },
  "guest": { "name": "Pak Ahmad", "code": "k7x2p9" } | null,
  "og": { "title": "The Wedding of Budi & Ani", "description": "…", "image": "/uploads/…og.jpg" }
}
```

- `content` dikirim **tanpa** pembungkus `{ enabled, data }` (memakai `pickEnabledSections` yang sudah dipakai demo).
- `og.image` berupa path relatif; web yang menjadikannya URL absolut (lihat C3).
- Status NONAKTIF/BERAKHIR: `200` dengan `{ status, title }` saja. DRAF atau slug tidak ada: `404 NOT_FOUND`.
- Preview memakai bentuk yang sama dengan status apa pun; demo sama tetapi `slug: null`, `guest: null`.
- Semua respons publik memakai `Cache-Control: no-store` (aturan 3).
- Test integrasi memastikan kunci seperti `customerName`, `customerPhone`, `portalToken`, `previewToken`, `portalPinEncrypted`, `waMessage`, dan isi section nonaktif **tidak** muncul di respons.

**Jawaban:** ya, saya setuju.


### A2. Rate limit 120 request/menit per IP
Halaman undangan dirender di **server Next.js**, jadi yang memanggil `GET /api/public/...` adalah server Next.js,
bukan browser tamu. Akibatnya semua tamu terlihat dengan **satu IP yang sama** (IP container `web`), dan limit
per IP di API akan memblokir semua tamu sekaligus saat undangan ramai dibuka (misalnya dibagikan ke grup WA).

Pilihan:
- **(a)** Next.js meneruskan IP tamu lewat header, dan API mempercayainya hanya dari jaringan internal. Rumit dan mudah salah konfigurasi (IP palsu).
- **(b)** Rate limit halaman publik dipasang di **Nginx** (`limit_req`) saat tahap deployment, karena Nginx melihat IP asli. API publik GET **tanpa** limiter per IP. Endpoint yang dipanggil langsung dari browser (kirim RSVP fitur 09, PIN portal fitur 11) tetap memakai limiter per IP di API.

**Rekomendasi:** **(b)**. Dicatat di [01-arsitektur.md](01-arsitektur.md) bagian Nginx dan spesifikasi 07 §9
disesuaikan. Token preview 32 karakter acak dan slug publik memang bukan rahasia, jadi risiko tanpa limiter di
API kecil.

**Jawaban:** ya, saya setuju.


### A3. Undangan yang templatenya sudah dihapus dari kode
Undangan aktif bisa merujuk template yang `is_available = false` (fitur 03/04). Web tidak bisa merendernya karena
kode templatenya tidak ada.

**Rekomendasi:** halaman status netral *"Undangan sedang dalam perbaikan. Silakan buka kembali nanti."* (bukan
404, karena link sudah tersebar), dan API/web mencatat peringatan di log. Berlaku untuk `/<slug>` dan
`/preview/<token>`. Admin sudah melihat tanda merah di daftar undangan (fitur 04).

**Jawaban:** ya, saya setuju.


### A4. Parameter `?g=` sebelum fitur 08 & kombinasi `?g=` + `?to=`
Tabel `guests` baru dibuat di fitur 08, jadi kode tamu belum bisa dicocokkan. Selain itu, spesifikasi belum
mengatur link yang berisi `?g=` **dan** `?to=` sekaligus.

**Rekomendasi:**
- Fitur 07 menyiapkan alurnya: API menerima `?g=` dan mengembalikan `guest: null` sampai fitur 08 mengisi pencariannya (satu fungsi `findGuestByCode` yang sementara selalu `null`).
- Urutan prioritas: `?g=` yang **cocok** → nama dari database; jika tidak cocok atau tidak ada → `?to=` jika ada; jika tidak → sapaan umum.
- Format kode yang jelas salah (bukan 6 karakter dari alfabet kode tamu) langsung dianggap tidak cocok tanpa query database.

**Jawaban:** ya, saya setuju.


### A5. Form RSVP di halaman publik sebelum fitur 09
`useRsvpForm` di mode publik memanggil `POST /api/public/invitations/:slug/rsvp`, yang baru dibuat fitur 09.
Sampai saat itu, tamu yang mengisi RSVP akan mendapat pesan "Gagal mengirim".

**Rekomendasi:** fitur 07 sudah menghitung `rsvp.open` sesuai aturan 3 fitur 09 (status AKTIF, section `rsvp`
aktif, belum lewat `rsvp_deadline`) agar form tertutup dengan benar. Kirim RSVP dibiarkan gagal sampai fitur 09,
karena aplikasi belum dipakai customer sungguhan. Dicatat di spesifikasi 07 sebagai "bagian yang menunggu fitur
lain", seperti tabel di spesifikasi 04.

**Jawaban:** ya, saya setuju.


---

## B. Halaman Web

### B1. Slug dengan huruf besar & URL yang diketik manual
Slug selalu huruf kecil, tetapi orang bisa mengetik `domain.com/Budi-Ani`.

**Rekomendasi:** `/<slug>` yang mengandung huruf besar di-*redirect* permanen (308) ke versi huruf kecil, dengan
query `?g=`/`?to=` tetap dibawa. Slug yang formatnya tidak valid langsung 404 tanpa memanggil API. Slug terlarang
tidak perlu dicek ulang karena rute `/admin`, `/demo`, `/preview`, dll. selalu didahulukan Next.js.

**Jawaban:** ya, saya setuju.


### B2. Halaman status & halaman 404
**Rekomendasi:**
- **Tidak ditemukan** (DRAF, slug tidak ada, token preview salah, template demo tidak ada): halaman 404 netral milik aplikasi (`app/not-found.tsx`), bukan halaman bawaan Next.js. Teks: *"Undangan tidak ditemukan. Periksa kembali link yang Anda terima."*
- **Nonaktif**: *"Undangan ini sedang tidak aktif."* + judul acara.
- **Berakhir**: *"Undangan ini sudah berakhir. Terima kasih atas doa dan perhatiannya."* + judul acara.
- Ketiganya bergaya netral (bukan template), tanpa konten undangan, tanpa musik, `noindex`, dan kode HTTP: 404 untuk tidak ditemukan, 200 untuk nonaktif/berakhir (Next.js tidak mendukung kode lain dengan mudah, dan bagi tamu hasilnya sama).
- Meta Open Graph halaman status hanya berisi judul acara, tanpa foto.

**Jawaban:** ya, saya setuju.


### B3. Preview undangan DRAF yang kontennya belum lengkap
Konten DRAF boleh kosong sebagian (nama, tanggal, foto, daftar acara). Preview harus tetap terbuka tanpa error.

**Rekomendasi:** preview merender konten apa adanya. Setiap section `elegan-01` diperiksa agar field kosong
disembunyikan atau memakai placeholder netral (misalnya foto kosong → bingkai polos yang sudah ada di `Photo`),
dan diberi test render dengan konten default kosong (`defaults.ts`). Tidak ada pesan "konten belum lengkap" di
halaman preview; itu tugas editor admin.

**Jawaban:** ya, saya setuju.


### B4. Performa foto cover (aturan 10, LCP < 2,5 detik)
Komponen `Photo` di `elegan-01` memakai `loading="lazy"` untuk semua foto, termasuk foto cover yang langsung
terlihat. Ini memperlambat LCP.

**Rekomendasi:** `Photo` mendapat prop `priority` yang memasang `loading="eager"` + `fetchPriority="high"`, dipakai
oleh foto cover. Tetap memakai `<img>` biasa (bukan `next/image`), karena gambar sudah dikompres WebP saat upload
(fitur 05) dan disajikan dari `/uploads`. Aturan ini ditulis di panduan template ([03](features/03-template.md)).

**Jawaban:** ya, saya setuju.


---

## C. Open Graph (preview link WhatsApp)

### C1. Awalan judul "The Wedding of"
Aturan 4 meminta `og:title` = judul dengan awalan dari kategori, tetapi definisi kategori belum punya awalan itu.

**Rekomendasi:** tambah field `ogTitlePrefix` di definisi kategori (`"The Wedding of"` untuk Pernikahan), dan
helper `getOgTitle(category, title)` di `packages/shared`. Judul kosong (DRAF) → `og:title` dan `<title>` =
*"Undangan Digital"*. `<title>` halaman sama dengan `og:title`.

**Jawaban:** ya, saya setuju.


### C2. Open Graph untuk link demo dan preview
Spesifikasi hanya mengatur meta untuk halaman publik, padahal link demo dan preview juga dikirim lewat WhatsApp.

**Rekomendasi:**
- **Preview:** sama dengan publik (judul, deskripsi, foto cover), agar customer melihat preview link yang nanti dilihat tamu.
- **Demo:** `og:title` = *"Demo Undangan — Elegan 01"*, deskripsi dari konten demo, gambar = gambar default template (bukan foto demo), agar customer langsung tahu itu contoh template.
- Semua tetap `noindex, nofollow`.

**Jawaban:** ya, saya setuju.


### C3. Alamat publik untuk URL absolut
`og:image` dan `og:url` wajib URL absolut (`https://domain.com/...`), sedangkan web belum tahu alamat publiknya.

**Rekomendasi:** env baru `APP_URL` di web (nilai sama dengan `APP_URL` API), divalidasi saat start dan dipakai
sebagai `metadataBase` Next.js. Ditambahkan ke `.env.example`, `docker-compose.yml`, dan `Dockerfile` (build arg
tidak diperlukan karena metadata dibuat saat request). Meta yang dipasang: `og:title`, `og:description`,
`og:image` (+ `og:image:width`/`height` 1200×630 jika versi OG ada), `og:url` (link publik tanpa parameter),
`og:type=website`, `twitter:card=summary_large_image`.

**Jawaban:** ya, saya setuju.


---

## D. Demo dari Database

### D1. Sumber data `/demo/<template>`
**Rekomendasi:**
- `GET /api/public/demo/:templateSlug`: template harus ada di registry kode (aktif atau tidak, sesuai keputusan fitur 03 §11), lalu API mengambil undangan demo kategori template itu.
- Jika undangan demo kategori itu tidak ada (seharusnya tidak terjadi karena dibuat saat API start): 404 + log error, **tanpa** cadangan `demoContent` dari kode.
- `getDemoView` di `invitation-view/lib/demo.ts` diganti pemanggilan API; komentar "TEMPORARY" dihapus.
- Demo: `rsvp.open = true` selalu dan `maxPax` dari kolom `rsvp_max_pax` undangan demo (default 2).

**Jawaban:** ya, saya setuju.


### D2. Pilihan musik undangan demo (keputusan C3 fitur 06)
Editor demo (`/admin/kategori/[code]/demo`) tidak punya tab Pengaturan, dan `PUT …/settings` menolak demo.

**Rekomendasi:**
- Endpoint baru `PUT /api/admin/categories/:code/demo/music` dengan body `{ musicId, musicEnabled }` dan aturan yang sama dengan [06](features/06-musik.md) aturan 11 (musik lain harus aktif, musik yang sudah dipilih boleh tetap walau nonaktif, toggle menyala wajib ada `musicId`).
- Di editor demo ditambah kartu kecil **"Musik Demo"** berisi `MusicSelect` + toggle "Musik aktif" (komponen yang sama dengan tab Pengaturan) dan tombol simpan sendiri, terpisah dari simpan konten.
- Tanpa kunci optimistik `updatedAt` (sama seperti ubah musik di koleksi), agar tidak bentrok dengan simpan konten demo.
- `usedCount` musik sudah menghitung undangan demo (keputusan A3 fitur 06), jadi tidak ada perubahan di koleksi musik.

**Jawaban:** ya, saya setuju.


### D3. RSVP & status di mode preview
Preview bisa dibuka untuk undangan DRAF/NONAKTIF/BERAKHIR. Jika `rsvp.open` dihitung seperti publik, form RSVP di
preview hampir selalu tertutup (karena belum AKTIF), sehingga customer tidak bisa melihat bentuk formnya.

**Rekomendasi:** di preview, `rsvp.open` hanya melihat section `rsvp` aktif dan `rsvp_deadline` (tidak melihat
status), lalu kirim tetap simulasi. Jadi customer melihat form seperti yang nanti dilihat tamu, dan melihat
"Konfirmasi kehadiran sudah ditutup" jika batas RSVP memang sudah lewat.

**Jawaban:** ya, saya setuju.


---

## E. Admin

### E1. Tombol ke halaman undangan
**Rekomendasi:** selain "Buka Preview" yang sudah ada, halaman detail undangan mendapat tombol **"Buka Undangan"**
(link publik, tab baru) yang hanya tampil saat status efektif AKTIF. Tidak ada perubahan lain di dashboard.

**Jawaban:** ya, saya setuju.


---

## F. Lingkup & Pengujian

### F1. Pembagian tahap
**Rekomendasi:** **satu commit** (seperti fitur 06): API publik (3 endpoint) + halaman publik, preview, demo dari
database + halaman status & 404 + Open Graph + musik demo + test + dokumen. Jika di tengah jalan ternyata terlalu
besar, musik demo (D2) dipisah sebagai 07b.

**Jawaban:** ya, saya setuju.


### F2. Pengujian
**Rekomendasi:**
- **Test integrasi API:** hanya section aktif yang dikirim, data internal tidak bocor (A1), status DRAF/AKTIF/NONAKTIF/BERAKHIR di publik vs preview, `music` null/terisi (termasuk musik nonaktif tetap dikirim), `rsvp.open`, demo per template, template tidak tersedia (A3), endpoint musik demo (D2).
- **Unit test web:** pembuat metadata/OG, urutan prioritas `?g=`/`?to=`, redirect huruf besar, pemilihan halaman status, render setiap section dengan konten kosong (B3).
- **Cek manual oleh saya:** halaman publik, preview, dan demo tidak butuh login, jadi saya bisa memeriksa HTML dan meta tag lewat server dev.
- **Cek manual oleh Anda:** tampilan di ponsel, musik setelah "Buka Undangan", kartu Musik Demo di editor (butuh login admin).
- **Belum bisa diuji lokal:** preview link WhatsApp sungguhan, karena WhatsApp hanya bisa mengambil meta dari domain publik. Dicek saat deployment.
- Dokumen yang diperbarui: spesifikasi 07 v2, catatan di 04 (tombol preview & demo selesai), 06 (kriteria fitur 07), 09 (rsvp.open & preview), 01-arsitektur (rate limit Nginx, env `APP_URL` web), dan `riwayat-commit.md`.

**Jawaban:** ya, saya setuju.
