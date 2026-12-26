# Riwayat Commit

Gambaran garis besar setiap commit: apa yang dibuat, di mana letaknya, dan hal yang masih terbuka. Detail kode dibaca langsung dari repository (`git show <hash>`). Kebutuhan bisnis ada di [`docs/features/`](features/).

Commit terbaru di atas. Setiap commit baru menambah satu entri dengan format yang sama.

---

## `7b9f382` — Template Langit Biru (sky blue dan putih)

**Tanggal:** 26 Desember 2026 · **Kebutuhan:** [`features/03-template.md`](features/03-template.md)

**Garis besar**
- **Template baru `langit-biru`** (`apps/web/src/templates/pernikahan/langit-biru/`): minimalis seperti Hitam Putih, warna sky blue dan putih, font Josefin Sans + Mulish, tanpa ornamen. Terdaftar di registry shared (gaya Minimalis), `templateLoaders`, dan peta pemakaian di `invitation.test.ts`.
- **Satu gagasan:** bidang langit dan bidang putih bertemu di garis horizon, dan satu lingkaran "matahari" di garis itu menjadi tombol Buka Undangan. Penutup mengulangnya dengan matahari setengah terbenam.
- **Setiap section punya susunan sendiri**, jadi tidak ada komponen `SectionHeading` bersama: tanggal cover vertikal di tepi kanan, foto mempelai pria menempel di kiri dan wanita di kanan, hitung mundur dengan satu angka hari yang besar, tanggal acara di kolom kiri, love story bergeser kiri-kanan, judul galeri vertikal, dan pilihan RSVP berupa tiga lingkaran.
- **Cover berfoto:** foto mengisi bidang langit tanpa teks di atasnya, dan nama pindah ke bidang putih. Ukuran nama mengikuti panjang nama panggilan (`nameSizeClass`).
- **Gambar** `public/templates/langit-biru/thumbnail.jpg` (600×800, cover demo) dan `og-default.jpg` (1200×630) dibuat dengan Chrome headless.
- **Dicek di browser:** 375×812 (seluruh halaman, termasuk foto, video, live streaming, QRIS, dan kado) dan 360×640, tanpa scroll ke samping, nama panjang, validasi dan sukses RSVP. Typecheck web, test shared (246), web (220), dan API (337) lolos.

**Masih terbuka**
- Template masuk database dengan harga 0 dan nonaktif; admin perlu mengisi harga dan mengaktifkannya.

---

## `6b3b757` — Script update library (npm-check-updates)

**Tanggal:** 24 Desember 2026 · **Kebutuhan:** permintaan langsung (tanpa spesifikasi)

**Garis besar**
- `npm-check-updates` di devDependencies root, dengan tiga script di `package.json` root: `pnpm deps:check` (hanya melihat), `pnpm deps:update` (minor dan patch, lalu install), `pnpm deps:update:major` (termasuk major, lalu install).
- Script melewati versi yang umurnya belum satu hari (`--cooldown 1`) dan tidak menyentuh versi pnpm di `packageManager`.
- `deps:update:major` mengecualikan `prisma` dan `@prisma/*`: `prisma` sudah 8.0.1, tetapi `@prisma/client` dan `@prisma/adapter-pg` masih 7.10.1. Hapus pengecualian ini setelah ketiganya punya versi 8.
- `deps:update` dijalankan. API: `express-rate-limit` 8.7.6, `helmet` 8.3.1, `tsx` 4.23.16. Web: `next` 16.5.3, `lucide-react` 1.96.0, `react-hook-form` 7.94.0, `@hookform/resolvers` 7.0.26, `@tanstack/react-query` 5.108.9, `@types/react` 19.3.4.
- Dicek setelah update: typecheck, test shared (244), web (211), dan API (337), build api dan web lolos; halaman publik, demo, form pesan, dan login admin terbuka normal di development.

**Masih terbuka**
- Update major belum dijalankan: `helmet` 9 dan `typescript` 7.
- Halaman admin setelah login belum dicek di browser, dan image Docker belum dibangun dengan versi baru.

---

## `9d30f39` — Versi Node naik ke 26

**Tanggal:** 19 Desember 2026 · **Kebutuhan:** permintaan langsung (tanpa spesifikasi)

**Garis besar**
- Node 26 (stabil terbaru; v27 masih alpha) menggantikan 24 di `.nvmrc`, `.node-version`, `engines.node` (`^26`), `ARG NODE_VERSION` di `Dockerfile`, dan komentar `engineStrict` di `pnpm-workspace.yaml`.
- `@types/node` `^26.6.12` di api dan web; `target: "node26"` di `apps/api/tsup.config.ts`.
- Dokumen: README, `docs/setup/README.md`, dan `docs/setup/01-prasyarat.md`. Prasyarat kini menyebut `npm install -g corepack`, karena sejak Node 25 Corepack tidak lagi ikut terpasang bersama Node, dan dengan nvm Corepack/pnpm terpasang per versi Node.
- Catatan lama "pnpm 12 gagal jalan di Node 26" (entri `6efc41f`) ternyata karena pnpm/Corepack belum dipasang untuk Node 26 di nvm, bukan karena pnpm-nya.
- Dicek di Node 26.15.1 + pnpm 12.10.1: `pnpm install`, typecheck, test shared (244), web (211), dan API (337, dengan database development termasuk migrasi Prisma), build api dan web lolos.

**Masih terbuka**
- Prisma 7.10.1 memberi peringatan saat install bahwa resminya hanya mendukung Node sampai 24. Generate, migrasi, dan semua test API tetap lolos di Node 26; Prisma yang resmi mendukung Node 26 baru 8.0.0 dan masih RC.
- Image Docker `node:26` belum dibangun.

---

## `e13b46e` — Ucapan & doa tahap 3: kelola di admin dan portal

**Tanggal:** 17 Desember 2026 · **Kebutuhan:** [`features/17-ucapan.md`](features/17-ucapan.md) (§10 tahap 3)

**Garis besar**
- **Fitur web `apps/web/src/features/wish/`** (pola sama dengan RSVP):
  - `api/wish.api.ts`: daftar, ringkasan, sembunyikan/tampilkan, hapus, dan link CSV, untuk scope admin dan portal.
  - `queries/`: `useWishes`, `useWishesInfinite`, `useWishSummary`, `useUpdateWish`, `useDeleteWish`. Setiap perubahan memuat ulang daftar dan ringkasan undangan itu.
- **`WishManager`:**
  - Baris ringkas "32 ucapan · 2 disembunyikan", tombol Unduh CSV, pencarian nama/isi, dan filter Semua/Tampil/Tersembunyi.
  - Mulai 1024 px berupa tabel dengan pagination bersama. Di bawahnya kartu yang dimuat saat digulir, dengan tombol aksi 44 px dan tombol ↑.
  - Setiap ucapan menampilkan nama, "Tidak terdaftar", badge "Tersembunyi", waktu, dan teks yang dipotong 3 baris (`WishText` dari `_core`). Di tabel, waktu diletakkan di bawah nama agar kolom ucapan tetap lebar di samping sidebar admin, dan tombol aksi bertumpuk sampai layar cukup lebar. Tombolnya Sembunyikan/Tampilkan dan Hapus, dengan dialog yang menyebut nama pengirim.
  - Mode `readOnly` (portal BERAKHIR) hanya untuk melihat dan mengunduh.
- **Admin:** tab **Ucapan** setelah RSVP di `InvitationDetailView` (`?tab=ucapan`). Undangan demo tetap tanpa tab.
- **Portal:** tab Kehadiran mendapat pilihan **Konfirmasi | Ucapan** (`PortalAttendanceTab`, lebar penuh di ponsel), disimpan di `?view=ucapan`. Pilihan ini dibuang dari URL saat pindah ke tab lain.
- **Test:** `features/wish/wish.test.ts` (prefix endpoint, baris ringkas, pembacaan `?view=`). Typecheck dan semua test shared, API, dan web lolos.

- **Dicek di browser** dengan data uji di database development (undangan `uji-ucapan`, 26 ucapan, 3 tersembunyi):
  - Admin di 1024 px: tabel tanpa geser ke samping, pagination 10 per halaman, filter Tersembunyi, Sembunyikan/Tampilkan memperbarui ringkasan, dan dialog hapus menyebut nama.
  - Admin di 375 px: kartu dengan tombol 44 px, dimuat 10 → 20 → 26 saat digulir tanpa duplikat.
  - Portal di 375 px: pilihan Konfirmasi | Ucapan, `?view=ucapan` bertahan setelah dimuat ulang dan hilang saat pindah tab. Customer bisa menyembunyikan dan menampilkan lagi.
  - Halaman undangan publik (sisa tahap 2): kotak memuat 20 lalu 3 ucapan berikutnya, tanpa duplikat dan tanpa ucapan tersembunyi, dan halaman tidak ikut tergulir.

**Masih terbuka**
- Mode baca saja portal (undangan BERAKHIR) dan CSV baru diuji lewat test, belum dibuka di browser.
- Data uji ada di database development dan sengaja dibiarkan. Akun, link portal, dan PIN-nya dicatat di `.claude/data-uji-ucapan.md` (tidak masuk git). Section Galeri undangan uji dimatikan karena foto demo tidak lolos validasi aktivasi.

---

## `0be375b` — Katalog tahap 3: halaman /katalog dan halaman utama

**Tanggal:** 17 Desember 2026 · **Kebutuhan:** [`features/18-katalog-gaya.md`](features/18-katalog-gaya.md) (§10 tahap 3)

**Garis besar**
- **`lib/catalog.ts`** (fitur landing): `pickLandingTemplates` (≤ 8 tampil semua; lebih dari itu unggulan, atau 8 pertama jika belum ada), `styleOptions`/`categoryOptions` dengan jumlah, `readCatalogFilter` (nilai `?kategori=`/`?gaya=` yang tidak dikenal atau tanpa template dianggap *Semua*), `filterCatalog`, `catalogHref`.
- **`Catalog.tsx`** kini server component: `FeaturedCatalog` untuk halaman utama ("Template pilihan", tautan "Cari berdasarkan gaya", tombol "Lihat semua template (N)") dan `CatalogBrowser` untuk `/katalog` (chip berupa tautan, mengetuk chip terpilih kembali ke *Semua*, jumlah template). Chip turun ke baris berikutnya, tidak digeser ke samping, agar chip terpilih selalu terlihat di ponsel.
- **Rute `/katalog`** (`app/(site)/katalog/page.tsx` + `CatalogPage`): judul "Semua Template", canonical `/katalog`, masuk `sitemap.xml`. Tautan "Template" di header menuju `/katalog`.
- **Admin › Template:** saklar Unggulan dipindah dari kolom sendiri ke kolom Status, di bawah saklar Aktif. Dengan kolom sendiri, tabel di 1280 px lebih lebar 127 px dari ruangnya dan harus digeser.
- **Dokumen:** catatan "Sejak fitur 18" di fitur 14, fitur 18 di `00-overview.md`, spesifikasi 18 §8 (chip dan letak saklar).
- **Test:** `lib/catalog.test.ts` (16 test). Typecheck dan semua test shared, API, dan web lolos.
- **Dicek di browser** (template diaktifkan sementara di database development, lalu dikembalikan ke harga 0, nonaktif, bukan unggulan):
  - Halaman utama 375 px: tanpa unggulan tampil 8 template pertama + "Lihat semua template (10)"; dengan 3 unggulan hanya ketiganya tampil; tanpa geser ke samping.
  - `/katalog?gaya=floral` 375 px: 4 template, chip Floral & Alam terpilih dan terlihat; Kembali dari demo mempertahankan filter.
  - Admin 1280 px: tabel muat tanpa geser; template ke-9 ditolak dengan pesan di bawah saklarnya; setelah satu unggulan dimatikan, template lain bisa ditandai dan pesan hilang.

**Masih terbuka**
- Chip kategori di `/katalog` baru diuji lewat test, karena baru ada satu kategori.
- Pembagian gaya ke-10 template bisa disesuaikan setelah dilihat pemilik usaha (spesifikasi §12).

---

## `487e742` — Katalog tahap 2: template unggulan

**Tanggal:** 17 Desember 2026 · **Kebutuhan:** [`features/18-katalog-gaya.md`](features/18-katalog-gaya.md) (§10 tahap 2)

**Garis besar**
- **Database:** kolom `templates.is_featured` (default `false`) dan CHECK `NOT is_featured OR is_available`; migrasi `20261217150000_template_featured`.
- **API** (`features/template/`):
  - `PUT /api/admin/templates/:slug` menerima `isFeatured`. Menandai template ke-9 ditolak 422 di `isFeatured` ("Maksimal 8 template unggulan…"); template yang dihapus dari kode ditolak 409. Batas dihitung dari semua template, aktif maupun tidak, dan hanya dicek saat template baru ditandai.
  - Menonaktifkan template tidak mencabut tanda unggulan. Sinkronisasi mencabutnya saat template dihapus dari kode.
  - `isFeatured` di `TemplateSummary` dan `CatalogTemplate`. Konstanta `FEATURED_TEMPLATE_LIMIT` dan pesan galat ada di `@come/shared`.
- **Web:** kolom **Halaman utama** di halaman admin Template (saklar Unggulan/Biasa, nonaktif untuk template yang dihapus dari kode). Galat perubahan unggulan tampil di bawah saklarnya sendiri, bukan di bawah saklar Aktif.
- **Dokumen:** `02-model-data.md` §2.4.
- **Test:** 6 test unggulan di `template.test.ts` (tandai/cabut, tetap unggulan saat nonaktif, batas 8, template dihapus, sinkronisasi, CHECK). Typecheck dan semua test shared, API, dan web lolos.

**Masih terbuka**
- Halaman utama belum memakai tanda unggulan; itu tahap 3 bersama `/katalog`.
- Batas 8 dicek tanpa kunci (lihat spesifikasi §7).

---

## `b090ffa` — Katalog tahap 1: gaya template

**Tanggal:** 17 Desember 2026 · **Kebutuhan:** [`features/18-katalog-gaya.md`](features/18-katalog-gaya.md) (§10 tahap 1) · **Keputusan:** [`00-kuesioner-fitur-18.md`](00-kuesioner-fitur-18.md)

**Garis besar**
- **Dokumen:** kuesioner fitur 18 (semua rekomendasi disetujui) dan spesifikasi `features/18-katalog-gaya.md`. Langkah membuat template (03) dan kategori (02) menyebut gaya.
- **Kontrak kategori** (`packages/shared/src/categories/`): `TemplateStyle { code, label }` dan `styles` di `CategoryDefinition`; `defineCategory` menyimpan kode gaya sebagai literal.
- **Gaya Pernikahan** (`pernikahan/styles.ts`): Elegan, Minimalis, Floral & Alam, Tradisional, Ilustrasi & Kekinian.
- **Registry template:** setiap template punya `styles` (1–3, gaya utama dulu). TypeScript menolak kode gaya di luar kategorinya; `checkTemplateMeta` menolak jumlah salah, duplikat, dan kode tidak dikenal. `getTemplateStyles(slug)` memberi kode + label.
- **API:** `styles` di `TemplateSummary` (admin) dan `CatalogTemplate` (katalog publik). Tidak ada perubahan database.
- **Web:** kartu katalog menampilkan gaya di atas nama ("ELEGAN · FLORAL & ALAM"), dengan kategori di depannya hanya jika ada lebih dari satu kategori (`lib/catalog.ts`). Halaman admin Template menampilkan gaya sebagai badge.
- **Test:** aturan gaya di `templates.test.ts`, bentuk respons di `template.test.ts` (API), `lib/catalog.test.ts` (web). Typecheck dan test shared, API (template, kategori), dan web lolos.

**Masih terbuka**
- Tanda unggulan (tahap 2) dan halaman `/katalog` (tahap 3) belum ada.

---

## `7624198` — Ucapan & doa tahap 2: tampilan di template

**Tanggal:** 17 Desember 2026 · **Kebutuhan:** [`features/17-ucapan.md`](features/17-ucapan.md) (§10 tahap 2)

**Garis besar**
- **Section `Ucapan`** di ke-10 template (`sections/Ucapan.tsx`), menggantikan `WishSectionPending` (dihapus). Isinya: judul, teks pengantar, form, lalu jumlah dan kotak daftar. Judul, kelas form, label, dan input mengikuti section RSVP template itu.
- **`_core` web:**
  - `hooks/useWishes.ts`: state form dan daftar. Tamu terdaftar (`?g=`) melihat ucapannya sendiri di form dan tombol "Perbarui Ucapan", tanpa menambah jumlah. Link bebas mengosongkan pesan setelah terkirim. Ucapan yang tersembunyi (`listed: false`) tidak masuk daftar. 403 mengganti form dengan "Ucapan sudah ditutup". Demo dan preview hanya mensimulasikan kiriman.
  - `components/WishForm.tsx`: form bersama dengan kelas dari template, penghitung "n/500" yang dihitung setelah perapian, dan honeypot sendiri (`RsvpHoneypot` sekarang punya prop `id`).
  - `components/WishList.tsx`: kotak bergulir sendiri (`--tpl-wish-height`, bawaan 420 px, `overscroll-behavior: contain`, `role="region"` yang bisa difokus). Halaman berikutnya dimuat 20-20 lewat IntersectionObserver di dalam kotak, dengan tombol "Muat lebih banyak" sebagai cadangan, "Gagal memuat. Coba lagi", dan tanpa duplikat.
  - `components/WishText.tsx`: potong 4 baris; "Selengkapnya"/"Tutup" hanya muncul jika teks benar-benar terpotong (diukur ulang saat lebar berubah).
  - `lib/relative-time.ts`: "baru saja", "n menit/jam/hari lalu", lalu tanggal WIB mulai 7 hari.
  - `components/wishes.css`: tampilan dasar. Tiap `theme.css` mengatur variabel `--tpl-wish-*` (garis, latar, sudut, warna aksen dan nama).
