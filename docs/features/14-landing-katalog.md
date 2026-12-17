# Fitur 14 — Landing Page & Katalog Template

> Status: Draf v1 · 11 Desember 2026
> Keputusan: [00-kuesioner-fitur-14.md](../00-kuesioner-fitur-14.md) (A1 tahap 1, A2, E1–E3)
> Bagian pertama dari pemesanan mandiri. Lanjutannya: [15](15-konten-customer.md) (konten oleh customer) dan
> [16](16-pemesanan-online.md) (checkout Midtrans).

## 1. Tujuan
Memberi calon customer halaman depan (`/`) untuk mengenal layanan, melihat semua template yang dijual beserta
harganya, membuka demonya, dan memesan. Halaman ini juga memenuhi syarat verifikasi merchant Midtrans: info produk
dan harga, kontak, Syarat & Ketentuan, serta Kebijakan Refund.

## 2. Ruang Lingkup
**Termasuk:** landing page `/`, katalog template aktif, endpoint katalog publik, bilah "Pesan template ini" di
halaman demo, halaman Syarat & Ketentuan, Kebijakan Refund, dan Kontak, `robots.txt` dan `sitemap.xml`, serta
tambahan slug terlarang untuk rute baru.

**Tidak termasuk:** checkout dan pembayaran (fitur [16](16-pemesanan-online.md)), konten landing yang bisa diubah
admin (teks ditulis di kode), blog, testimoni, multi-bahasa.

**Sejak fitur 16:** tombol **Pesan** mengarah ke checkout `/pesan/<template>` jika API punya gateway pembayaran
(`onlineOrder` di respons katalog). Tanpa gateway (produksi tanpa kunci Midtrans) tombol kembali membuka WhatsApp
admin. Keputusannya tetap di satu fungsi, `getOrderHref`.

## 3. User Story
- Sebagai **calon customer**, saya ingin melihat semua template beserta harganya dari ponsel.
- Sebagai **calon customer**, saya ingin membuka demo template lalu langsung memesannya dari halaman demo.
- Sebagai **calon customer**, saya ingin tahu cara kerja, fitur, syarat, dan kebijakan refund sebelum membayar.
- Sebagai **pemilik usaha**, saya ingin situs memenuhi syarat verifikasi merchant Midtrans.

## 4. Alur
```
/  ──▶ Hero ("Lihat Template") ──▶ Katalog
          kartu template ──┬── "Lihat Demo" ──▶ /demo/<template>
                           │                       └── bilah bawah: nama, harga, "Pesan template ini"
                           └── "Pesan" ────────────▶ (sampai fitur 16) wa.me/<CONTACT_WHATSAPP>?text=…
                                                     (fitur 16) /pesan/<template>
Footer ──▶ /syarat-ketentuan · /kebijakan-refund · /kontak
```

## 5. Aturan Bisnis
1. **Isi katalog** = template dengan `is_active = true` dan `is_available = true` yang ada di registry kode. Urutan
   sama dengan halaman Template admin (kategori lalu template, sesuai registry).
2. Kartu katalog: gambar mini (`thumbnail.jpg`, 3:4), nama, label kategori, harga (`Rp150.000`), tombol
   **Lihat Demo** dan **Pesan**.
3. **Filter kategori** (chip) hanya muncul jika katalog berisi lebih dari satu kategori. Default "Semua".

   > **Sejak fitur 18** ([18-katalog-gaya.md](18-katalog-gaya.md)): halaman utama hanya menampilkan template
   > unggulan (maks. 8) tanpa chip; semua template dan chip (kategori + gaya) pindah ke `/katalog`. Label kartu
   > berisi gaya template, bukan kategori. `CatalogTemplate` ditambah `styles` dan `isFeatured`. Tautan
   > "Template" di header menuju `/katalog`.
