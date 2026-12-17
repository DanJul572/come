# Fitur 18 — Template Unggulan, Halaman Katalog & Gaya Template

> Status: Draf v1 · 17 Desember 2026
> Keputusan: [00-kuesioner-fitur-18.md](../00-kuesioner-fitur-18.md) (semua rekomendasi disetujui)
> Mengubah [14-landing-katalog.md](14-landing-katalog.md) aturan 1–3, §7, dan §8. Kolom baru di
> [02-model-data.md](../02-model-data.md#24-templates) `templates.is_featured`.

## 1. Tujuan
Halaman utama tetap pendek berapa pun jumlah template: halaman utama hanya menampilkan template **unggulan**, dan
semua template ada di halaman **`/katalog`** yang bisa difilter menurut **gaya** template.

## 2. Ruang Lingkup
**Termasuk:** daftar gaya per kategori (di kode), gaya di setiap template, label gaya di kartu katalog dan halaman
admin Template, tanda unggulan (kolom database + saklar admin, maksimal 8), halaman `/katalog` dengan filter gaya,
bagian katalog halaman utama yang baru, tautan header, sitemap.

**Tidak termasuk:** urutan (termurah/terbaru/terpopuler), pencarian nama, "Muat lebih banyak" di `/katalog`
(dipertimbangkan lagi setelah ±30 template), gaya yang bisa diubah admin, pengaturan urutan unggulan, filter gaya di
halaman admin.

## 3. User Story
- Sebagai **calon customer**, saya ingin halaman utama ringkas, dan bisa melihat semua template bila perlu.
- Sebagai **calon customer**, saya ingin menyaring template menurut gaya (misalnya Floral & Alam).
- Sebagai **admin**, saya ingin memilih template mana yang dipromosikan di halaman utama.

## 4. Alur
```
/  (halaman utama)
 └─ #template: "Template pilihan" (≤ 8 kartu)
      ├─ "Cari berdasarkan gaya: Elegan · Minimalis · …"  ──▶ /katalog?gaya=<kode>
      └─ "Lihat semua template (N)"  (hanya jika N > 8)  ──▶ /katalog

/katalog
 ├─ "Semua Template" · "N template"
 ├─ chip kategori (hanya jika > 1 kategori)  ?kategori=<kode>
 ├─ chip gaya: Semua · Elegan (4) · …          ?gaya=<kode>
 └─ grid kartu ──▶ Lihat Demo / Pesan
```

## 5. Aturan Bisnis

### Gaya
1. Setiap kategori punya **daftar gaya tetap** di kode (`styles` di definisi kategori): kode stabil + label. Kode
   gaya dipakai di URL dan tidak boleh diganti setelah dipakai.
2. Setiap template di registry punya **1–3 gaya** dari daftar kategorinya, tanpa duplikat. TypeScript menolak kode
   yang tidak ada; `checkTemplateMeta` (dijalankan `templates.test.ts` untuk setiap template) menolak jumlah yang
   salah, duplikat, dan kode yang tidak dikenal.
3. Gaya **tidak** bisa diubah admin dan tidak disimpan di database. Urutan gaya sebuah template = urutan di
   registry template itu (gaya pertama = gaya utama).
4. Gaya Pernikahan:

   | Kode | Label |
   |---|---|
   | `elegan` | Elegan |
   | `minimalis` | Minimalis |
   | `floral` | Floral & Alam |
   | `tradisional` | Tradisional |
   | `ilustrasi` | Ilustrasi & Kekinian |

   Pembagian ke-10 template: lihat kuesioner C2.
5. **Kartu katalog** menampilkan gaya di atas nama, dipisah titik (*"ELEGAN · FLORAL & ALAM"*). Jika katalog berisi
   lebih dari satu kategori, label kategori ditaruh di depannya (*"PERNIKAHAN · ELEGAN"*).

### Unggulan
6. Admin menandai template sebagai **unggulan** (`is_featured`). Maksimal **8** template ditandai, dihitung dari
   semua template (aktif maupun tidak). Menandai yang ke-9 ditolak: *"Maksimal 8 template unggulan. Matikan salah
   satu terlebih dahulu."*
7. Template yang sudah dihapus dari kode tidak bisa ditandai (*"Template ini sudah dihapus dari kode dan tidak bisa
   dijadikan unggulan"*). Saat sinkronisasi menandai template tidak tersedia, tanda unggulannya ikut dicabut.
   Database menjaga: `is_featured ⇒ is_available`.
8. Menonaktifkan template **tidak** mencabut tanda unggulan; template itu tidak tampil di halaman utama selama
   nonaktif (bukan bagian katalog).

### Halaman utama
9. Bagian katalog halaman utama (judul *"Pilih template Anda"*, label *"Template pilihan"*):
   - Katalog berisi **≤ 8** template → semua tampil, tanpa tombol "Lihat semua".
   - Katalog **> 8** template → template unggulan yang ada di katalog (maks. 8, urutan katalog); jika tidak ada satu
     pun, **8 template pertama** katalog. Di bawahnya tombol **"Lihat semua template (N)"** ke `/katalog`.
10. Tanpa chip filter di halaman utama. Di bawah grid: *"Cari berdasarkan gaya:"* + tautan setiap gaya yang dimiliki
    minimal satu template di katalog, ke `/katalog?gaya=<kode>`.
11. Katalog kosong: sama seperti fitur 14 aturan 4.

### Halaman `/katalog`
12. Isi: header dan footer situs, judul *"Semua Template"*, jumlah template yang tampil (*"10 template"*), chip,
    grid kartu yang sama dengan halaman utama. Katalog kosong: sama seperti fitur 14 aturan 4.
13. **Chip kategori** hanya muncul jika katalog berisi lebih dari satu kategori (aturan lama), di atas chip gaya,
    disimpan di `?kategori=`.
14. **Chip gaya**: *Semua* + setiap gaya yang dimiliki minimal satu template di kategori terpilih, dengan jumlahnya
    (*"Floral & Alam (4)"*), urut sesuai daftar gaya kategori (atau kategori pertama yang memilikinya bila *Semua*
    kategori). Pilih satu, disimpan di `?gaya=`. Mengetuk chip yang terpilih kembali ke *Semua*.
15. Nilai `?kategori=`/`?gaya=` yang tidak dikenal atau tidak punya template diperlakukan sebagai *Semua*.
16. Filter dikerjakan di server (chip berupa tautan), sehingga alamat bisa dibagikan dan tombol Kembali dari halaman
    demo kembali ke filter yang sama.
17. **SEO:** `/katalog` boleh diindeks dan masuk `sitemap.xml`. Judul *"Semua Template Undangan Pernikahan"*, canonical
    `/katalog` (juga untuk alamat dengan filter).
18. Tautan **"Template"** di header situs menuju `/katalog`. Tombol **"Lihat Template"** di hero tetap ke `#template`.

## 6. Struktur Data
Tabel `templates` ditambah:

| Kolom | Tipe | Keterangan |
|---|---|---|
| is_featured | boolean, default false | tampil di halaman utama (aturan 6–9) |

CHECK baru: `NOT is_featured OR is_available`. Batas 8 dijaga service.

## 7. API

| Method | Endpoint | Perubahan |
|---|---|---|
| GET | `/api/admin/templates` | `TemplateSummary` + `isFeatured`, `styles` |
| PUT | `/api/admin/templates/:slug` | body boleh berisi `isFeatured` (minimal satu dari `price`, `isActive`, `isFeatured`) |
| GET | `/api/public/templates` | `CatalogTemplate` + `isFeatured`, `styles` |

`styles` = `{ code, label }[]` sesuai urutan registry template. Tetap satu endpoint katalog publik; halaman utama dan
`/katalog` memilih isinya di server Next.js, sehingga harga tetap dibaca setiap request.

Galat `PUT`: batas 8 → 422 `details[path=isFeatured]`; template tidak tersedia → 409. Batas dicek tanpa kunci: dua admin yang menandai template ke-8 pada saat bersamaan bisa menghasilkan 9, dan halaman utama tetap hanya menampilkan 8.

## 8. Halaman / UI
- **`/`**: bagian katalog sesuai aturan 9–11, kartu sama dengan sebelumnya ditambah label gaya.
- **`/katalog`**: aturan 12–18. Chip memakai gaya chip yang sudah ada (min. 44 px) dan **turun ke baris
  berikutnya** jika tidak muat, tidak digeser ke samping, agar chip yang terpilih selalu terlihat di ponsel. Filter tanpa hasil (hanya mungkin lewat aturan 15) menampilkan *Semua*.
- **Admin › Template**: label gaya (badge) di bawah nama template. Saklar **Unggulan** ada di kolom Status, di bawah
  saklar Aktif (bukan kolom sendiri, agar tabel tidak perlu digeser ke samping di samping sidebar admin), nonaktif
  untuk template yang dihapus dari kode. Pesan galat tampil di bawah saklarnya masing-masing.

## 9. Struktur Kode
```
packages/shared/src/
├── categories/types.ts             # TemplateStyle, CategoryDefinition.styles
├── categories/pernikahan/styles.ts # daftar gaya Pernikahan
├── templates/types.ts              # TemplateMeta.styles, StyleCodeOf<C>
├── templates/registry.ts           # styles setiap template, getTemplateStyles()
├── templates/validate.ts           # aturan 2
├── schemas/template.ts             # isFeatured di updateTemplateSchema, FEATURED_TEMPLATE_LIMIT, pesan
└── types/template.ts               # styles & isFeatured di TemplateSummary dan CatalogTemplate

apps/api/
├── prisma/migrations/<waktu>_template_featured/   # kolom + CHECK
└── src/features/template/          # repository, service (batas 8), sync (cabut unggulan), test

apps/web/src/
├── app/(site)/katalog/page.tsx     # /katalog
├── app/sitemap.ts                  # + /katalog (SITEMAP_PATHS)
├── features/landing/
│   ├── components/Catalog.tsx      # TemplateGrid, TemplateCard, FeaturedCatalog, CatalogBrowser
│   ├── components/CatalogPage.tsx  # susunan /katalog
│   ├── lib/catalog.ts (+ test)     # pickFeatured, styleCounts, readCatalogFilter, cardLabel
│   └── components/SiteShell.tsx    # tautan header → /katalog
└── features/template/components/   # badge gaya + saklar Unggulan
```

## 10. Tahap Pembangunan
1. **Gaya**: daftar gaya, gaya di 10 template, aturan 2 + test, `styles` di kedua respons API, label gaya di kartu
   dan halaman admin.
2. **Unggulan**: kolom `is_featured` + migrasi, API admin + batas 8, sinkronisasi, saklar Unggulan.
3. **Halaman katalog**: `/katalog`, bagian katalog halaman utama, tautan header, sitemap, pembaruan dokumen fitur 14
   dan 03.

## 11. Kriteria Penerimaan
- [ ] Template dengan gaya salah ketik, tanpa gaya, atau lebih dari 3 gaya gagal di typecheck atau test.
- [ ] Kartu katalog menampilkan gaya template.
- [ ] Admin bisa menandai sampai 8 template unggulan; yang ke-9 ditolak dengan pesan yang jelas.
- [ ] Halaman utama menampilkan template unggulan yang aktif, atau 8 template pertama jika belum ada unggulan.
- [ ] Dengan ≤ 8 template di katalog, halaman utama menampilkan semuanya tanpa tombol "Lihat semua".
- [ ] `/katalog?gaya=floral` hanya menampilkan template bergaya Floral & Alam; Kembali dari demo mempertahankan
      filter.
- [ ] Tautan gaya di halaman utama membuka `/katalog` dengan filter itu.
- [ ] `/katalog` ada di `sitemap.xml` dan nyaman di 375 px tanpa gulir ke samping.

## 12. Pertanyaan Terbuka
- Pembagian gaya ke-10 template disusun dari gambar mini; bisa disesuaikan setelah melihat hasilnya di `/katalog`.