- **ViewContext** membawa `wishes` (dengan `pagePath`: endpoint undangan per slug, endpoint preview per token, `null` di demo) dan `guest.wish`. Route preview meneruskan tokennya ke `InvitationPage`.
- **Spesifikasi §8–§9** dicatat: form ucapan adalah komponen `_core`, bukan digambar tiap template.
- **Test:** `relative-time.test.ts`, render ucapan per template di `render.test.ts` (urutan setelah RSVP, form, jumlah, nama di-escape, region, id honeypot unik, tamu terdaftar, ditutup, section mati), dedup daftar, dan `wishesPagePath`.
- **Dicek di browser** (demo ke-10 template, 375×812 dan 360×640): tanpa scroll ke samping, kotak daftar bergulir sendiri, "Selengkapnya"/"Tutup" berfungsi, kiriman demo muncul paling atas dengan "baru saja" dan jumlah bertambah.

**Masih terbuka**
- Memuat halaman berikutnya (lebih dari 20 ucapan) baru diuji lewat test, belum di browser, karena demo hanya punya 6 ucapan contoh.
- Tab Ucapan admin dan pilihan Konfirmasi | Ucapan di portal belum ada (tahap 3).

---

## `93ed9b7` — Ucapan & doa tahap 1: data dan API

**Tanggal:** 17 Desember 2026 · **Kebutuhan:** [`features/17-ucapan.md`](features/17-ucapan.md) (§10 tahap 1)

**Garis besar**
- **Section `ucapan`** ("Ucapan & Doa", opsional, default aktif, satu field `teksPengantar`) di `packages/shared/src/categories/pernikahan/sections.ts`, ikut di `defaults.ts` (demo) dan `starter.ts` (pesanan online). Di ke-10 template urutannya langsung setelah `rsvp`. Form Konten admin dan portal mendapat `UcapanForm`.
- **Shared** `packages/shared/src/wish/`: konstanta (batas, ukuran halaman, pesan, 6 ucapan contoh demo), `normalizeWishMessage` (aturan 4), skema `createWishSchema` / `listWishesQuerySchema` / `updateWishSchema`, tipe `PublicWish`, `PublicWishes`, `WishSubmitResult`, `WishItem`, `WishSummary`.
- **Tabel `wishes`** (migrasi `20261217120000_wishes`): `guest_id` unik dengan `ON DELETE SET NULL`, CHECK panjang ucapan 1–500, `sent_at` presisi milidetik agar kursor selalu menemukan barisnya lagi, dan dua indeks untuk daftar undangan dan daftar kelola. Migrasi data menambah section `ucapan` ke undangan lama: nonaktif untuk status tersimpan `ACTIVE`/`INACTIVE`, aktif untuk `DRAFT` dan demo, dan undangan yang sudah punya section ini tidak diubah.
- **API `apps/api/src/features/wish/`:**
  - Kirim ucapan publik dengan upsert per tamu terdaftar. Ucapan tersembunyi tetap tersembunyi dan responsnya `listed: false`. Ada honeypot dan rate limit 5/menit per IP + slug.
  - Halaman berikutnya lewat kursor `(sent_at, id)` untuk undangan dan preview, dengan rate limit 60/menit per IP.
  - Kelola admin (`/api/admin/invitations/:id/wishes`) dan portal (`/api/portal/:token/wishes`): daftar, ringkasan, sembunyikan/tampilkan, hapus, dan CSV. Portal saat BERAKHIR hanya bisa lihat dan unduh. Undangan demo selalu 404.
- **API halaman publik:** respons undangan dan preview berisi `wishes` (20 ucapan terbaru, jumlah, `open`), demo berisi 6 ucapan contoh, dan `guest.wish` berisi ucapan tamu itu sendiri. Mengganti nama tamu ikut mengganti nama di ucapannya.
- **Test:** `wish.test.ts` (23 test: upsert bersamaan, link bebas, ucapan tersembunyi, perapian teks, 429, honeypot, 403/404, paginasi tanpa duplikat, preview, demo, kelola admin/portal, CSV, tamu dihapus/diganti nama, migrasi data) dan `wish/wish.test.ts` di shared. Semua test shared, API, dan web lolos.

**Masih terbuka**
- Tampilan section Ucapan di ke-10 template belum ada (tahap 2). Sementara itu setiap template memakai `WishSectionPending` dari `_core`, yang tidak menggambar apa-apa. Jadi demo dan undangan dengan section aktif belum menampilkan ucapan.
- `ViewContext` web belum membawa `wishes` dan `guest.wish` (tahap 2), dan tab Ucapan admin serta pilihan Konfirmasi | Ucapan di portal belum ada (tahap 3).
- Database development perlu `pnpm --filter @come/api db:deploy` untuk menerapkan migrasi.

---

## `992cd69` — Warning font Big Shoulders dan preload yang tidak terpakai

**Tanggal:** 17 Desember 2026 · **Kebutuhan:** [`features/03-template.md`](features/03-template.md), [`features/07-tampilan-undangan.md`](features/07-tampilan-undangan.md)

**Garis besar**
- **Big Shoulders** (`senja-jakarta/Layout.tsx`): Next.js tidak punya data ukuran font ini, jadi setiap build menampilkan "Failed to find font override values". Sekarang `adjustFontFallback: false` dengan cadangan `"Arial Narrow", Arial, sans-serif` (sama seperti `theme.css`).
- **Font template tidak di-preload lagi** (`preload: false` di 10 `Layout.tsx`): semua template ada di satu bundle server, jadi setiap halaman undangan mem-preload font semua template (32 file di `modern-01`, padahal yang dipakai hanya 2 keluarga font) dan browser memberi warning "preloaded using link preload but not used". Font tetap dimuat dari CSS dengan `display: swap`.
- **CSS template tidak lagi di-preload di semua halaman:** `app/not-found.tsx` (ikut di setiap route) mengimpor dari `index.ts` invitation-view, yang juga mengekspor `InvitationPage` dan registry template. Akibatnya `/`, `/kontak`, `/admin/...` mem-preload 10 CSS template. Sekarang not-found mengimpor dari pintu keluar ringan `features/invitation-view/status.ts`.
- **Dicek di build produksi** (`next build` + `next start`): `/`, `/kontak`, `/admin/login`, `/demo/...` tanpa preload CSS/font yang tidak terpakai. Typecheck dan test web lolos.

**Masih terbuka**
- URL yang tidak dikenal (misalnya `/xyz`) melewati route `/[slug]` yang memuat template, jadi halaman 404-nya masih mem-preload CSS template.
- `pnpm dev:web` (Turbopack dev) masih bisa memberi satu warning untuk `[root-of-the-server]…css`: chunk CSS ganda khas mode dev, tidak terjadi di build produksi.

---

## `1807dd9` — Template Sutra Merona (soft pink dan putih)

**Tanggal:** 14 Desember 2026 · **Kebutuhan:** [`features/03-template.md`](features/03-template.md)

**Garis besar**
- **Template baru `sutra-merona`** (`apps/web/src/templates/pernikahan/sutra-merona/`): formal dan sederhana seperti Gading Kencana dan Lembaran, warna soft pink dan putih, font Italiana + EB Garamond, tanpa ornamen bunga. Terdaftar di registry shared, `templateLoaders`, dan peta pemakaian di `invitation.test.ts`. Urutan section: acara sebelum hitung mundur.
- **Susunan berbeda dari Gading Kencana dan Lembaran:** cover berupa kartu undangan putih bergaris ganda di atas kertas pink, dengan monogram inisial di lingkaran ganda. Judul section diapit dua garis dan labelnya di bawah judul. Foto kedua mempelai berdampingan dan saling menumpuk dengan lencana "&" di tengah, lalu nama dan orang tua di bawahnya. Kartu acara punya pita nama acara dan tanggal "Juni | 12 | 2027". Hitung mundur dalam empat lingkaran, love story bernomor romawi, galeri tiga kolom dengan foto besar bergantian kiri-kanan, pilihan RSVP berupa baris dengan tanda bulat, dan rekening amplop dengan lipatan amplop.
- **Warna latar berselang otomatis** putih dan pink menurut posisi section (`[data-section]:nth-child(even)`), jadi dua section berwarna sama tidak bertemu saat ada section yang dimatikan.
- **Gambar** `public/templates/sutra-merona/thumbnail.jpg` (600×800, cover demo) dan `og-default.jpg` (1200×630) dibuat dengan Chrome headless.
- **Dicek di browser:** 375×812 dan 360×640 (cover pas satu layar, termasuk nama tamu panjang), tanpa scroll ke samping, validasi dan sukses RSVP. Cover berfoto dicek dengan gambar tiruan.

**Masih terbuka**
- Template masuk database dengan harga 0 dan nonaktif; admin perlu mengisi harga dan mengaktifkannya.
- Galeri berisi foto, video, dan live streaming belum terlihat karena konten demo tidak memakainya.

---

## `d747ac0` — Header situs tidak lagi melebihi lebar layar HP

**Tanggal:** 14 Desember 2026 · **Kebutuhan:** [`features/14-landing-katalog.md`](features/14-landing-katalog.md)

**Garis besar**
- **Masalah:** di layar 375 px, header (`features/landing/components/SiteShell.tsx`) butuh sekitar 420 px (logo 164 + "Template" 103 + tombol "Hubungi" 109), sehingga halaman melebar 45 px.
- **Perbaikan di bawah 640 px:** logo `text-xl` dengan tracking `0.12em`, link "Template" dengan padding dan tracking lebih rapat, dan tombol "Hubungi" hanya berisi ikon dalam kotak 44 × 44 px. Teks "Hubungi" tetap ada untuk screen reader (`max-sm:sr-only`) dan tombol diberi `aria-label` "Hubungi kami lewat WhatsApp". Mulai 640 px tampilannya sama seperti sebelumnya.
- **Dicek di browser:** lebar halaman pas 375 px di layar 375 px dan pas 320 px di layar 320 px. Header di 1024 px tidak berubah.

**Masih terbuka**
- Tidak ada.

---

## `8be1589` — Panduan deploy ke VPS Ubuntu

**Tanggal:** 13 Desember 2026 · **Kebutuhan:** [`01-arsitektur.md`](01-arsitektur.md) §6, [`features/16-pemesanan-online.md`](features/16-pemesanan-online.md)

**Garis besar**
- **Dokumen baru** [`setup/09-deploy-vps-ubuntu.md`](setup/09-deploy-vps-ubuntu.md): tabel spesifikasi VPS (Minimum 1 vCPU/2 GB + swap, Disarankan 2 vCPU/4 GB, Besar 4 vCPU/8 GB) dengan perkiraan undangan aktif, kunjungan per hari, pengunjung bersamaan, dan request per detik. Isinya juga persiapan Ubuntu (user `deploy`, UFW, swap, Docker, batas log), clone dengan deploy key, `.env` produksi, build, dan admin pertama.
- **Akses publik:** Cloudflare Tunnel dengan domain sendiri (disarankan), Quick Tunnel untuk uji, ngrok dengan domain gratis sebagai service systemd, dan alternatif Nginx + Let's Encrypt.
- **Midtrans:** URL notifikasi `https://<alamat>/api/public/payments/midtrans/notification` lewat container `web`, cek dengan `curl` (403 = sampai ke API), dan Bot Fight Mode Cloudflare harus OFF.
- **Keputusan konfigurasi:** `WEB_PORT=127.0.0.1:3000`, karena port Docker melewati UFW. `COOKIE_SECURE=true` di belakang tunnel. `TRUST_PROXY=1` tetap benar karena rewrite Next.js tidak menambah entri `X-Forwarded-For`.
- **Backup harian** `pg_dump` + arsip volume `uploads` lewat cron, beserta cara memulihkannya. Dokumen ditautkan dari `setup/README.md` dan `setup/08-deploy-docker.md`.

**Masih terbuka**
- Langkah-langkahnya belum dicoba di VPS sungguhan. Angka kapasitas masih perkiraan, belum hasil uji beban.
- Nginx yang menyajikan `/uploads` dan `limit_req` untuk halaman undangan masih belum dibuat.

---

## `9a4e50a` — Template Senja Jakarta dan tombol "Template lain" di demo

**Tanggal:** 13 Desember 2026 · **Kebutuhan:** [`features/03-template.md`](features/03-template.md), [`features/14-landing-katalog.md`](features/14-landing-katalog.md)

**Garis besar**
- **Template baru `senja-jakarta`** (`apps/web/src/templates/pernikahan/senja-jakarta/`): Jakarta saat senja, dengan Monas di depan matahari terbenam, gedung Sudirman, dan layang-layang. Font Big Shoulders + Plus Jakarta Sans. Terdaftar di registry shared, `templateLoaders`, dan peta pemakaian di `invitation.test.ts`.
- **Susunan berbeda dari template lain:** rata kiri, dan judul tiap section berbentuk papan halte bernomor otomatis (counter CSS). Cover berupa papan nama jalan "JL. BUDI & ANI" dengan tiang di balik gedung dan zebra cross. Countdown berupa papan keberangkatan, mempelai di baliho, love story berupa karcis bus yang digeser ke samping, acara di papan penunjuk arah, galeri rapat seperti jendela gedung, amplop berupa struk, dan pilihan RSVP berupa lampu lalu lintas.
- **Gambar** `public/templates/senja-jakarta/thumbnail.jpg` (600×800) dan `og-default.jpg` (1200×630) diambil dari halaman demo dengan Chromium headless.
- **Tombol "Template lain"** (`features/landing/components/DemoTemplateSwitcher.tsx`) ada di kanan atas setiap demo. Tombol membuka lembar berisi template katalog dengan kategori yang sama, menandai template yang sedang dilihat, dan membawa `?to=` ke demo berikutnya. Halaman demo kini memakai `getCatalog()` untuk tombol ini dan untuk bar pesan.

**Masih terbuka**
- Template baru masuk database dengan harga 0 dan nonaktif; admin perlu mengisi harga dan mengaktifkannya (di dev sudah aktif, Rp200.000).
- Font Google diunduh saat build, jadi build butuh akses ke `fonts.googleapis.com`.
- Cover berfoto belum dilihat di browser karena konten demo tidak memakai foto cover.

---

## `a9a18c4` — Nama template tanpa "01"

**Tanggal:** 13 Desember 2026 · **Kebutuhan:** [`features/03-template.md`](features/03-template.md)

**Garis besar**
- **Nama baru di registry** (`packages/shared/src/templates/registry.ts`): Elegan 01 → Gading Kencana, Modern 01 → Lembaran, Monokrom 01 → Hitam Putih, Botani 01 → Rimbun, Mawar Merah 01 → Kelopak Mawar, Gunung 01 → Menuju Puncak, Wayang 01 → Lakon Asmara, Neo City 01 → Kota Neon. Nama di tabel `templates` ikut berubah saat API start (sinkronisasi dari kode), tanpa migrasi.
- Komentar di file tiap template, `globals.css`, `SiteShell.tsx`, contoh di `features/03-template.md`, dan test yang membaca nama dari registry (`template.test.ts`, `invitation.test.ts`) disesuaikan.

**Masih terbuka**
- Slug tetap berakhiran `-01` (`/demo/monokrom-01`, folder, gambar, kelas CSS `.tpl-…-01`) karena dipakai undangan dan pesanan yang sudah ada; mengubahnya perlu migrasi data.

---

## `058f311` — Nama proyek menjadi Datengin

**Tanggal:** 13 Desember 2026

**Garis besar**
- **Label yang terlihat pengguna** diganti dari "Come" menjadi "Datengin": `SITE_NAME` (logo header/footer, hak cipta, teks Syarat & Ketentuan), judul tab dan akhirannya (`app/layout.tsx`, `landing/lib/metadata.ts`), sidebar dashboard "Datengin Admin".
- **Kode pesanan baru** `DATENGIN-YYYYMMDD-XXXXXX` (`order.service.ts`, 24 karakter, muat di kolom `varchar(32)`), juga `order_id` Midtrans. Pesanan lama tetap berkode `COME-…` dan tetap diproses karena pencarian memakai kode lengkap. Test pesanan disesuaikan.
- **Dokumen:** judul `README.md` dan `docs/setup/README.md`, spesifikasi `features/14`, `features/16`, `02-model-data.md`.

**Masih terbuka**
- Nama internal sengaja tetap: paket `@come/*`, database dan user `come`/`come_test`, image Docker `come-app`, prefix localStorage `come:page-size:`, dan info HKDF `come:portal-pin:v1`/`come:portal-session:v1` (mengubahnya membuat PIN dan sesi halaman kelola yang ada tidak berlaku).
- Catatan lama di riwayat ini dan kuesioner tetap menyebut "Come" karena menggambarkan keadaan saat itu.

---

## `0d9a9bc` — Tema monokrom untuk landing page sampai pembayaran