4. Katalog kosong → *"Template sedang disiapkan."* dan tautan kontak (jika ada).
5. **Kontak**: nomor WhatsApp admin dari env web `CONTACT_WHATSAPP` (dinormalisasi `normalizePhone`, contoh
   `6281234567890`) dan email opsional `CONTACT_EMAIL`. Keduanya opsional agar development tetap jalan. Tanpa
   `CONTACT_WHATSAPP`: tombol Pesan sementara dan tombol WhatsApp di halaman lain tidak ditampilkan.
6. **Tombol Pesan**: `/pesan/<template>` di tab yang sama saat pemesanan online aktif (fitur 16). Jika tidak:
   `wa.me/<CONTACT_WHATSAPP>` dengan teks *"Halo, saya ingin memesan undangan digital dengan template {nama}
   ({harga})."*, dibuka di tab baru.
7. **Bilah demo**: di `/demo/<template>` muncul bilah menempel di bawah layar berisi nama template, harga, dan tombol
   **Pesan template ini**, dengan tombol tutup (×). Bilah hanya tampil jika template ada di katalog (aturan 1) dan
   tombol Pesan tersedia (aturan 5–6). Bilah tidak menutupi tombol musik template (ada ruang di kanan).
   Menutup bilah hanya berlaku sampai halaman dimuat ulang.
8. Harga katalog dibaca **setiap request** (tanpa cache), sama dengan halaman undangan, sehingga perubahan harga
   oleh admin langsung terlihat.
9. **Slug terlarang** bertambah: `pesan`, `pesanan`, `katalog`, `syarat-ketentuan`, `kebijakan-refund`, `kontak`,
   `bantuan`, `faq`, `tentang`, `harga`, `sitemap`, `robots`. Sebelum ditambahkan, database dicek; undangan yang
   sudah memakai slug itu (jika ada) dilaporkan, tidak diubah otomatis.
10. **SEO**: landing dan halaman legal boleh diindeks, dengan judul dan deskripsi sendiri. `robots.txt` menolak
    `/admin`, `/kelola`, `/preview`, `/api`. `sitemap.xml` berisi `/`, `/syarat-ketentuan`, `/kebijakan-refund`,
    `/kontak`. Halaman demo tetap `noindex` ([07](07-tampilan-undangan.md) §4) sehingga tidak masuk sitemap.
11. Gambar pratinjau link landing (Open Graph) memakai gambar default template pertama di katalog.
12. Landing dirancang **mobile-first** (375 px), tanpa gulir ke samping, tombol minimal 44 px.