**Tanggal:** 13 Desember 2026 · **Kebutuhan:** [`features/14-landing-katalog.md`](features/14-landing-katalog.md), [`features/16-pemesanan-online.md`](features/16-pemesanan-online.md)

**Garis besar**
- **Tema situs publik** mengikuti template Monokrom 01: hanya hitam dan putih, tanpa radius border, font Bodoni Moda + Manrope. Berlaku di landing page, halaman info, checkout `/pesan/<template>`, dan status pesanan `/pesanan/<token>`.
- **`globals.css`:** warna situs diganti (`paper`, `paper-deep`, `line`, `ink`, `ink-soft`; `sand`/`clay` dihapus). Kelas `.site-mono` (dipasang di `SiteShell`) mengisi ulang token shadcn, termasuk `--radius: 0`, sehingga Input, Alert, dan Button bersama ikut hitam putih dan persegi hanya di situs publik; dashboard admin tidak berubah. Kelas bersama: `site-label`, `site-hairline`, `site-button` (+ `--solid`, `--sm`, warna terbalik di dalam `.site-invert`), `site-link`.
- **Komponen:** `SiteShell`, `LandingSections`, `Catalog`, `InfoPage`, `CheckoutPage`, `CheckoutForm`, `OrderStatusView`. Bagian fitur dan footer berlatar hitam; pesan error hitam tebal bergaris bawah; peringatan kuning dan teks sukses hijau diganti hitam putih. Label status pesanan dipindah ke bawah detail agar kode pesanan muat di layar 375 px.
- **Bar "Pesan template ini"** di halaman demo (`DemoOrderBar`) ikut persegi.

**Masih terbuka**
- Gambar template di katalog dan hero sengaja tetap berwarna agar warna asli template terlihat.
- Popup Midtrans Snap tidak bisa diatur tampilannya.
- Dicek di browser (desktop dan 375 px): landing, katalog, halaman info, validasi checkout, status menunggu bayar dan lunas. Kotak mode simulasi (`mock`) dan tampilan pesanan ditutup belum terlihat karena data dev memakai Midtrans.

---

## `2af8da8` — Template baru Neo City 01 (Pernikahan)

**Tanggal:** 13 Desember 2026 · **Kebutuhan:** [`features/03-template.md`](features/03-template.md)

**Garis besar**
- **Template Neo City 01** (`apps/web/src/templates/pernikahan/neo-city-01/`): tema kota futuristis di malam hari; seluruhnya gelap (biru malam) dengan neon magenta, cyan, dan ungu, font Unbounded + Space Grotesk. 12 section, CSS ter-scope `.tpl-neo-city-01` di layer `components`.
- **Ornamen** (`components/Ornaments.tsx`): siluet kota dua lapis dengan jendela menyala (pola tetap, sama di server dan browser), garis neon di tiap atap, dan lampu antena berkedip di menara tertinggi; garis pembatas magenta–cyan di bawah judul; tanda tiga menara bergaris neon. Semuanya SVG inline tanpa id gradien, jadi skyline bisa tampil beberapa kali di satu halaman. Langit berbintang, lantai grid perspektif yang bergerak, dan pola grid cetak biru dibuat di `theme.css`, tanpa file gambar.
- **Ciri tampilan:** cover dengan cincin neon di belakang nama, tanggal di papan digital cyan (`12.06.2027`), lalu skyline dan lantai grid tempat sapaan tamu dan tombol berdiri; panel kaca berbingkai sudut neon; foto mempelai di jendela lengkung berbingkai gradasi neon; countdown dan penutup di langit malam dengan skyline; love story sebagai jalur MRT dengan label "Stasiun 01"; rekening amplop digital sebagai kartu transportasi kota; live streaming bertanda "On Air"; penutup ditutup papan neon "Terima Kasih" yang sesekali berkedip; pesan sukses RSVP "Sampai Jumpa!". Animasi dimatikan saat `prefers-reduced-motion`.
- **Cover di layar pendek:** skyline dan lantai grid ada di alur halaman (bukan menimpa), jadi tidak bisa menutupi nama atau tanggal. Karena scroll dikunci sampai undangan dibuka, pada layar setinggi ≤ 760 px jarak, ukuran nama, cincin, dan tinggi skyline dikecilkan (langit di atas menara dipotong) agar tombol tetap terlihat; dicek pas di 360×640, 375×667, dan 390×844.
- **Cover berfoto:** cincin, skyline, dan grid tidak dipakai; lapisan gradasi biru malam keunguan di atas foto.
- **Registry:** metadata di `packages/shared/src/templates/registry.ts` (urutan section sama dengan Wayang 01), loader di `apps/web/src/templates/_core/registry.ts`. Gambar mini 600×800 dan gambar preview link 1200×630 di `apps/web/public/templates/neo-city-01/`, dirender dari halaman demo dengan Chromium headless.
- **Test API:** jumlah pemakaian per template di `invitation.test.ts` ikut memuat `neo-city-01`.

**Masih terbuka**
- Template masuk dashboard (saat API start) dengan harga 0 dan nonaktif; admin perlu mengisi harga lalu mengaktifkannya.
- Dicek di browser (360–420 px) dengan konten demo, termasuk validasi dan sukses RSVP. Cover berfoto dicek dengan gambar tiruan; galeri berisi foto, video, dan live streaming belum terlihat karena konten demo tidak memakainya.

---

## `7410761` — Template baru Wayang 01 (Pernikahan)

**Tanggal:** 13 Desember 2026 · **Kebutuhan:** [`features/03-template.md`](features/03-template.md)

**Garis besar**
- **Template Wayang 01** (`apps/web/src/templates/pernikahan/wayang-01/`): tema wayang kulit; section terang adalah kelir (layar krem), section gelap adalah malam di sekitarnya, warna sogan, merah marun, dan emas prada, font Marcellus + Crimson Pro. 12 section, CSS ter-scope `.tpl-wayang-01` di layer `components`.
- **Ornamen** (`components/Ornaments.tsx`): gunungan (kayon) merah marun berlapis emas dengan pohon hayat, kuncup api di puncak, dan gapura di kakinya; gunungan kecil di antara garis emas sebagai pembatas judul; gunungan mini sebagai penanda. Semuanya SVG inline yang mengikuti variabel warna tema. Pola batik kawung dan pinggiran tumpal berupa SVG data URI di `theme.css`, tanpa file gambar.
- **Ciri tampilan:** cover gelap berpola kawung dengan cahaya blencong yang berkedip pelan di balik gunungan yang bergoyang dari kakinya (seperti dimainkan dalang), pinggiran tumpal di atas dan bawah, tanggal di antara garis emas berhias belah ketupat; foto mempelai berbingkai bentuk gunungan (`clip-path`); panel krem berbingkai emas ganda; countdown dan penutup di section gelap berpola kawung; love story sebagai lakon dengan label "Babak 1", "Babak 2" dan benang emas bertitik; penutup ditutup gunungan lagi (tancep kayon) dan "Matur Nuwun", juga di pesan sukses RSVP. Animasi dimatikan saat `prefers-reduced-motion`.
- **Cover berfoto:** cahaya blencong dan pola kawung tidak dipakai; lapisan gradasi cokelat gelap di atas foto, teks tetap krem dan emas.
- **Registry:** metadata di `packages/shared/src/templates/registry.ts` (urutan section sama dengan Gunung 01), loader di `apps/web/src/templates/_core/registry.ts`. Gambar mini 600×800 dan gambar preview link 1200×630 di `apps/web/public/templates/wayang-01/`, dirender dari halaman demo dengan Chromium headless.
- **Test API:** jumlah pemakaian per template di `invitation.test.ts` ikut memuat `wayang-01`.

**Masih terbuka**
- Template masuk dashboard dengan harga 0 dan nonaktif; admin perlu mengisi harga lalu mengaktifkannya.
- Dicek di browser (420 px) dengan konten demo, termasuk validasi dan sukses RSVP. Cover berfoto dicek dengan gambar tiruan; galeri berisi foto, video, dan live streaming belum terlihat karena konten demo tidak memakainya.

---

## `a9d8497` — Template baru Gunung 01 (Pernikahan)

**Tanggal:** 12 Desember 2026 · **Kebutuhan:** [`features/03-template.md`](features/03-template.md)

**Garis besar**
- **Template Gunung 01** (`apps/web/src/templates/pernikahan/gunung-01/`): tema gunung untuk para pendaki, kertas peta, hijau pinus untuk judul dan nama, biru batu (slate) dan kabut untuk punggung gunung di kejauhan, oranye matahari terbit sebagai aksen, biru malam untuk section gelap, font DM Serif Display + Barlow. 12 section, CSS ter-scope `.tpl-gunung-01` di layer `components`.
- **Ornamen** (`components/Ornaments.tsx`): pegunungan tiga lapis berpuncak salju dengan pohon pinus dan matahari, garis kontur peta topografi (dibuat dari fungsi, bukan path tetap), bintang, pembatas judul berupa dua puncak kecil, dan ikon puncak berbendera. Semuanya SVG inline yang mengikuti variabel warna tema, tanpa file gambar.
- **Ciri tampilan:** cover berlangit pagi dengan garis kontur, tanggal di papan penunjuk jalur, matahari yang naik pelan dari balik gunung, salam tamu dan tombol berdiri di atas bukit pinus; foto mempelai berbingkai punggung gunung (`clip-path`); countdown dan penutup berlatar langit malam berbintang dengan siluet gunung; love story sebagai jalur pendakian (garis putus-putus oranye, label "Pos 1", "Pos 2", bendera di tiap bab); label bertema ("Titik Kumpul", "Menuju Puncak", "Jalur Kami", "Jejak Perjalanan", "Sampai Jumpa di Puncak"). Animasi dimatikan saat `prefers-reduced-motion`.
- **Cover berfoto:** gunung dan kontur tidak digambar; lapisan gradasi biru malam di atas foto, teks berbalik putih kertas, papan tanggal dan tombol berwarna oranye.
- **Registry:** metadata di `packages/shared/src/templates/registry.ts` (urutan section sama dengan Mawar Merah 01), loader di `apps/web/src/templates/_core/registry.ts`. Gambar mini 600×800 dan gambar preview link 1200×630 di `apps/web/public/templates/gunung-01/`, dirender dari halaman demo dengan Chromium headless.
- **Test API:** jumlah pemakaian per template di `invitation.test.ts` ikut memuat `gunung-01`.

**Masih terbuka**
- Template masuk dashboard dengan harga 0 dan nonaktif; admin perlu mengisi harga lalu mengaktifkannya.
- Dicek di browser (420 px) dengan konten demo, termasuk validasi dan sukses RSVP. Cover berfoto dicek dengan gambar tiruan; galeri berisi foto, video, dan live streaming belum terlihat karena konten demo tidak memakainya. Gambar mini memperlihatkan bagian atas cover (nama, tanggal, gunung) tanpa salam dan tombol, karena cover ini lebih tinggi dari bingkai 3:4.

---

## `9b87bab` — Template baru Mawar Merah 01 (Pernikahan)

**Tanggal:** 12 Desember 2026 · **Kebutuhan:** [`features/03-template.md`](features/03-template.md)

**Garis besar**
- **Template Mawar Merah 01** (`apps/web/src/templates/pernikahan/mawar-merah-01/`): tema mawar merah, kertas gading, merah mawar untuk judul dan nama, merah anggur (wine) untuk teks dan section gelap, panel blush, garis tipis emas, font Gilda Display (judul) + Pinyon Script (nama mempelai) + Lora (teks). 12 section, CSS ter-scope `.tpl-mawar-merah-01` di layer `components`.
- **Ornamen** (`components/Ornaments.tsx`): rangkaian dua mawar mekar, kuncup, dan daun; pembatas judul berupa mawar kecil di antara garis emas; mawar tunggal sebagai penanda; kelopak yang berjatuhan di cover. Semuanya SVG inline yang mengikuti variabel warna tema, tanpa file gambar.
- **Ciri tampilan:** cover gading dengan rangkaian mawar di dua sudut yang bergoyang pelan dan kelopak berjatuhan, nama dalam huruf kaligrafi, tanggal di antara dua garis emas, foto mempelai berbingkai oval emas dengan mawar di kakinya, panel blush berbingkai emas di dalamnya untuk kutipan, acara, rekening, live streaming, dan RSVP, section merah anggur untuk countdown dan penutup, love story disambung garis blush-merah dengan mawar di tiap bab. Animasi (termasuk kelopak) dimatikan saat `prefers-reduced-motion`.
- **Cover berfoto:** lapisan gradasi merah anggur di atas foto; teks dan tombol berbalik gading lewat variabel yang sama dengan section merah anggur.
- **Registry:** metadata di `packages/shared/src/templates/registry.ts` (urutan section sama dengan Botani 01), loader di `apps/web/src/templates/_core/registry.ts`. Gambar mini 600×800 dan gambar preview link 1200×630 di `apps/web/public/templates/mawar-merah-01/`, dirender dari halaman demo dengan Chromium headless.
- **Test API:** jumlah pemakaian per template di `invitation.test.ts` ikut memuat `mawar-merah-01`.

**Masih terbuka**
- Template masuk dashboard dengan harga 0 dan nonaktif; admin perlu mengisi harga lalu mengaktifkannya.
- Dicek di browser (420 px dan desktop) dengan konten demo, termasuk validasi dan sukses RSVP. Cover berfoto dicek dengan gambar tiruan; galeri berisi foto, video, dan live streaming belum terlihat karena konten demo tidak memakainya.

---

## `2964a24` — Template baru Botani 01 (Pernikahan)

**Tanggal:** 12 Desember 2026 · **Kebutuhan:** [`features/03-template.md`](features/03-template.md)

**Garis besar**
- **Template Botani 01** (`apps/web/src/templates/pernikahan/botani-01/`): tema alam didominasi hijau, kertas krem hangat, hijau hutan untuk teks dan section gelap, hijau lumut dan sage untuk judul dan daun, font Fraunces + Karla. 12 section, CSS ter-scope `.tpl-botani-01` di layer `components`.
- **Ornamen** (`components/Ornaments.tsx`): ranting berdaun tiga warna hijau, ranting kecil di bawah judul section, dan satu daun sebagai penanda; semuanya SVG inline yang mengikuti variabel warna tema, tanpa file gambar.
- **Ciri tampilan:** cover krem dengan ranting di dua sudut yang bergoyang pelan, tanggal dalam kapsul, foto mempelai berbingkai lengkung (arch), panel sudut membulat warna sage untuk kutipan, acara, rekening, live streaming, dan RSVP, section hijau hutan untuk countdown dan penutup, love story disambung batang hijau dengan daun di tiap bab, tombol dan input berbentuk kapsul. Animasi dimatikan saat `prefers-reduced-motion`.
- **Cover berfoto:** lapisan gradasi hijau di atas foto; teks dan tombol berbalik krem lewat variabel yang sama dengan section hijau.
- **Registry:** metadata di `packages/shared/src/templates/registry.ts` (urutan section sama dengan Elegan 01), loader di `apps/web/src/templates/_core/registry.ts`. Gambar mini 600×800 dan gambar preview link 1200×630 di `apps/web/public/templates/botani-01/`, dirender dari halaman demo dengan Chromium headless.
- **Test API:** jumlah pemakaian per template di `invitation.test.ts` ikut memuat `botani-01`.

**Masih terbuka**
- Template masuk dashboard dengan harga 0 dan nonaktif; admin perlu mengisi harga lalu mengaktifkannya.
- Dicek di browser (400 px dan desktop) dengan konten demo, termasuk validasi RSVP. Cover berfoto dicek dengan gambar tiruan; galeri berisi foto, video, dan live streaming belum terlihat karena konten demo tidak memakainya.

---

## `c3eda37` — Template baru Monokrom 01 (Pernikahan)

**Tanggal:** 12 Desember 2026 · **Kebutuhan:** [`features/03-template.md`](features/03-template.md)

**Garis besar**
- **Template Monokrom 01** (`apps/web/src/templates/pernikahan/monokrom-01/`): minimalis hitam putih, latar putih, tinta hitam, abu-abu hanya untuk teks pendukung, font Bodoni Moda + Manrope. 12 section, CSS ter-scope `.tpl-monokrom-01` di layer `components`.
- **Ciri tampilan:** semua teks rata tengah, garis rambut pendek di bawah judul, garis tipis pemisah antarsection putih, bingkai tipis di cover polos, semua foto otomatis hitam putih (`filter: grayscale`), foto mempelai dan love story dalam bingkai bermargin, section hitam untuk countdown dan penutup, acara dan rekening dalam kotak bergaris tipis, love story disambung garis vertikal. Tanpa ikon: tombol hanya teks.
- **Cover berfoto:** foto hitam putih dengan lapisan gelap; teks dan tombol berbalik putih lewat variabel yang sama dengan section hitam.
- **Pesan error RSVP** dibedakan dengan tebal dan garis bawah, bukan warna merah, agar tetap monokrom.
- **Registry:** metadata di `packages/shared/src/templates/registry.ts` (urutan section sama dengan Elegan 01), loader di `apps/web/src/templates/_core/registry.ts`. Gambar mini 600×800 dan gambar preview link 1200×630 di `apps/web/public/templates/monokrom-01/`, dirender dari HTML dengan font template.
- **Test API:** jumlah pemakaian per template di `invitation.test.ts` ikut memuat `monokrom-01`.

**Masih terbuka**
- Template masuk dashboard dengan harga 0 dan nonaktif; admin perlu mengisi harga lalu mengaktifkannya.
- Dicek di browser (375 px dan desktop) dengan konten demo, termasuk validasi dan kirim RSVP demo. Cover berfoto dicek dengan gambar tiruan; galeri berisi foto, video, dan live streaming belum terlihat karena konten demo tidak memakainya.

---

## `722d699` — Ikon dihapus dari dashboard admin dan portal customer

**Tanggal:** 12 Desember 2026

**Garis besar**
- Ikon lucide yang ditambahkan di `b9d604d` (dan commit setelahnya) dihapus dari halaman admin dan portal `/kelola`: sidebar (`NavItem` tanpa `icon`), kartu status (kembali ke titik warna), kartu pendapatan, judul `SummarySection` (prop `icon` dihapus, termasuk "Sudah bayar, belum terbit"), tombol aksi (Tambah, Kirim WA, Import/Unduh CSV, Salin Link Demo, WhatsApp, Terbitkan, Lihat Undangan), item menu ⋯, dan dialog Terbitkan.
- **Komponen dasar:** `DropdownMenuItem` tanpa `icon` (tombol ⋯ kembali ke karakter "⋯"), `CopyButton`, `LoadError`, dan `BackToTop` (kembali ke "↑") tanpa ikon. Aturan ukuran ikon di `Button` tetap, karena masih dipakai halaman landing dan pesanan.
- **Kontrol yang hanya berupa ikon** kembali ke SVG/karakter buatan sendiri seperti sebelum `b9d604d`: tombol menu (☰ SVG), tutup drawer (✕), chevron menu akun, putar/stop pratinjau musik.
- **Tab portal** hanya berisi teks (tanpa ikon), `customer-portal/components/icons.tsx` tidak dikembalikan. Pembayaran yang terkunci menampilkan teks "Otomatis" menggantikan ikon gembok.
- **Package `lucide-react` tetap terpasang**, karena masih dipakai template undangan (musik, YouTube, cover, acara, amplop, RSVP, live streaming), halaman status undangan, landing, dan halaman pesanan.

**Masih terbuka**
- Belum dicek di browser karena tidak ada akun admin test di pane; hanya typecheck dan test (109 lulus).
- `CopyButton` di halaman status pesanan publik ikut kehilangan ikon karena komponennya dipakai bersama.

---

## `e22451b` — Konten awal siap terbit untuk undangan pesanan online

**Tanggal:** 12 Desember 2026 · **Kebutuhan:** [`features/16-pemesanan-online.md`](features/16-pemesanan-online.md) aturan 13a

**Garis besar**
- **Shared:** kontrak opsional `starter` di `CategoryDefinition` (`imageKeys`, `ogImageKeys`, `build(images)`). Pernikahan (`categories/pernikahan/starter.ts`) mengisi semua section dengan teks contoh dan gambar; yang dikosongkan hanya nama mempelai dan tanggal (cover + setiap acara). Rekening/e-wallet *"… Contoh"*, a.n. *"Nama Contoh"*, nomor `0000 0000 0000`. Validasi tidak diubah.
- **10 gambar kartun** (sampul, mempelai pria/wanita, pertama bertemu, lamaran, cincin, kue, buket, gedung, merpati) digambar sebagai SVG di `apps/api/src/scripts/starter-media-render.ts` (`pnpm --filter @come/api starter:render`) dan diproses lewat `processImage` ke `apps/api/assets/starter-media/pernikahan/` (WebP 1080×1350, ±200 KB total; sampul juga JPEG preview link).
- **API:** `features/media/media.starter.ts` membaca file sekali (cache) dan menyalinnya sebagai media baru milik undangan di dalam transaksi pembayaran; `invitationService.createFromOrder` lalu menyimpan konten awal. File contoh hilang → konten default kosong + log error, pembayaran tetap tercatat.
- **Docker:** image runtime kini menyalin `apps/api/assets`.
- **Test:** kontrak `starter` untuk semua kategori, konten awal Pernikahan hanya meminta 7 isian dan lolos validasi penuh setelah diisi, alur API lunas → 10 media + file → isi nama/tanggal → Terbitkan, isolasi antarundangan (gambar dihapus customer lalu pembersihan yatim, dan undangan dihapus admin, tidak menyentuh file undangan lain maupun file asli di `assets/`), serta fallback saat file tidak ada. Dicek di browser: portal menandai tepat 7 isian, pratinjau 375 px menampilkan semua gambar dan kartu *"Bank Contoh"*, lalu Terbitkan berhasil.

**Masih terbuka**
- Undangan online yang sudah dibuat sebelum perubahan ini tetap memakai konten lama.
- Tanggal yang sama harus diisi di tiga tempat (cover dan dua acara); belum ada isian cepat yang mengisinya sekaligus.
- 10 gambar contoh ikut terhitung dalam kuota 100 media per undangan sampai diganti dan dibersihkan.

---

## `8cace59` — Dokumentasi setup proyek per proses

**Tanggal:** 11 Desember 2026

**Garis besar**
- **Folder baru `docs/setup/`**: indeks `README.md` dan delapan panduan berurutan — prasyarat, database, env, menjalankan development, akun admin, Midtrans Sandbox (kunci, URL notifikasi lewat tunnel, uji bayar, menuju Production), test, dan deploy Docker. README proyek menautkannya.
- **Docker Compose** kini meneruskan `MIDTRANS_SERVER_KEY`, `MIDTRANS_CLIENT_KEY`, `MIDTRANS_IS_PRODUCTION` ke `api` dan `CONTACT_WHATSAPP`, `CONTACT_EMAIL` ke `web`; sebelumnya keduanya tidak sampai ke container sehingga pemesanan online dan tombol WhatsApp selalu mati saat deploy. `.env.example` root ikut diperbarui.

**Masih terbuka**
- Nginx + SSL dan backup otomatis belum dibuat (tercatat di `08-deploy-docker.md`).

---

## `0b1781c` — Fitur 16: pemesanan dan pembayaran online (Midtrans), mode persiapan, Terbitkan

**Tanggal:** 11 Desember 2026 · **Kebutuhan:** [`features/16-pemesanan-online.md`](features/16-pemesanan-online.md) · **Keputusan:** [`00-kuesioner-fitur-14.md`](00-kuesioner-fitur-14.md)

**Garis besar**
- **Database** (migrasi `20261211130000_online_orders`): tabel `orders` (status `order_status`, `amount > 0`), `invitations.source` (`ADMIN`/`ONLINE`), metode `ONLINE` di `payment_method`, dan `payments.order_id` unik.
- **Gateway** (`features/order/gateway/`): antarmuka satu pintu dengan implementasi `midtrans` (Snap, Status API, tanda tangan SHA512) dan `mock`. Env API `PAYMENT_GATEWAY`, `MIDTRANS_SERVER_KEY`, `MIDTRANS_CLIENT_KEY`, `MIDTRANS_IS_PRODUCTION` (`config.ts`, `.env.example`). Tanpa kunci: `mock` di development, pemesanan online mati di produksi; `mock` di produksi membuat API menolak start.
- **API pesanan**: `POST /api/public/orders` (10 per jam per IP, harga disalin, kode `COME-YYYYMMDD-XXXXXX`, batas bayar 24 jam), `GET …/:token`, `POST …/check` (maks. sekali per 10 detik), `POST …/simulate` (hanya mock), webhook `POST /api/public/payments/midtrans/notification` (tanda tangan → konfirmasi ke Status API → cek nominal), `GET /api/admin/orders`. Pemrosesan status idempoten dalam satu transaksi dengan `SELECT … FOR UPDATE`; lunas membuat undangan DRAF online (slug `u-xxxxxxxx`, link kelola + PIN) dan catatan pembayaran `ONLINE`.
- **Mode persiapan & Terbitkan**: `getPortalAccessLevel` mendapat level `prepare` (DRAF dengan `source = ONLINE`). Konten, pengaturan (slug masih bisa diubah), media, dan tamu terbuka; pesan WA hanya baca; kirim/tandai terkirim dan RSVP ditolak. `POST /api/portal/:token/publish` menjalankan validasi aktivasi dan mengisi `ends_at` = min(acara + 30 hari, lunas + 12 bulan). Aktivasi admin atas undangan online mempertahankan PIN customer.
- **Admin API**: filter `source` daftar undangan, `source`/`order` di detail, pembayaran ONLINE `locked` (ubah/hapus 409), dashboard `paidNotPublished`, katalog publik memberi `onlineOrder`.
- **Web**: `/pesan/<template>` (form + Bayar), `/pesanan/<token>` (hitung mundur, snap.js dengan client key dari API, tombol simulasi mock, link kelola + PIN + Kirim ke WhatsApp saya), tombol Pesan landing/demo ke checkout (`getOrderHref`). Portal: banner persiapan, tab Konten/Tamu, tombol **Terbitkan** di header + `PublishDialog`. Admin: menu **Pesanan**, filter/badge sumber, info pesanan + peringatan refund, gembok di catatan ONLINE, daftar *"Sudah bayar, belum terbit"* dengan WhatsApp pengingat.
- **Test**: `order.test.ts` (23 kasus, termasuk Midtrans dengan fetch palsu), `order/constants.test.ts`, `portal/access.test.ts`, `landing/lib/order.test.ts`. Alur mock dicek di browser 375 px: checkout → lunas → login PIN → Terbitkan gagal (bagian ditandai) → isi → ganti slug → Terbitkan → AKTIF. Halaman admin (Pesanan, filter Sumber, detail, gembok pembayaran, dashboard) dicek di browser setelahnya; tabel bersama kini `relative` agar teks `sr-only` tidak melebarkan halaman.

**Masih terbuka**
- Uji dengan Midtrans Sandbox: isi kunci di `apps/api/.env` dan daftarkan URL notifikasi publik (ngrok/Cloudflare Tunnel).
- Teks S&K dan Kebijakan Refund masih draf (fitur 14).

---

## `681ad5e` — Fitur 15: customer mengubah konten dan pengaturan dari portal

**Tanggal:** 11 Desember 2026 · **Kebutuhan:** [`features/15-konten-customer.md`](features/15-konten-customer.md) · **Keputusan:** [`00-kuesioner-fitur-14.md`](00-kuesioner-fitur-14.md)

**Garis besar**
- **Database:** enum `edit_channel` dan kolom `invitations.updated_via` serta `media.uploaded_via` (migrasi `20261211100000_customer_content`). Simpanan dan upload dari portal mengisi `PORTAL` dengan `updated_by`/`uploaded_by` kosong.
- **Aturan akses satu tempat:** `getPortalAccessLevel()` di `@come/shared` (AKTIF ubah, BERAKHIR baca, lainnya tertutup), dipakai konten, pengaturan, dan upload. Fitur 16 cukup mengubah fungsi ini untuk mode persiapan.
- **API portal baru** (di belakang `requirePortal`): `GET/PUT /content`, `GET/PUT /settings` (slug sebelum pernah aktif, musik, batas & maks. RSVP), `GET /check-slug`, `GET /music`, `POST /media` (kuota 100 media per undangan, rate limit per undangan). `invitationService.saveContent` menerima aktor admin/customer; pesan bentrok customer tanpa kata "admin". Test di `invitation.portal.test.ts` (17 kasus).
- **Web:** inti editor konten dipisah menjadi `ContentEditorCore` (admin tetap `ContentEditor`); upload media bisa ke endpoint admin atau portal. Portal mendapat tab **Konten** (default) dan **Pengaturan** (dari menu ⋯), bilah Simpan di atas navigasi bawah, mode baca saat BERAKHIR, tanda ● dan peringatan keluar halaman untuk semua perubahan yang belum disimpan.
- **Admin:** header detail menampilkan "Terakhir diubah customer, …" dan pesan bentrok kini menyebut "admin lain atau customer".

**Masih terbuka**
- Mode persiapan undangan DRAF berbayar dan tombol Terbitkan ada di fitur 16; sampai itu slug di portal selalu terkunci.
- Kuota upload tidak dikunci: dua upload bersamaan bisa melewati 100 satu foto.

---

## `393f312` — Fitur 14: landing page & katalog template, rencana pemesanan mandiri

**Tanggal:** 11 Desember 2026 · **Kebutuhan:** [`features/14-landing-katalog.md`](features/14-landing-katalog.md) · **Keputusan:** [`00-kuesioner-fitur-14.md`](00-kuesioner-fitur-14.md)

**Garis besar**
- **Rencana pemesanan mandiri** dalam tiga fitur: 14 (landing & katalog, commit ini), [15](features/15-konten-customer.md) (konten oleh customer di portal), dan [16](features/16-pemesanan-online.md) (checkout Midtrans dengan gateway simulasi `mock` agar bisa dibangun tanpa kunci). Spesifikasi 15 dan 16 masih **Draf v1, belum dibangun**.
- **Dokumen lama diperbarui:** `00-overview` (prinsip 1 & 4, dua jalur pemesanan, peran calon customer, modul 14–16, ruang lingkup), `01-arsitektur`, `02-model-data` (rencana kolom `source`/`updated_via`/`uploaded_via`, metode `ONLINE`, tabel `orders`, ditandai *rencana*), serta catatan di fitur 03, 07, 11, 12, 13.
- **API katalog publik** `GET /api/public/templates` (`template.public.routes.ts`, `templateService.catalog()`): template aktif, tersedia, berharga, dan masih ada di registry, urutan sama dengan admin, `no-store`. Tipe `CatalogTemplate` di `@come/shared`. Test di `template.test.ts`.
- **Slug terlarang** bertambah: `pesan`, `pesanan`, `katalog`, `syarat-ketentuan`, `kebijakan-refund`, `kontak`, `bantuan`, `faq`, `tentang`, `harga`, `sitemap`, `robots`. Database dev sudah dicek, tidak ada undangan yang memakainya.
- **Web, fitur `landing`:** halaman `/` di route group `app/(site)/` (hero, katalog + chip kategori, cara kerja, fitur, FAQ, ajakan WhatsApp, footer), halaman Syarat & Ketentuan, Kebijakan Refund, Kontak, serta `robots.txt` dan `sitemap.xml`. Font Cormorant Garamond + Jost, warna `sand/ink/clay` di `globals.css`. Halaman situs dirender per request karena membaca kontak dari env.
- **Bilah "Pesan template ini"** di `/demo/<template>` untuk template yang ada di katalog (`DemoOrderBar`), menyisakan pojok kanan bawah untuk tombol musik.
- **Tombol Pesan sementara** membuka WhatsApp admin (`getOrderHref` di `features/landing/lib/order.ts`, satu-satunya tempat yang diganti fitur 16). Env web baru `CONTACT_WHATSAPP` dan `CONTACT_EMAIL` (opsional); tanpa nomor, tombol Pesan/WhatsApp disembunyikan.

**Masih terbuka**
- Teks Syarat & Ketentuan dan Kebijakan Refund adalah **draf**; perlu ditinjau pemilik usaha (nama usaha, alamat, aturan refund) sebelum verifikasi Midtrans.
- `CONTACT_WHATSAPP` perlu diisi di `apps/web/.env` dan di server produksi.
- Dicek di browser (375 px dan desktop) dengan satu template aktif: landing, kartu katalog, FAQ, footer, halaman Refund dan Kontak, bilah demo, demo template nonaktif tanpa bilah, `robots.txt`, `sitemap.xml`. Chip kategori belum terlihat karena baru ada satu kategori. Tampilan tanpa `CONTACT_WHATSAPP` hanya diuji lewat unit test.

---

## `60cf6f3` — Template baru Modern 01 (Pernikahan)

**Tanggal:** 10 Desember 2026 · **Kebutuhan:** [`features/03-template.md`](features/03-template.md)

**Garis besar**
- **Template Modern 01** (`apps/web/src/templates/pernikahan/modern-01/`): gaya editorial modern, kertas off-white, hijau tua dan aksen terakota, font Playfair Display + Jost. 12 section, CSS ter-scope `.tpl-modern-01`.
- **Ciri tampilan:** nomor section otomatis (01, 02, …) dari CSS counter sehingga hanya menghitung section yang aktif, judul besar rata kiri, bingkai foto dengan garis offset, mempelai pria-wanita berseberangan (kiri/kanan), section gelap untuk pembuka, countdown, dan penutup, nomor rekening sebagai kartu gelap, form RSVP bergaris bawah.
- **Urutan section** berbeda dari Elegan 01: Love Story tepat setelah Mempelai, sebelum Countdown dan Acara.
- **CSS di layer `components`** Tailwind, sehingga kelas utilitas (misalnya `pb-24`) bisa menimpa kelas tema.
- **Registry:** metadata di `packages/shared/src/templates/registry.ts`, loader di `apps/web/src/templates/_core/registry.ts`. Gambar mini 600×800 dan gambar preview link 1200×630 di `apps/web/public/templates/modern-01/`.
- **Test API** (`template.test.ts`, `category.test.ts`, `invitation.test.ts`) kini mengikuti isi registry, bukan mengasumsikan hanya ada satu template.

**Masih terbuka**
- Template masuk dashboard dengan harga 0 dan nonaktif; admin perlu mengisi harga lalu mengaktifkannya.
- Dicek di browser (375 px dan desktop) dengan konten demo. Cover dengan foto dicek dengan gambar tiruan; galeri berisi foto, video, dan live streaming belum terlihat karena konten demo tidak memakainya.