## 6. Struktur Data
Tidak ada tabel baru. Membaca tabel `templates` ([02](../02-model-data.md#24-templates)).

## 7. API

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/api/public/templates` | Tanpa login. `{ items: CatalogTemplate[] }`, `Cache-Control: no-store` |

`CatalogTemplate` = `{ slug, name, categoryCode, categoryLabel, price, thumbnailUrl, demoPath }`
(`thumbnailUrl` dan `demoPath` relatif terhadap domain, misalnya `/templates/elegan-01/thumbnail.jpg` dan
`/demo/elegan-01`). Tidak berisi data yang hanya untuk admin (`usedCount`, `isActive`, `isAvailable`).

## 8. Halaman / UI

**`/` (landing)**, satu halaman, dirender di server:
1. **Header** tipis: logo teks "Datengin", tautan "Template" (ke `#template`) dan tombol WhatsApp (jika ada kontak).
2. **Hero**: judul *"Undangan digital pernikahan yang elegan, siap dikirim lewat WhatsApp"*, kalimat pendek,
   tombol **Lihat Template** dan harga mulai dari harga termurah di katalog.
3. **Katalog** (`#template`): chip kategori (aturan 3), grid kartu (2 kolom di ponsel, 3–4 di desktop).
4. **Cara kerja**: 3 langkah: *Pilih template* → *Pesan & bayar* → *Isi undangan & kirim ke tamu*.
5. **Fitur**: link personal per tamu, kirim WhatsApp dari nomor sendiri, RSVP & rekap kehadiran, musik latar,
   galeri foto & video, amplop digital, peta lokasi, hitung mundur.
6. **FAQ** (accordion `<details>`): cara memesan, berapa lama aktif, cara mengirim ke tamu, apakah bisa revisi,
   metode pembayaran, refund.
7. **Ajakan kontak**: *"Ingin dibuatkan oleh tim kami?"* + tombol WhatsApp (jika ada kontak).
8. **Footer**: Syarat & Ketentuan, Kebijakan Refund, Kontak, hak cipta.

**`/syarat-ketentuan`, `/kebijakan-refund`, `/kontak`**: halaman teks dengan header dan footer yang sama.
Isi kebijakan mengikuti keputusan fitur 16 (harga per undangan, sekali bayar, masa aktif, refund manual).
**Teks hukum adalah draf** dan perlu ditinjau pemilik usaha sebelum produksi.

**Bilah demo** (`/demo/<template>`): lihat aturan 7.

## 9. Struktur Kode
```
packages/shared/src/
├── invitation/slug.ts             # RESERVED_SLUGS + rute baru
└── types/template.ts              # CatalogTemplate

apps/api/src/features/template/
├── template.public.routes.ts      # GET /api/public/templates
├── template.service.ts            # catalog()
└── template.test.ts               # + katalog publik

apps/web/src/app/
├── (site)/layout.tsx              # SiteShell (font, header, footer), render per request
├── (site)/page.tsx                # landing
├── (site)/syarat-ketentuan/page.tsx  (site)/kebijakan-refund/page.tsx  (site)/kontak/page.tsx
├── robots.ts  sitemap.ts
└── demo/[template]/page.tsx       # + DemoOrderBar
apps/web/src/features/landing/
├── api/catalog.api.ts             # getCatalog(), getCatalogTemplate() (server, React cache)
├── components/
│   ├── SiteShell.tsx              # header + footer, font Cormorant Garamond & Jost
│   ├── LandingPage.tsx            # susunan halaman `/`
│   ├── LandingSections.tsx        # Hero, CatalogSection, HowItWorks, Features, Faq, ContactCta
│   ├── Catalog.tsx                # grid kartu + chip kategori (client)
│   ├── DemoOrderBar.tsx           # bilah "Pesan template ini" (client)
│   ├── InfoPage.tsx  InfoContents.tsx   # halaman teks + isi S&K, Refund, Kontak
├── lib/order.ts (+ test)          # getOrderHref(): satu-satunya tempat tujuan tombol Pesan
├── lib/metadata.ts                # metadata landing, daftar sitemap
└── index.ts
apps/web/src/shared/lib/server-env.ts   # + CONTACT_WHATSAPP, CONTACT_EMAIL (opsional)
apps/web/src/app/globals.css            # + warna & font situs (sand, ink, clay)
```

## 10. Kriteria Penerimaan
- [ ] Katalog hanya menampilkan template aktif dan tersedia, dengan harga yang sama dengan halaman Template admin.
- [ ] Menonaktifkan template di admin langsung menghilangkannya dari katalog dan bilah demo.
- [ ] "Lihat Demo" membuka demo template itu; bilah demo menampilkan nama, harga, dan tombol Pesan.
- [ ] Tombol Pesan (sementara) membuka WhatsApp admin dengan nama template di pesan.
- [ ] Tanpa `CONTACT_WHATSAPP`, halaman tetap tampil tanpa tombol Pesan/WhatsApp.
- [ ] Slug baru (`pesan`, `kontak`, dst.) ditolak saat membuat undangan.
- [ ] Landing dan halaman legal nyaman di 375 px tanpa gulir ke samping.
- [ ] `robots.txt` dan `sitemap.xml` tersedia.

## 11. Pertanyaan Terbuka
- Teks Syarat & Ketentuan dan Kebijakan Refund perlu ditinjau pemilik usaha (nama usaha, alamat, aturan refund).