---

## `b9d604d` — Ikon dengan lucide-react (tombol, sidebar, dashboard)

**Tanggal:** 10 Desember 2026

**Garis besar**
- **Library ikon:** `lucide-react` ditambahkan di `apps/web`. Ikonnya otomatis `aria-hidden`; nama tombol untuk pembaca layar tidak berubah.
- **SVG buatan sendiri diganti:** tombol menu dan tutup drawer, chevron menu akun, putar/stop pratinjau musik, putar/jeda musik undangan, tombol putar YouTube, ikon amplop di cover elegan-01 dan halaman status. `customer-portal/components/icons.tsx` dihapus; tab portal memakai `Users`, `MessageSquareText`, `SquareCheckBig`.
- **Sidebar admin:** `NavItem` punya `icon` (Ringkasan, Undangan, Template, Kategori, Musik).
- **Komponen dasar:** `Button` membuat ikon di dalamnya 16 px kecuali ikon punya kelas `size-*` sendiri. `DropdownMenuItem` punya `icon` opsional, dan tombol "⋯" bawaan memakai ikon `Ellipsis`. `CopyButton` menampilkan `Copy`, lalu `Check` setelah tersalin. `LoadError` dan `BackToTop` juga diberi ikon.
- **Tombol aksi:** Tambah/Buat (`Plus`), Kirim WA (`Send`), Import CSV (`FileUp`), Unduh CSV (`Download`), Salin Link Demo, dan item menu ⋯ (Ubah, Tandai dikirim, Hapus, Akun, Keluar, Lihat Undangan).
- **Dashboard Ringkasan:** kartu status memakai ikon berwarna sesuai status (Draf `FilePen`, Aktif `CircleCheck`, Nonaktif `CirclePause`, Berakhir `CalendarX`) menggantikan titik warna. Kartu pendapatan memakai `Wallet`. `SummarySection` kini wajib diberi `icon`: Akan berakhir `Clock` (kuning), Belum ada catatan pembayaran `ReceiptText` (merah), Draf terbaru `FilePen`. Tombol WhatsApp diberi `MessageCircle` dan "Lihat semua draf" diberi panah. Tinggi skeleton kartu status disesuaikan (106 px).

**Masih terbuka**
- Tahap berikutnya belum dikerjakan: ikon di alert, keadaan kosong, dan bagian template undangan (Maps, tanggal, amplop, live streaming).
- Dicek di browser: dashboard (desktop dan 375 px), daftar undangan, tab Tamu, drawer di ponsel, menu akun, dan cover undangan publik. Daftar "Akan berakhir" dan "Draf terbaru" yang berisi data belum terlihat karena data dev kosong. Portal customer dan dialog belum dicek satu per satu.

---

## `bd0b1d1` — Menu akun di topbar admin

**Tanggal:** 10 Desember 2026 · **Kebutuhan:** [`features/13-dashboard-admin.md`](features/13-dashboard-admin.md) §6

**Garis besar**
- **Menu akun di header** (`features/auth/components/AccountMenu.tsx`): tombol berisi inisial dan nama admin (di ponsel hanya inisial) yang membuka menu **Akun** (`/admin/akun`) dan **Keluar**. Menu ini menggantikan nama admin dan tombol Keluar yang sebelumnya terpisah. `LogoutButton` dihapus.
- **Sidebar:** menu Akun dihapus dari `ADMIN_NAV`.
- **`DropdownMenu`** (`shared/ui`): prop opsional `trigger` dan `triggerVariant`. Tanpa prop ini tombolnya tetap "⋯".
- **Dokumen:** §6 di spesifikasi fitur 13 disesuaikan.

**Masih terbuka**
- Dicek di browser: menu terbuka, Akun membuka `/admin/akun`, tampilan 375 px hanya menampilkan inisial. Keluar lewat menu belum dicoba di browser agar sesi tidak berakhir (logikanya sama dengan tombol lama).

---

## `7aa79f0` — Setup development: `pnpm dev:app` dan database test dari `.env`

**Tanggal:** 10 Desember 2026

**Garis besar**
- **Script `dev:app`** di `package.json` menjalankan api dan web sekaligus (`pnpm --parallel`). `dev:api` dan `dev:web` tetap ada.
- **Database test dari `.env`:** `apps/api/vitest.config.ts` kini juga membaca `TEST_DATABASE_URL` dari `apps/api/.env` (hanya variabel itu). Urutan: env proses → `.env` → default `localhost:5433/come_test`. Contohnya ditambahkan di `apps/api/.env.example`.
- **README:** Mulai Cepat memakai `pnpm dev:app`. Ada juga catatan: PostgreSQL cukup di Docker; cara memakai container PostgreSQL yang sudah ada (SQL untuk membuat user `come` serta database `come` dan `come_test`); setelah `git pull` jalankan `pnpm install` dan `db:deploy`.

**Masih terbuka**
- `docker-compose.dev.yml` (port 5433) tetap menjadi setup bawaan. Memakai container lain diatur lewat `apps/api/.env` di mesin masing-masing.
- `pnpm dev:app` gagal seluruhnya bila port 3000 atau 4000 sudah dipakai.

---

## `574ac20` — Dashboard admin: halaman Ringkasan dan endpoint ringkasan (fitur 13)

**Tanggal:** 10 Desember 2026 · **Kebutuhan:** [`features/13-dashboard-admin.md`](features/13-dashboard-admin.md) · **Keputusan:** [`00-kuesioner-fitur-13.md`](00-kuesioner-fitur-13.md)

**Garis besar**
- **Dokumen:** kuesioner fitur 13 (semua rekomendasi disetujui), spesifikasi 13 v2 (aturan 1–14: batas 7 hari menurut kalender WIB, batas 50 baris, pengingat WhatsApp, daftar undangan pernah aktif tanpa catatan pembayaran, draf urut terakhir diubah, dimuat ulang setiap halaman dibuka), fitur 12 (daftar tanpa pembayaran juga di dashboard), arsitektur (route group `admin/(protected)/`).
- **Shared:** tipe `DashboardSummary` dan batas daftar (`types/dashboard.ts`), helper hari kalender `addDays` / `daysBetween`.
- **API** (`apps/api/src/features/dashboard/`): `GET /api/admin/dashboard/summary`. Jumlah per status memakai `statusWhere` yang kini diekspor fitur invitation (angka kartu = jumlah baris daftar terfilter), empat `COUNT` dalam satu transaksi; pendapatan dari `paymentService.revenueOfMonth` untuk bulan WIB berjalan; "Akan berakhir" = ACTIVE dengan `ends_at` dari sekarang sampai 23:59:59 WIB hari ke-7; draf terbaru (5); pernah aktif tanpa pembayaran (5 + total). Semua tanpa undangan demo; `today` (WIB) ikut dikirim.
- **Web** (`apps/web/src/features/dashboard/`): halaman `/admin` menggantikan placeholder: 4 kartu status (2×2 di ponsel) yang membuka `/admin/undangan?status=…`, kartu pendapatan, daftar "Akan berakhir" dengan tombol WhatsApp (`wa.me` + teks pengingat) dan Buka, daftar "Belum ada catatan pembayaran (N)" (disembunyikan jika 0, Buka → tab Pembayaran), "Draf terbaru" dengan "diubah N hari lalu" dan "Lihat semua draf (N)", kerangka saat memuat, `LoadError`, ajakan "Buat Undangan" saat belum ada undangan. Query `staleTime: 0`, tanpa muat ulang saat fokus.
- **Detail undangan:** membuka tab dari `?tab=` (mis. `?tab=pembayaran`).
- **Test:** `dashboard.test.ts` (7 test: admin saja, jumlah status = daftar terfilter tanpa demo, batas hari ke-7/ke-8 & urutan, batas 50 baris, urutan & batas draf, daftar tanpa pembayaran, pendapatan pada pergantian bulan WIB); `summary-text.test.ts` (web) dan `addDays`/`daysBetween` (shared). Seluruh test lulus (shared 194, web 98, API 261).

**Masih terbuka**
- Dicek di browser dengan 2 undangan uji sementara (sudah dihapus dari database dev): kartu status, kartu Aktif → daftar terfilter (2 = 2), baris "Akan berakhir" ("Min, 13 Des 2026 · 3 hari lagi") dengan link WhatsApp berisi teks pengingat, Buka → tab Pembayaran, draf "diubah 3 hari lalu", tampilan 375 px tanpa geser samping, tanpa error konsol.
- Belum dilihat di browser: "dan N undangan lainnya" (lebih dari 50 baris) dan tampilan "Belum ada undangan" (hanya diuji lewat test/logika).

---

## `1dafe25` — Perbaikan: upload galeri macet dan terkirim ganda saat banyak foto dipilih sekaligus (fitur 05)

**Tanggal:** 10 Desember 2026 · **Kebutuhan:** [`features/05-media.md`](features/05-media.md) §8

**Garis besar**
- **Gejala:** drop 10 foto ke Galeri kadang tidak terjadi apa-apa. Foto tidak masuk galeri, Simpan tertahan di "Menunggu upload selesai", padahal semua file sudah tersimpan di server. Pada satu drop 10 file, server menerima 11 upload (satu file terkirim dua kali).
- **Penyebab** (`apps/web/src/features/media/components/ImageListField.tsx`): efek yang memindahkan upload selesai ke galeri memanggil `setItems(rest)` dengan salinan antrean dari render itu. Update yang sudah antre sebelum efek berjalan ikut tertimpa: status "done" dari upload lain kembali menjadi "uploading" selamanya dan menahan semua foto sesudahnya, atau status "uploading" kembali menjadi "waiting" lalu file diunggah ulang. Di localhost upload selesai sekitar 100 ms, jadi tabrakan ini sering terjadi.
- **Perbaikan:** item yang sudah diambil dihapus lewat updater berdasarkan key (item "done" tidak berubah lagi). Nilai galeri yang baru dikirim langsung disimpan di ref, supaya dua batch berturut-turut tidak saling menimpa.

**Masih terbuka**
- Dicek di browser pada `uji-portal-andi-sinta` (tanpa disimpan): drop 10 JPG → tepat 10 upload 201, 10/10 foto sesuai urutan pilih, tidak ada yang menunggu, Simpan aktif. 10 media uji dihapus dari database dan folder upload.
- Belum ada test komponen (web belum memakai testing-library). Logika antrean tetap diuji lewat `upload-queue.test.ts`.
- File dari upload yang tidak disimpan tetap dibersihkan pembersihan harian setelah 24 jam (aturan 13–16). Menghapus gambar lama saat Simpan Konten belum dibahas.

---

## `db9a8d6` — Pembayaran tahap 12b: tab Pembayaran, form dengan bukti bayar, peringatan belum ada pembayaran (fitur 12)

**Tanggal:** 10 Desember 2026 · **Kebutuhan:** [`features/12-pembayaran.md`](features/12-pembayaran.md) §8 · **Keputusan:** [`00-kuesioner-fitur-12.md`](00-kuesioner-fitur-12.md) C, D

**Garis besar**
- **Web** (`apps/web/src/features/payment/`): tab **Pembayaran** di antara RSVP dan Akses Customer. Ringkasan "Harga template saat ini · Total tercatat (N pembayaran)", tabel mulai 640 px (tanggal `Sel, 8 Des 2026`, nominal, metode, catatan satu baris dengan judul penuh, gambar mini bukti, menu ⋯ Ubah/Hapus) dan kartu di bawah 640 px.
- **Form** Catat/Ubah Pembayaran: nominal diformat `Rp150.000` saat diketik (nominal default = sisa setelah DP, `defaultPaymentAmount`), tanggal dengan `max` hari ini WIB, metode (default Transfer), catatan dengan penghitung 0/500, `ImageField` bukti di dalam `MediaUploadScope` (Simpan nonaktif selama upload). Diperiksa dengan `paymentInputSchema` yang sama dengan API sebelum dikirim; error API per field (`proofMediaId` → field bukti).
- **Dialog** bukti ukuran penuh dengan "Buka di tab baru", dan konfirmasi hapus "Hapus catatan pembayaran Rp… tanggal …?".
- **Peringatan:** header detail undangan menampilkan "Belum ada catatan pembayaran. Catat sekarang" untuk undangan yang pernah diaktifkan dengan `paymentCount = 0`; dialog hasil aktivasi menampilkan baris yang sama dengan tombol "Catat Pembayaran". Simpan/hapus pembayaran memuat ulang detail undangan.
- **Shared:** `formatRupiah` di shared dihapus (sudah ada di `apps/web/src/shared/lib/format.ts`).
- **Test:** `formatPaidAt` (web).

**Masih terbuka**
- Dicek di browser pada undangan uji `uji-portal-andi-sinta` (pembayaran uji sudah dihapus): peringatan header → tab Pembayaran, nominal kosong ditolak, format rupiah saat mengetik, upload bukti, simpan → total & peringatan hilang, nominal default sisa (Rp6.000 dari harga Rp10.000 setelah DP Rp4.000), dialog bukti, ubah metode lewat ⋯, kartu di 375 px tanpa geser samping, hapus dengan konfirmasi → peringatan kembali.
- **Belum dicek di browser:** baris peringatan di dialog hasil aktivasi. Undangan uji tidak bisa diaktifkan ulang karena kontennya kurang foto Galeri, jadi statusnya dikembalikan ke AKTIF langsung di database dev.
- Gambar bukti uji yang sudah tidak dipakai akan dihapus pembersihan harian.
- Kartu pendapatan bulan ini di dashboard (fitur 13).

---

## `ef5baa9` — Pembayaran tahap 12a: tabel payments, API catatan pembayaran, bukti bayar sebagai rujukan media (fitur 12)

**Tanggal:** 10 Desember 2026 · **Kebutuhan:** [`features/12-pembayaran.md`](features/12-pembayaran.md) · **Keputusan:** [`00-kuesioner-fitur-12.md`](00-kuesioner-fitur-12.md)

**Garis besar**
- **Dokumen:** kuesioner fitur 12 (semua rekomendasi disetujui), spesifikasi 12 v2 (aturan 1–15: batas tanggal WIB & 2020, nominal default = sisa setelah DP, peringatan untuk undangan yang pernah aktif, demo 404, tanpa penguncian), model data 2.10 (`updated_by`, CHECK nominal, FK bukti `NO ACTION`, indeks), fitur 05 aturan 11 & 14 (bukti tetap di `/uploads`, bukti sebagai sumber rujukan), fitur 04 (tab Pembayaran), fitur 13 (pendapatan dari `revenueOfMonth`).
- **Migrasi** `payments` + enum `payment_method`, CHECK `0 < amount <= 100.000.000`, FK `proof_media_id` → `media` dengan `ON DELETE NO ACTION`.
- **Shared:** `payment/constants.ts` (metode & label, batas, pesan), `payment/amount.ts` (`formatRupiah`, `parseRupiahInput`, `defaultPaymentAmount`), `paymentInputSchema` (tanggal dibandingkan dengan hari ini WIB), tipe `PaymentItem`/`PaymentList`/`MonthlyRevenue`, `InvitationDetail.paymentCount`.
- **API** (`apps/api/src/features/payment/`): `GET/POST /api/admin/invitations/:id/payments`, `PUT/DELETE …/:paymentId`; bukti harus media undangan itu (`mediaService.findOwnImage`), pelanggaran FK karena bentrok dengan pembersihan dijawab 422 di `proofMediaId`; `paymentService.revenueOfMonth(year, month)` untuk dashboard fitur 13. Detail undangan membawa `paymentCount` (`_count` di query undangan).
- **Pembersihan media:** `findReferencedIds` ikut membaca `payments.proof_media_id`.
- **Test:** `payment.test.ts` (14 test: admin saja, beberapa catatan & urutan & total, nominal 0 & tanggal besok WIB, semua status & demo 404, `paymentCount` tanpa mengubah `updated_at`, bukti sendiri/asing/tidak ada, pembersihan menyimpan bukti dipakai dan menghapus bukti lama, database menolak hapus bukti dipakai tetapi hapus undangan tetap jalan, kosongkan bukti & catatan, ubah/hapus/404, pendapatan per bulan tanpa demo, portal tidak bisa membaca pembayaran); test shared untuk skema (batas hari WIB pukul 00.30) dan helper rupiah.
- **Perbaikan test:** `media.test.ts` mematikan cache sharp (`sharp.cache(false)`). Cache libvips membiarkan file hasil upload terbuka, sehingga di Windows folder upload test tidak bisa dikosongkan (`EBUSY`). Sekarang seluruh test API lulus di mesin ini (254 test).

**Masih terbuka**
- Tab Pembayaran, form, peringatan di header dan dialog aktivasi (tahap 12b).
- Kartu pendapatan bulan ini di dashboard (fitur 13).

---

## `124ff18` — Default pagination menjadi 10 baris

**Tanggal:** 10 Desember 2026 · **Kebutuhan:** [`features/08-tamu.md`](features/08-tamu.md) aturan 22, [`features/09-rsvp.md`](features/09-rsvp.md) aturan 16 · **Keputusan:** [`00-kuesioner-pagination.md`](00-kuesioner-pagination.md) (status)

**Garis besar**
- Atas permintaan setelah mencoba tampilannya: `INVITATION_PAGE_SIZE_DEFAULT`, `GUEST_PAGE_SIZE_DEFAULT`, dan `RSVP_PAGE_SIZE_DEFAULT` menjadi **10** (API dan web, termasuk 10 kartu per muat di ponsel/portal). Pilihan Baris menjadi 10/20/50/100; maksimal tetap 100.
- Test default diperbarui (`guest.test.ts`, test schema shared). Dokumen 04, 08, 09 ikut diperbarui.

**Masih terbuka**
- Dicek di browser: tab Tamu admin dengan 26 tamu menjadi 3 halaman, dan request ke server hanya `page=2&pageSize=10` (data diambil per halaman).
- `media.test.ts` masih gagal di mesin ini (`EBUSY`), sama seperti sebelumnya; test lain lulus.

---

## `bc19a0d` — Pagination daftar Undangan, Tamu, dan Kehadiran (ponsel & desktop)

**Tanggal:** 10 Desember 2026 · **Kebutuhan:** [`features/04-undangan.md`](features/04-undangan.md) §8, [`features/08-tamu.md`](features/08-tamu.md) §8, [`features/09-rsvp.md`](features/09-rsvp.md) aturan 17 · **Keputusan:** [`00-kuesioner-pagination.md`](00-kuesioner-pagination.md)

**Garis besar**
- **Tanpa perubahan API**: endpoint daftar undangan, tamu, dan RSVP sudah paginated. Yang diganti adalah tampilan web, yang sebelumnya hanya punya tombol Sebelumnya/Berikutnya (muncul setelah > 20 / > 50 baris) di desktop dan "Muat lebih banyak" di ponsel.
- **Shared:** `shared/ui/pagination.tsx` ("Menampilkan 51–100 dari 1.000 tamu", pilihan Baris 20/50/100, `‹ Sebelumnya 1 … 4 [5] 6 … 20 Berikutnya ›`, di bawah 640 px `‹ Halaman 5 / 20 ›`), `shared/lib/pagination.ts` (nomor halaman, rentang, parse `?page=`, dengan test), `usePageSize` (jumlah baris per daftar diingat di `localStorage`), `shared/ui/load-more.tsx` (muat otomatis ±600 px sebelum ujung daftar, tombol cadangan, "Coba lagi" setelah gagal), `shared/ui/back-to-top.tsx` (tombol ↑ kiri bawah di bawah 1024 px), `shared/lib/scroll.ts`.
- **Daftar Undangan:** halaman, status, kategori, dan pencarian disimpan di alamat (`history.replaceState` dengan state `null`, supaya `useSearchParams` Next.js ikut berubah). Kembali dari detail membuka halaman & filter yang sama; klik menu Undangan mengosongkan filter; halaman yang sudah tidak ada pindah ke halaman terakhir.
- **Tab Tamu & Kehadiran** (admin & portal): tabel memakai pagination bersama dan menggulir kembali ke filter saat pindah halaman; kartu ponsel mendapat penanda "156 tamu · 50 ditampilkan", muat otomatis, teks "Semua N tamu sudah ditampilkan", dan tombol ↑.
- **Portal:** tinggi header yang menempel diukur (`ResizeObserver` → `--portal-top`) agar tombol ↑ dan gulir ke filter berhenti tepat di bawah header.

**Masih terbuka**
- Dicek di browser dengan 130 tamu uji sementara di `uji-portal-andi-sinta` (sudah dihapus lagi): tabel Tamu 1280 px (Baris 20 → 8 halaman, nomor & "…", gulir ke filter), portal 375 & 360 px (muat 50 per guliran tanpa request ganda, penanda jumlah, ↑ sejajar "+ Tambah Tamu" di atas tab bar, tanpa geser samping), tab Kehadiran portal & RSVP admin, daftar Undangan (filter di alamat, Kembali dari detail, `?page=5` → halaman 1).
- Daftar Undangan baru berisi 2 undangan, jadi nomor halaman versi ringkas (< 640 px) belum terlihat dengan data sungguhan.
- Belum ada test komponen otomatis untuk `Pagination`/`LoadMore`.

---

## `b54da67` — Portal customer tahap 11b: halaman /kelola untuk ponsel, Buat PIN Baru (fitur 11)

**Tanggal:** 10 Desember 2026 · **Kebutuhan:** [`features/11-portal-customer.md`](features/11-portal-customer.md) · **Keputusan:** [`00-kuesioner-fitur-11.md`](00-kuesioner-fitur-11.md)

**Garis besar**
- **Halaman** `/kelola/[token]` (noindex, tanpa referrer): satu query `GET /api/portal/:token` memilih form PIN, "tidak ditemukan", "tidak tersedia", atau portal. Jawaban 401/403/404 disimpan sebagai data (bukan error), jadi saat jendela kembali fokus layar tidak berkedip "Memuat…" dan form PIN tidak kehilangan pesan salah/kunci atau digit yang sudah diketik.
- **Form PIN:** 6 kotak dengan keyboard angka, pindah otomatis, tempel/isi otomatis sekaligus, kirim begitu digit ke-6 masuk, sisa percobaan, kunci dengan jam buka lagi (kotak terbuka sendiri saat kunci habis).
- **Portal** (`apps/web/src/features/customer-portal/`): header (judul, status, tanggal berakhir, menu ⋯ Lihat Undangan / Keluar), tab Tamu / Pesan WA / Kehadiran di bawah layar pada ponsel dan di atas mulai 768 px, tab tersimpan di `?tab=`, tanda ● dan konfirmasi Keluar saat Pesan WA belum disimpan, banner hanya-baca saat BERAKHIR. Request apa pun yang mendapat 401/403 membuat portal memeriksa ulang status (sesi berakhir → form PIN dengan pesan).
- **Dirancang untuk ponsel** (kuesioner C5): tombol bulat "+ Tambah Tamu", dialog menjadi bottom sheet, isian 16 px (iOS tidak zoom), tombol & baris menu 44 px, chip status dengan jumlah, bilah progres kirim, kartu tamu dengan Kirim lebar, bilah Simpan Pesan menempel di atas tab bar, filter Kehadiran 2 kolom.
- **Admin:** tombol "Buat PIN Baru" di tab Akses Customer (konfirmasi, PIN baru langsung tampil, pesan sukses).
- **Shared UI:** `StatusBadge` pindah ke `shared/ui/status-badge.tsx`, hook `useBeforeUnload`, `ApiError.meta`, ukuran ponsel untuk `input`/`select`/`textarea`/`dialog`/`dropdown-menu`.

**Masih terbuka**
- Dicek di browser (server dev, undangan uji `uji-portal-andi-sinta` yang sengaja dibiarkan): ponsel 375 & 360 px tanpa geser samping di ketiga tab, desktop 1280 px, PIN salah/sisa percobaan, kunci setelah 5 kali salah (pesan tetap saat jendela fokus ulang), tambah tamu dari bottom sheet, bilah Simpan + ●, Keluar, sesi tetap setelah reload, Buat PIN Baru dari admin → sesi lama kembali ke form PIN → masuk dengan PIN baru.
- **Cek manual oleh Anda:** buka `/kelola` di ponsel sungguhan (Android & iPhone): keyboard angka, isi otomatis PIN, safe area bawah, tombol Kirim ke aplikasi WhatsApp.
- Belum ada test komponen otomatis untuk form PIN dan portal.
- `media.test.ts` masih gagal di mesin ini (`EBUSY`), sama seperti sebelumnya.

---

## `77d2167` — Portal customer tahap 11a: login PIN, penguncian, cookie portal, route portal (fitur 11)

**Tanggal:** 10 Desember 2026 · **Kebutuhan:** [`features/11-portal-customer.md`](features/11-portal-customer.md) · **Keputusan:** [`00-kuesioner-fitur-11.md`](00-kuesioner-fitur-11.md)

**Garis besar**
- **Dokumen:** kuesioner fitur 11 (semua rekomendasi disetujui, ditambah C5: portal dirancang untuk ponsel), spesifikasi 11 v2 (aturan 1–13), model data (`portal_lockouts.last_failed_at`, baris `*`, pengecualian `updated_at`), arsitektur (kode error portal, cookie portal).
- **Migrasi** `portal_lockouts` (PK undangan + IP, `failed_count`, `last_failed_at`, `locked_until`).
- **Shared:** konstanta & pesan portal (`portal/constants.ts`), `portalLoginSchema`, tipe `PortalInfo`/`PortalPinResult`, kode error `INVALID_PIN`/`LOCKED`/`PORTAL_CLOSED`, field `error.meta`.
- **API** (`apps/api/src/features/customer-portal/`): login PIN (`timingSafeEqual`, kunci per undangan + IP IPv6 /56, batas 50 per undangan, transaksi dengan advisory lock agar request paralel tidak lolos), cookie `come_portal` bertanda tangan HMAC dengan path `/api/portal/<token>` (tanpa tabel, 30 hari, diperbarui harian), `requirePortal`, `GET /api/portal/:token`, logout, `POST /api/admin/invitations/:id/portal/regenerate-pin`.
- **Route portal** tamu, RSVP (tanpa DELETE), WhatsApp: controller fitur 08–10 menjadi pabrik (`createXController(aktor, sumber id undangan)`) yang dipakai route admin dan portal. Upload CSV pindah ke `guest.upload.ts`. `AppError.portalClosed()` menggantikan 403 biasa di service.
- **Perbaikan:** simpan pesan WA tidak lagi mengubah `updated_at` (sebelumnya bisa memicu 409 di form Konten admin setelah menyimpan Pesan WA).
- **Test:** `portal.test.ts` (20 test: cookie & atributnya, salah PIN & sisa percobaan, kunci 15 menit & reset, IP lain, 422 tidak dihitung, DRAF/NONAKTIF 403 tanpa hitung, batas 50 dari banyak IP, request paralel, token lain, cookie dirusak/kedaluwarsa/diperbarui, logout, nonaktif saat session terbuka, route portal AKTIF/BERAKHIR, data undangan lain, `updated_at` tetap, PIN baru).

**Masih terbuka**
- Halaman `/kelola/[token]` dan tombol "Buat PIN Baru" (tahap 11b).
- `media.test.ts` masih gagal di mesin ini (`EBUSY` di folder temp Windows), sama seperti sebelumnya; test lain lulus.

---

## `08ee1c1` — WhatsApp tahap 10b: tab Pesan WA, tombol Kirim, menu ⋯, Link Umum (fitur 10)

**Tanggal:** 10 Desember 2026 · **Kebutuhan:** [`features/10-whatsapp.md`](features/10-whatsapp.md) · **Keputusan:** [`00-kuesioner-fitur-10.md`](00-kuesioner-fitur-10.md)

**Garis besar**
- **Web WhatsApp** (`apps/web/src/features/whatsapp/`): `whatsappApi` dengan `scope` admin/portal, query pesan (simpan/kembalikan langsung ke cache), `useWaLinkBuilder` (link `wa.me` per tamu dari pesan + konteks). Komponen `WaMessageEditor` (textarea, penghitung, chip variabel, label default/khusus, Simpan, Batalkan, Kembalikan ke Default dengan konfirmasi, pratinjau tamu terbaru atau contoh, info judul/tanggal kosong), `WaPreviewBubble`, `SendButton` (tautan `wa.me`, klik tengah juga menandai), `PublicLinkTools` (Salin Link Umum, Buat link dengan nama `?to=`).
- **Detail undangan:** tab **Pesan WA** di antara Tamu dan RSVP, tetap terpasang saat tersembunyi dan ikut tanda ●/peringatan keluar halaman. Menyimpan konten memuat ulang konteks pesan (judul, tanggal).
- **Tab Tamu:** tombol hijau Kirim + Salin Link + menu ⋯ (Ubah, Tandai sudah/belum dikirim, Hapus) di tabel dan kartu (`GuestRowActions`). Setelah Kirim/tandai, baris dan penghitung diperbarui di cache tanpa memuat ulang; daftar dimuat ulang saat filter, cari, atau halaman berubah; daftar tamu tidak lagi dimuat ulang saat jendela kembali fokus. Tamu berikutnya yang belum dikirim disorot dan Kirim-nya mendapat fokus (Enter = kirim berikutnya). Gagal simpan setelah Kirim → pesan di baris. Kirim nonaktif saat undangan tidak AKTIF; info pengirim admin; tautan "Ubah pesan WA".
- **Shared UI:** `dropdown-menu.tsx` (Popover API: tidak terpotong tabel, Escape/klik luar menutup, panah/Home/End, membuka ke atas jika ruang bawah kurang, fokus kembali ke tombol). `insert-text.ts` pindah dari fitur kategori ke `shared/lib`. `readGuestNameParam` memakai `tidyFreeGuestName` dari shared.
- **Dokumen:** struktur kode spesifikasi 10 (arah impor `invitation` → `guest` → `whatsapp`).

**Masih terbuka**
- Dicek di browser (server dev, undangan & tamu uji yang sudah dihapus): pratinjau & simpan & ●, Kembalikan ke Default + konfirmasi, link `wa.me` tiap tamu (didekode, sama dengan pratinjau, termasuk nama berisi `{link_undangan} $&` dan emoji), Kirim dengan filter "Belum dikirim" (baris tetap, penghitung naik, sorotan + fokus, Enter), menu ⋯ dengan keyboard, filter memuat ulang, Link dengan nama, kartu 375 px, Kirim nonaktif saat NONAKTIF. Navigasi ke wa.me dicegah saat pengecekan, jadi WhatsApp sungguhan belum dibuka.
- **Cek manual oleh Anda:** buka link Kirim di Android, iPhone, dan WhatsApp Desktop/Web dengan pesan terpanjang (kuesioner E1).
- Belum ada test komponen otomatis untuk tab Pesan WA dan tombol Kirim.
- Tab Tamu & Pesan WA portal menunggu fitur 11.

---

## `fe7253a` — WhatsApp tahap 10a: pesan WA, penanda kirim, renderMessage & buildWaLink (fitur 10)

**Tanggal:** 10 Desember 2026 · **Kebutuhan:** [`features/10-whatsapp.md`](features/10-whatsapp.md) · **Keputusan:** [`00-kuesioner-fitur-10.md`](00-kuesioner-fitur-10.md)

**Garis besar**
- **Dokumen:** kuesioner fitur 10, spesifikasi 10 v2 (aturan 1–21), catatan di 04 (tab Pesan WA di antara Tamu dan RSVP), 08 v4 (tombol Kirim & menu ⋯), 11 (route portal WhatsApp yang tinggal dipasang), 02 (`\r\n` dinormalisasi), model data (pesan sama dengan default disimpan null), arsitektur (`whatsapp/variables.ts`).
- **Shared:** `whatsapp/message.ts`: `renderMessage()` (satu kali jalan, variabel kosong dibiarkan), `buildWaLink()` (encode UTF-8, setengah emoji diganti �), `tidyFreeGuestName()` dan `buildNamedInvitationLink()` untuk `?to=`, contoh tamu pratinjau. `waMessageField` menormalisasi `\r\n` → `\n` (juga untuk pesan default kategori). `updateWaMessageSchema`, `WaMessageDetail`, pesan-pesan UI.
- **API** (`apps/api/src/features/whatsapp/`): `/api/admin/invitations/:id/wa-message` GET/PUT/DELETE (`{ message, isDefault, defaultMessage, context }`, pesan sama dengan default disimpan null) dan `…/guests/:guestId/sent` POST/DELETE (mengembalikan item tamu). Penanda kirim ditulis lewat `guestService.setSent()`. Service menerima aktor `admin`/`customer` untuk fitur 11; undangan demo 404. Tanpa migrasi: kolomnya sudah ada.
- **Test:** unit (`renderMessage`, `buildWaLink`, `?to=`, normalisasi baris baru), integrasi API (default vs pesan sendiri, konteks DRAF kosong, simpan + normalisasi, 422, sama dengan default → null, kembali ke default mengikuti perubahan default kategori, kirim/kirim ulang/batal, penghitung daftar tamu, tamu undangan lain 404, admin di status apa pun, demo 404, login, aktor customer AKTIF/BERAKHIR/DRAF).

**Masih terbuka**
- Tab Pesan WA, tombol Kirim, menu ⋯, sorotan tamu berikutnya, Link Umum (tahap 10b).
- Route portal `/api/portal/:token/wa-message` dan `…/sent` menunggu `requirePortal` di fitur 11.
- `media.test.ts` gagal di mesin ini (`EBUSY` saat menghapus file di folder temp Windows), juga di `main` tanpa perubahan ini; test lain lulus.

---

## `6efc41f` — Versi Node dikunci ke 24

**Tanggal:** 10 Desember 2026 · **Kebutuhan:** permintaan langsung (tanpa spesifikasi)

**Garis besar**
- `.node-version` baru (`24`), pendamping `.nvmrc`, untuk fnm, mise, asdf, nodenv.
- `package.json`: `engines.node` dari `>=24` menjadi `^24`, sama dengan `.nvmrc` dan image Docker `node:24`.
- `pnpm-workspace.yaml`: `engineStrict: true`, sehingga `pnpm install` menolak versi Node selain 24.
- README: catatan versi Node dan `fnm use` / `nvm use` di Mulai Cepat.

**Masih terbuka**
- Dicek: `pnpm install` lolos di Node 24.22.1 dan ditolak di Node 20. Di Node 26 pnpm 12 sendiri gagal jalan di mesin ini, jadi penolakan `engines` belum terlihat di sana.
- Pindah versi otomatis saat `cd` bergantung pada setelan version manager masing-masing (fnm `--use-on-cd`); nvm-windows tetap manual (`nvm use 24`).

---

## `3eb202d` — Dashboard admin: konten selebar layar

**Tanggal:** 9 Desember 2026 · **Kebutuhan:** permintaan langsung (tanpa spesifikasi)

**Garis besar**
- `AdminLayout`: `<main>` tidak lagi dibatasi `max-w-5xl` dan tidak ditengahkan, jadi di layar lebar konten memenuhi area di samping sidebar. Form yang memang sempit (Akun, wizard buat undangan) tetap memakai batas lebarnya sendiri.

**Masih terbuka**
- Dicek di browser pada lebar 1600 px (detail undangan tab Tamu, daftar undangan, Ringkasan).

---

## `7d7ef81` — RSVP tahap 09b: form RSVP, tab RSVP, status RSVP di tab Tamu (fitur 09)

**Tanggal:** 9 Desember 2026 · **Kebutuhan:** [`features/09-rsvp.md`](features/09-rsvp.md) · **Keputusan:** [`00-kuesioner-fitur-09.md`](00-kuesioner-fitur-09.md)

**Garis besar**
- **Form RSVP** (`apps/web/src/templates/_core/`): `useRsvpForm` mengisi ulang jawaban tamu terdaftar dari `ctx.guest.rsvp`, memberi `submitLabel` ("Perbarui Konfirmasi"), `canEdit`/`editHint` (link bebas tanpa "Ubah Jawaban"), dan state honeypot; komponen baru `RsvpHoneypot`. Section `Rsvp` elegan-01 memakainya.
- **Web RSVP** (`apps/web/src/features/rsvp/`): `rsvpApi` dengan `scope` admin/portal, query daftar per halaman & "Muat lebih banyak", rekap, hapus. `RsvpManager`: total respons, 4 kartu rekap, Unduh CSV, cari, filter kehadiran & terdaftar, tabel (≥ 1024 px) atau kartu, dialog hapus (prop `canDelete`, info "hubungi admin" untuk portal). `AttendanceBadge` dipakai juga di daftar tamu.
- **Detail undangan:** tab "RSVP" di antara Tamu dan Akses Customer.
- **Tab Tamu:** filter RSVP; status RSVP ("Hadir · 2", "Belum RSVP") di bawah status kirim dalam satu kolom "Status", agar tabel tetap muat di 1024 px. `useMediaQuery` pindah ke `shared/hooks`.
- **Test:** render template (isi ulang jawaban, tombol, honeypot).

**Masih terbuka**
- Dicek di browser (server dev): kirim lewat link personal, isi ulang + "Perbarui Konfirmasi", link bebas tanpa "Ubah Jawaban", tab RSVP (rekap, filter, hapus, BOM CSV), kolom & filter RSVP tab Tamu di 1024 px, kartu ponsel 375 px. Data uji sudah dihapus. Belum ada test komponen otomatis untuk tab RSVP.
- CSV belum dibuka di Excel customer (pemisah koma, aturan 22).
- Tab Kehadiran portal menunggu fitur 11.

---

## `580c5e8` — RSVP tahap 09a: data, API kirim & admin, status RSVP di daftar tamu (fitur 09)

**Tanggal:** 9 Desember 2026 · **Kebutuhan:** [`features/09-rsvp.md`](features/09-rsvp.md) · **Keputusan:** [`00-kuesioner-fitur-09.md`](00-kuesioner-fitur-09.md)

**Garis besar**
- **Dokumen:** kuesioner fitur 09, spesifikasi 09 v2 (aturan 1–22), tabel `rsvps` di model data (dengan `responded_at`), catatan di 03 (`ViewContext.guest.rsvp`, `RsvpHoneypot`), 04 (tab RSVP), 07 (`guest.rsvp`, `isRsvpOpen` pindah ke fitur RSVP), 08 v3 (aturan 4 kode tamu kini membuka jawaban RSVP, kolom/filter RSVP), 11 (route portal RSVP yang tinggal dipasang), arsitektur (`TRUST_PROXY` wajib di produksi).
- **Shared:** `rsvp/constants.ts` (batas, pesan, nama field honeypot), `createRsvpSchema` + field `website`, `listRsvpsQuerySchema`, `types/rsvp.ts`, field `rsvp` di `GuestItem` dan filter `rsvp` di daftar tamu, `guest.rsvp` di respons halaman publik.
- **Database:** tabel `rsvps` + enum `rsvp_attendance`, `guest_id` unik dengan FK `ON DELETE SET NULL`, CHECK `pax` (TIDAK_HADIR = 0, lainnya 1–20), index `(invitation_id, responded_at)`; migrasi `20261209150421_rsvps`.
- **API** (`apps/api/src/features/rsvp/`): `POST /api/public/invitations/:slug/rsvp` (404 DRAF/demo, 403 tertutup, upsert satu baris per tamu terdaftar, entri baru untuk link bebas atau kode yang tidak ditemukan, honeypot, rate limit 10/menit per IP + slug); `/api/admin/invitations/:id/rsvps` daftar (filter kehadiran/terdaftar, cari nama/nomor, terbaru di atas), `/summary`, `/export.csv` (BOM, nomor format tampilan, label, waktu WIB), hapus. Service menerima aktor `admin`/`customer` untuk fitur 11; undangan demo 404.
- **Fitur lain:** `isRsvpOpen` dipakai bersama halaman publik dan endpoint kirim; `?g=` mengirim jawaban sebelumnya; daftar tamu memuat `rsvp` dan filter `rsvp`; mengubah nama tamu ikut mengubah nama RSVP tanpa mengubah waktu respons. Web: `ViewContext.guest.rsvp` diteruskan ke template.
- **Test:** unit (skema, ekspor CSV), integrasi API (dua kiriman & kiriman bersamaan, link bebas, kode tak dikenal, pax, tertutup/404, honeypot, rate limit, jawaban sebelumnya di `?g=`, daftar/filter/cari, rekap, CSV, hapus, demo, aktor customer, hapus & ganti nama tamu, kolom/filter RSVP tamu).

**Masih terbuka**
- Form RSVP (isi ulang, "Perbarui Konfirmasi", honeypot, `canEdit`), tab RSVP, dan kolom RSVP di tab Tamu (tahap 09b).
- Route portal `/api/portal/:token/rsvps` menunggu `requirePortal` di fitur 11.

---

## `1fedc59` — Tamu: kartu di bawah 1024 px (perbaikan fitur 08)

**Tanggal:** 9 Desember 2026 · **Kebutuhan:** [`features/08-tamu.md`](features/08-tamu.md) §8

**Garis besar**
- `GuestManager` memakai tabel mulai lebar 1024 px (sebelumnya 768 px); di bawahnya memakai kartu. Kolom nama di `GuestTable` diberi lebar minimum.
- Ditemukan saat demo: di lebar sekitar 800 px, sidebar admin membuat tabel terlalu sempit sehingga nama terlipat dan tombol Hapus terpotong.

**Masih terbuka**
- Dicek di browser pada lebar 800 px (kartu) dan 1280 px (tabel); belum ada test komponen otomatis.

---

## `3c9ce95` — Tamu tahap 08b: tab Tamu di dashboard admin (fitur 08)

**Tanggal:** 9 Desember 2026 · **Kebutuhan:** [`features/08-tamu.md`](features/08-tamu.md) · **Keputusan:** [`00-kuesioner-fitur-08.md`](00-kuesioner-fitur-08.md)

**Garis besar**
- **Web** (`apps/web/src/features/guest/`): `guestApi` dengan `scope` admin/portal (fitur 11 tinggal memakai `scope="portal"`), query daftar per halaman (desktop) dan "Muat lebih banyak" (ponsel, `useMediaQuery`), mutasi yang menyegarkan semua daftar undangan.
- **`GuestManager`**: penghitung "Total X tamu · Y sudah dikirim", cari nama/nomor, filter status kirim, tabel (desktop) atau kartu (ponsel), checkbox + hapus massal, Salin Link, Ubah, Hapus, prop `readOnly`, info link personal saat undangan belum AKTIF, tombol nonaktif saat batas 1.000 tercapai.
- **Dialog:** `GuestFormDialog` (pemberitahuan reset status kirim saat nomor berubah), `DeleteGuestsDialog` (nama atau jumlah), `ImportCsvDialog` (unduh contoh, tips Excel, cek ekstensi & ukuran di browser) dan `ImportReport` (maks. 100 baris di layar, "Unduh baris gagal" dibuat di browser dengan `toCsv`).
- **Detail undangan:** tab "Tamu" di antara Pengaturan dan Akses Customer. `apiRequest` kini mengirim `FormData` sebagai multipart.
- **Test:** unit CSV baris gagal dan cek file CSV.

**Masih terbuka**
- Dicek di browser (server dev): tambah tamu, tolak nomor duplikat, import CSV `;` Windows-1252 dengan baris gagal dan laporan, nama beraksen, `?g=` menampilkan nama tamu, kartu ponsel, cari nomor, hapus massal. Dialog Ubah (reset status kirim), unduh contoh CSV, dan unduh baris gagal belum dicek di browser; belum ada test komponen otomatis.
- Import file yang disimpan langsung dari Excel (bukan buatan test) belum dicek.

---

## `d82c26e` — Tamu tahap 08a: data, API, import CSV, link personal (fitur 08)

**Tanggal:** 9 Desember 2026 · **Kebutuhan:** [`features/08-tamu.md`](features/08-tamu.md) · **Keputusan:** [`00-kuesioner-fitur-08.md`](00-kuesioner-fitur-08.md)

**Garis besar**
- **Dokumen:** kuesioner fitur 08, spesifikasi 08 v2 (aturan 1–27, bagian yang dibangun fitur 09/10/11), tabel `guests` di model data, catatan di 04 (tab Tamu), 07 (`?g=` selesai), 09 (kolom/filter RSVP, FK `ON DELETE SET NULL`, `toCsv`), 10 (`sent_at` & reset saat nomor berubah), 11 (aktor customer & route portal), arsitektur (csv-parse).
- **Shared** (`packages/shared/src/`): `guest/constants.ts` (batas & pesan), `guest/csv.ts` (header & alias, deteksi pemisah, notasi ilmiah Excel, `escapeCsvCell`/`toCsv` dengan BOM dan perlindungan formula), `normalizePhoneQuery`, `schemas/guest.ts`, `types/guest.ts`.
- **Database:** tabel `guests` + enum `guest_source`, unik `(invitation_id, phone)` dan `(invitation_id, code)`, index `(invitation_id, created_at)`; migrasi `20261209142813_guests`.
- **API** (`apps/api/src/features/guest/`): `/api/admin/invitations/:id/guests` — daftar (terbaru di atas, cari nama/nomor, filter `sent`, penghitung total & terkirim), tambah, ubah (kode tetap, `sent_at` direset saat nomor berubah), hapus, hapus massal, import CSV (multer 1 MB, `csv-parse`, cadangan Windows-1252, laporan per baris dengan nomor baris Excel), contoh CSV. Tulis tamu berjalan di transaksi yang mengunci baris undangan (batas 1.000 & duplikat). Kode dari `crypto.randomInt`. Undangan demo 404. Service menerima aktor `admin`/`customer` (aturan status portal) untuk fitur 11.
- **Halaman publik:** `findGuestByCode` mencari di tabel `guests` lewat `guestService`, jadi `?g=` menampilkan nama tamu (web sudah memakai `guest` dari API sejak fitur 07).
- **Test:** unit (CSV shared, pembaca CSV API, pembuat kode), integrasi API tamu (CRUD, duplikat, batas, import 300 baris, Windows-1252, dua import bersamaan, aktor customer, `?g=`).

**Masih terbuka**
- Tab Tamu di dashboard admin (tahap 08b).
- Route portal `/api/portal/:token/guests` menunggu `requirePortal` di fitur 11; kolom/filter RSVP di fitur 09; tombol Kirim WA di fitur 10.
- Import CSV dari file Excel asli (Windows, versi Indonesia) belum dicek manual; diuji dengan file buatan test.

---

## `41f8bb5` — Tampilan undangan: publik, preview, demo (fitur 07)

**Tanggal:** 9 Desember 2026 · **Kebutuhan:** [`features/07-tampilan-undangan.md`](features/07-tampilan-undangan.md) · **Keputusan:** [`00-kuesioner-fitur-07.md`](00-kuesioner-fitur-07.md)

**Garis besar**
- **Dokumen:** kuesioner fitur 07, spesifikasi 07 v2 (aturan 1–13, bentuk respons publik), catatan di 03 (performa foto cover, render konten kosong), 04 (preview & demo selesai, tombol "Buka Undangan"), 06 (musik demo selesai), 08 (`findGuestByCode`), 09 (`rsvp.open` & form di preview), arsitektur (rate limit halaman publik di Nginx, env web).
- **Shared** (`packages/shared/src/`): `ogTitlePrefix` di definisi kategori ("The Wedding of"), `invitation/page-title.ts` (`getPageTitle`, `getDemoPageTitle`, ukuran OG 1200×630), `guest/code.ts` (alfabet & format kode tamu), `types/public-invitation.ts` (`PublicInvitationResult`), `updateDemoMusicSchema`.
- **API** (`apps/api/src/features/public-invitation/`): `GET /api/public/invitations/:slug?g=`, `/preview/:token`, `/demo/:templateSlug` tanpa login, `Cache-Control: no-store`, tanpa rate limit per IP. Respons daftar putih (repository hanya membaca kolom halaman), section aktif saja, status efektif (DRAF 404; NONAKTIF/BERAKHIR/template dihapus hanya judul), `rsvp.open` per mode, musik, OG dari versi JPEG foto cover (`mediaService.ogUrlOf`) atau gambar default template. `?g=` diterima, pencariannya menunggu fitur 08.
- **Musik demo:** `PUT /api/admin/categories/:code/demo/music` (aturan 06 no. 11, tanpa kunci optimistik) dan kartu "Musik Demo" di editor demo; versi baru dicatat sebagai simpanan tab sendiri agar simpan konten tidak bentrok.
- **Web:** halaman `/[slug]` (redirect 308 huruf besar, 404 format salah), `/preview/[token]`, `/demo/[template]` dari database (menggantikan `demoContent` dari kode), `app/not-found.tsx` netral, `StatusPage`, `InvitationPage`, metadata Open Graph/Twitter dengan URL absolut. Env baru `APP_URL` di web (divalidasi di `instrumentation.ts`, ditambahkan ke `.env.example` dan `docker-compose.yml`). Tombol "Buka Undangan" di detail undangan saat AKTIF. Foto cover `elegan-01` dimuat `fetchPriority="high"`.
- **Test:** integrasi API publik & musik demo (16), unit test helper halaman, render semua template dengan konten kosong dan konten demo.

**Masih terbuka**
- Preview link WhatsApp sungguhan belum dicek (butuh domain publik); meta tag di `<head>` sudah dicek lewat HTML dengan user agent WhatsApp.
- Dicek di browser (server dev, tampilan ponsel): halaman publik dengan `?to=`, kunci scroll & "Buka Undangan", preview dengan RSVP simulasi, demo dari database, redirect huruf besar, 404, kartu "Musik Demo" lalu musik diputar & dijeda di link demo, tombol "Buka Undangan" admin. Belum ada test komponen otomatis untuk kartu Musik Demo.
- Label tombol kehadiran RSVP `elegan-01` ("TIDAK HADIR", "MASIH RAGU") terpotong di lebar 375 px (desain fitur 03).
- Kirim RSVP di halaman publik gagal sampai fitur 09; nama dari `?g=` menunggu fitur 08; rate limit halaman publik menunggu Nginx.

---

## `06cf3d2` — Koleksi musik (fitur 06)

**Tanggal:** 9 Desember 2026 · **Kebutuhan:** [`features/06-musik.md`](features/06-musik.md) · **Keputusan:** [`00-kuesioner-fitur-06.md`](00-kuesioner-fitur-06.md)

**Garis besar**
- **Dokumen:** kuesioner fitur 06, spesifikasi 06 v2 (aturan 1–12), tabel `music` di model data, catatan di fitur 04 (pilihan musik selesai) dan fitur 07 (pemutaran & pilihan musik undangan demo).
- **Shared** (`packages/shared/src/`): `schemas/music.ts` (judul ≤ 150, URL `https:` ≤ 500 tanpa memaksa `.mp3`, `getMusicUrlError`, `hasMp3Extension`, pesan 409), `types/music.ts` (`MusicItem`). Skema pengaturan undangan menolak `musicEnabled` tanpa `musicId`.
- **Database:** tabel `music` (`created_at`/`updated_at`), foreign key `invitations.music_id → music` `ON DELETE RESTRICT` + index; migrasi `20261209100000_music`.
- **API** (`apps/api/src/features/music/`): daftar (urut judul, filter `active`, `usedCount` menghitung semua undangan termasuk demo dan yang musiknya dimatikan), tambah, ubah lengkap, hapus (409 `CONFLICT` jika dipakai; pelanggaran FK karena balapan juga jadi 409). API tidak mengunduh link musik (SSRF).
- **Pengaturan undangan:** memilih musik lain hanya boleh musik aktif, musik yang sudah dipilih tetap boleh walau nonaktif; musik yang terhapus di tengah simpan jadi error field.
- **Web** (`apps/web/src/features/music/`): halaman `/admin/musik` (tabel, dialog tambah/ubah dengan Tes Putar, toggle aktif, hapus dengan konfirmasi, peringatan musik yang dipakai), menu sidebar "Musik", `MusicSelect` + toggle "Musik aktif" di tab Pengaturan. Pemutar pratinjau bersama (`lib/preview-player.ts`): satu suara per halaman, berhenti saat dialog ditutup.

**Masih terbuka**
- Pemutaran musik di halaman publik/demo/preview dan pilihan musik undangan demo dikerjakan di fitur 07; `MusicPlayer` tidak diubah.
- Halaman `/admin/musik` dan tab Pengaturan sudah dicek manual di browser (tambah musik, Tes Putar, pilih musik di Pengaturan), tetapi belum ada test komponen otomatis; API diuji integrasi, pemutar pratinjau diuji unit.
- Test media (`media.test.ts`) gagal di Windows karena file `.webp` terkunci saat folder upload test dibersihkan (`EBUSY`); sudah terjadi sebelum fitur ini.

---

## `163c98f` — Media tahap 05b: field upload di form konten (fitur 05)

**Tanggal:** 8 Desember 2026 · **Kebutuhan:** [`features/05-media.md`](features/05-media.md) · **Keputusan:** [`00-kuesioner-fitur-05.md`](00-kuesioner-fitur-05.md)

**Garis besar**
- **Fitur media di web** (`apps/web/src/features/media/`): `uploadMedia()` lewat XMLHttpRequest (progres upload, error jadi `ApiError`), cek tipe & ukuran di browser, `MediaUploadScope` (undangan pemilik upload + status "masih mengunggah").
- **`ImageField`**: klik atau seret, pratinjau, progres, batal, ganti, hapus. **`ImageListField`**: banyak file sekaligus (3 berjalan bersamaan, masuk sesuai urutan pilihan, file gagal tidak menahan yang lain), jatah slot dengan pesan, urutkan dengan @dnd-kit (mouse/sentuh/keyboard), hapus per foto, penghitung "n/10", error per foto. Keduanya memakai `value`/`onChange`, jadi bisa dipakai form pembayaran (fitur 12).
- **Editor konten:** `ContentImageField`/`ContentImageListField` (`editor/image-fields.tsx`) menggantikan `ImageFieldPlaceholder` di cover (dengan versi OG), mempelai, galeri, love story, dan QRIS. Tombol Simpan nonaktif selama upload ("Menunggu upload selesai"). Error 422 per foto dari API menandai foto itu.
- **Dokumen:** struktur kode di fitur 05, catatan field gambar di fitur 04 (galeri tidak perlu dinonaktifkan lagi).

**Masih terbuka**
- Dicek di browser lewat image Docker produksi (upload cover & galeri, batas 10 foto, file non-gambar, urutkan dengan mouse & keyboard, hapus, simpan, error per foto), tetapi belum ada test komponen otomatis; logika antrean dan aturan file diuji unit.
- Nginx (sajikan `/uploads`, `client_max_body_size 6m`) dan rujukan bukti bayar untuk pembersihan masih menunggu tahap deployment dan fitur 12.

---

## `d541e7f` — Media tahap 05a: upload, pemrosesan, rujukan konten, pembersihan (fitur 05)

**Tanggal:** 8 Desember 2026 · **Kebutuhan:** [`features/05-media.md`](features/05-media.md) · **Keputusan:** [`00-kuesioner-fitur-05.md`](00-kuesioner-fitur-05.md)

**Garis besar**
- **Dokumen:** spesifikasi 05 v2 (aturan 1–17), tabel `media` di model data, arsitektur (penyajian `/uploads` sebelum Nginx, env baru, langkah start API), catatan di fitur 04, 07, 12, README.
- **Shared** (`packages/shared/src/media/`): batas & pesan upload (5 MB, 50 MP, 1600 px, OG 1200×630, galeri 10, 60/menit), `collectImages`/`collectMediaIds`/`rewriteImageUrls` yang menelusuri konten secara generik, tipe `MediaUpload`.
- **Database:** tabel `media` (`invitation_id` wajib & hapus berantai, `og_path` boleh null, `created_at`); migrasi `20261208150121_media`.
- **API** (`apps/api/src/features/media/`): `POST /api/admin/media` (multer di memori, rate limit per admin, tipe dicek dari isi file, sharp: putar sesuai EXIF, buang EXIF, WebP ≤ 1600 px, versi OG hanya jika `og=true`), file ditulis ke nama sementara lalu di-rename di `UPLOAD_DIR/YYYY/MM/<uuid v4>.webp`. Express menyajikan `/uploads` dengan cache 1 tahun (env `SERVE_UPLOADS`), Next.js meneruskan `/uploads/*` ke API.
- **Undangan:** simpan konten menolak `mediaId` yang bukan milik undangan itu (error per field) dan menulis ulang `url` dari database; hapus undangan menghapus file gambarnya setelah transaksi.
- **Pembersihan:** `cleanupOrphanMedia()` menghapus media tak dirujuk dan file tanpa baris yang berumur > 24 jam; dijadwalkan 5 menit setelah start lalu tiap 24 jam, plus skrip `media:cleanup`.
- **Konfigurasi:** env `UPLOAD_DIR` (dicek bisa ditulis saat start) dan `SERVE_UPLOADS`; volume Docker `uploads` di `/app/uploads` (milik user `node`).

**Masih terbuka**
- Komponen `ImageField`/`ImageListField` dan penggantian placeholder di form (tahap 05b); sampai itu, galeri masih harus dinonaktifkan agar undangan bisa diaktifkan.
- Nginx belum ada: saat dibuat, sajikan volume `uploads` di `/uploads`, set `client_max_body_size 6m`, lalu `SERVE_UPLOADS=false`.
- Bukti bayar belum dihitung sebagai rujukan oleh pembersihan (ditambahkan di fitur 12).
- Rate limit upload di memori (sama seperti login): tidak cocok untuk banyak proses API.

---

## `1b57357` — Undangan tahap 04b: editor konten & editor demo (fitur 04)

**Tanggal:** 8 Desember 2026 · **Kebutuhan:** [`features/04-undangan.md`](features/04-undangan.md)

**Garis besar**
- **Editor konten** (`apps/web/src/features/invitation/components/editor/`): satu form untuk seluruh `content`, panel per section (toggle, buka/tutup, tanda merah + jumlah masalah), tombol simpan menempel di bawah layar. Validasi memakai `validateContent` dari shared sebelum dikirim; error 422 dari API dipetakan ke field yang sama. Setelah simpan gagal, error diperbarui langsung saat admin mengetik.
- **Form 12 section Pernikahan** (`forms/pernikahan/`): nama field dicek tipe `PernikahanContent`. Item berulang (acara, love story, rekening, live streaming) bisa ditambah, dihapus, diurutkan dengan drag & drop (`@dnd-kit`) atau tombol panah. Alamat kado bisa dinyalakan/dimatikan. Field gambar memakai placeholder sampai fitur 05.
- **Halaman detail:** tab Konten memakai editor (menggantikan `ContentOverview`); tab Konten dan Pengaturan tetap terpasang saat berpindah tab; tanda ● pada tab yang punya perubahan; peringatan saat meninggalkan halaman; "Buka Konten" dari dialog aktivasi menandai semua isian yang kurang; "Aktifkan" meminta konten disimpan dulu.
- **Perubahan bersamaan:** form menyimpan versi `updatedAt` yang sedang diedit (`useEditBase`, `lib/own-versions.ts`), sehingga refetch di latar belakang tidak lagi membuat simpanan menimpa perubahan admin lain tanpa 409. Berlaku juga untuk tab Pengaturan.
- **Editor demo:** `/admin/kategori/[code]/demo`, tombol "Edit Demo" di daftar kategori kini aktif. Demo disimpan dengan validasi draf; section aktif yang belum lengkap ditandai kuning (aturan 25).

**Masih terbuka**
- Field gambar menunggu fitur 05; galeri harus dinonaktifkan agar undangan bisa diaktifkan.
- Tombol back/forward browser tidak memicu peringatan perubahan belum disimpan.
- Editor konten dan editor demo sudah dicek manual di browser, tetapi belum ada test komponen otomatis.

---

## `fd4f083` — Undangan tahap 04a: data, API, daftar, buat, pengaturan, aktivasi (fitur 04)

**Tanggal:** 8 Desember 2026 · **Kebutuhan:** [`features/04-undangan.md`](features/04-undangan.md) · **Keputusan:** [`00-kuesioner-fitur-04.md`](00-kuesioner-fitur-04.md)

**Garis besar**
- **Dokumen:** spesifikasi 04 v2 (aturan 1–26), model data `invitations` diperbarui, catatan di fitur 05/06/07/08/11 tentang bagian yang sudah dibuat di fitur 04.
- **Shared** (`packages/shared/src/`): `invitation/` (status efektif + mode validasi, aturan & saran slug, tanggal → 23:59:59 WIB), `guest/phone.ts` (`normalizePhone`, `formatPhone`), skema request & tipe respons undangan, kode error `EDIT_CONFLICT`.
- **Database:** tabel `invitations` + enum `invitation_status`; partial unique index satu demo per kategori (preview feature Prisma `partialIndexes`); CHECK: undangan non-demo wajib punya slug/template/token preview, `ACTIVE` wajib punya `ends_at`, `rsvp_max_pax` 1–20; `music_id` belum ber-FK (fitur 06). Migrasi `20261208141336_invitations`.
- **API** (`apps/api/src/features/invitation/`): daftar (filter status efektif di SQL, kategori, cari, halaman), buat, detail, simpan konten (validasi sesuai status, kunci optimistik `updatedAt`), pengaturan, cek slug, aktivasi (semua masalah dilaporkan sekaligus; link kelola + PIN hanya di aktivasi pertama), nonaktifkan, hapus (konfirmasi slug), akses portal, demo per kategori. Demo dibuat oleh sync kategori; `usedCount` template dan `demoInvitationId` kategori kini terisi.
- **Keamanan:** `shared/lib/crypto.ts` (token acak 24 karakter, PIN 6 digit, AES-256-GCM dengan kunci HKDF dari env baru `APP_KEY`). `APP_KEY` ditambahkan ke config, `.env.example`, `docker-compose.yml`, README.
- **Web** (`apps/web/src/features/invitation/`): `/admin/undangan` (tabel, filter, cari, halaman), `/admin/undangan/baru` (wizard 3 langkah), `/admin/undangan/[id]` (header status + aksi, tab Konten sementara, Pengaturan, Akses Customer), dialog aktivasi (error per section / link + PIN + "Salin Semua"), dialog nonaktifkan & hapus. Komponen baru `Dialog`, `Select`, `CopyButton`, Alert `warning`, hook `useDebouncedValue`, `formatDay`. Menu sidebar "Undangan".

**Masih terbuka**
- Editor konten per section dan editor demo (tahap 04b); tombol "Edit Demo" masih nonaktif dan tab Konten hanya menampilkan status section.
- Field gambar dan musik menunggu fitur 05 dan 06; galeri harus dinonaktifkan agar undangan bisa diaktifkan.
- `/preview/<token>` dan `/kelola/<token>` belum ada (fitur 07 dan 11).
- Halaman admin undangan sudah dicek manual di browser (buat, pengaturan, aktivasi, berakhir, nonaktifkan, hapus, filter), tetapi belum ada test komponen otomatis.

---

## `f7e0044` — Template & template pertama Elegan 01 (fitur 03)

**Tanggal:** 8 Desember 2026 · **Kebutuhan:** [`features/03-template.md`](features/03-template.md)

**Garis besar**
- **Registry template di shared** (`packages/shared/src/templates/`): metadata template (slug, nama, kategori, urutan section) plus aturan yang diuji (`sectionOrder` lengkap, tanpa duplikat, cover pertama).
- **Database:** tabel `templates` (harga, status aktif, `isAvailable`) dengan 3 CHECK constraint; migrasi `20261208055857_templates`.
- **API** (`apps/api/src/features/template/`): `syncTemplates()` saat start (template baru → harga 0, nonaktif; template yang hilang dari kode → tidak tersedia & nonaktif), `GET /api/admin/templates?category=&active=`, `PUT /api/admin/templates/:slug` (aktivasi ditolak jika harga 0).
- **Inti renderer `_core`** (`apps/web/src/templates/_core/`): kontrak `TemplateModule`/`SectionProps`, `InvitationRenderer`, `CoverGate`, `MusicPlayer`, hook countdown/RSVP/salin, komponen dasar tanpa gaya.
- **Template Elegan 01** (`apps/web/src/templates/pernikahan/elegan-01/`): 12 section, tema gading & emas, CSS ter-scope `.tpl-elegan-01`; gambar di `apps/web/public/templates/elegan-01/`.
- **Halaman:** `/admin/template` (edit harga langsung, toggle aktif, salin link demo) dan `/demo/[template]` (sementara, memakai `demoContent` dari kode).
- **Pendukung:** skema RSVP di shared (untuk fitur 09), komponen `Switch`, hook `useCopyToClipboard`, `formatRupiah`, menu sidebar "Template", `templateCount` kategori kini dihitung dari registry, `pickEnabledSections()`, `Dockerfile` ikut menyalin `apps/web/public/`.

**Masih terbuka**
- `usedCount` selalu 0 dan halaman demo belum memakai undangan demo di database (menunggu fitur 04/07).
- Belum ada musik, Open Graph, dan endpoint RSVP publik (fitur 06, 07, 09).
- Halaman `/admin/template` dan perubahan `Dockerfile` belum diverifikasi manual (`docker compose up -d --build`, lalu buka `/templates/elegan-01/thumbnail.jpg`).

---

## `2f77928` — Kategori & section (fitur 02)

**Tanggal:** 8 Desember 2026 · **Kebutuhan:** [`features/02-kategori-section.md`](features/02-kategori-section.md)

**Garis besar**
- **Kontrak kategori di shared** (`packages/shared/src/categories/`): `defineSection`/`defineCategory` bertipe kuat (`ContentOf`), pembuat field, validasi konten mode draf & penuh dari satu `build(mode)`, serta `validateContent` untuk aturan lintas section (countdown ↔ acara).
- **Kategori Pernikahan:** 12 section, ringkasan, pesan WA default, konten demo.
- **Database:** tabel `category_settings` (pesan WA default + siapa yang mengubah); migrasi `20261208040401_category_settings`.
- **API** (`apps/api/src/features/category/`): `syncCategories()` saat start, 3 endpoint admin (daftar, detail, ubah pesan WA). Pesan WA maksimal 1000 karakter, tidak boleh kosong, wajib berisi `{link_undangan}`.
- **Fondasi API:** router `/api/admin` dengan satu `requireAdmin` untuk semua endpoint admin; `ApiErrorDetail.section`; unit test di paket shared.
- **Web:** halaman `/admin/kategori` dan `/admin/kategori/[code]`; layout admin dengan sidebar (fitur dashboard) menggantikan `AdminHeader`; komponen UI `textarea`, `table`, `badge`, `load-error`; helper `formatDateTime`.

**Masih terbuka**
- Undangan demo belum dibuat, tombol "Edit Demo" nonaktif (fitur 04).
- Validasi konten belum dipakai endpoint mana pun (fitur 04).

---

## `7d43f45` — Port PostgreSQL development 5433

**Tanggal:** 8 Desember 2026

**Garis besar**
- Port host PostgreSQL development diganti dari 5432 ke 5433 karena 5432 sudah dipakai proyek lain. Port di dalam container tetap 5432.
- File: `docker-compose.dev.yml`, `apps/api/.env.example`, `apps/api/vitest.config.ts`, `README.md`.
- `AdminHeader.tsx` (sudah tidak dipakai) ikut dihapus.

---

## `b623970` — Commit awal: dokumen kebutuhan, fondasi, auth admin, Docker

**Tanggal:** 7–8 Desember 2026 · **Kebutuhan:** [`features/01-auth-admin.md`](features/01-auth-admin.md)

**Garis besar**
- **Dokumen kebutuhan:** kuesioner, overview, arsitektur, model data, dan spesifikasi fitur 01–13 di `docs/`.
- **Monorepo pnpm:** `apps/api` (Express + Prisma + PostgreSQL), `apps/web` (Next.js), `packages/shared` (skema Zod, tipe, konstanta bersama).
- **Fondasi API:** konfigurasi env tervalidasi, `AppError` + error handler JSON, CSRF guard (cek header Origin), session di database (tabel `sessions`), test integrasi dengan database `come_test`.
- **Fondasi web:** HTTP client, React Query provider, komponen UI dasar, helper error form.
- **Auth admin** (fitur 01): login, logout, cek sesi, ganti password, rate limit login di memori; setiap request admin mengecek ulang admin masih aktif. Akun admin hanya dibuat lewat CLI (`admin:create`, `admin:deactivate`). Halaman `/admin/login` dan `/admin/akun`.
- **Docker:** satu image aplikasi, tiga container (`web`, `api`, `postgres`); `docker-compose.dev.yml` hanya untuk PostgreSQL development. Env `COOKIE_SECURE` agar login tetap jalan di container tanpa HTTPS.

**Masih terbuka**
- Nginx + SSL dan backup otomatis belum dibuat.
- Rate limiter di memori (reset saat restart, tidak cocok untuk banyak proses).
- Belum ada test komponen React.
