# Kuesioner Fitur 18 — Template Unggulan, Halaman Katalog & Gaya Template

> Permintaan: halaman utama (`/`) makin penuh karena semua template tampil di sana. Diusulkan **sub kategori** untuk
> template. Setelah dibahas, dipilih gabungan dua hal (17 Desember 2026):
> - **A. Halaman utama hanya menampilkan template unggulan**, dengan tombol ke halaman baru **`/katalog`** yang
>   berisi semua template.
> - **B. Gaya template sebagai tag** (satu template boleh punya lebih dari satu gaya), dipakai sebagai filter di
>   `/katalog`.
>
> Fitur ini mengubah aturan 1–3 dan bagian 8 di [features/14-landing-katalog.md](features/14-landing-katalog.md).
>
> **Status:** semua rekomendasi disetujui (17 Desember 2026). Spesifikasi: [features/18-katalog-gaya.md](features/18-katalog-gaya.md).
>
> Setiap pertanyaan disertai **rekomendasi**; cukup tulis *"setuju"* jika sependapat. Setelah dijawab, dibuat
> spesifikasi `features/18-katalog-gaya.md`, lalu pembangunan dimulai per tahap (lihat E).

---

## Kondisi Sekarang

| Bagian | Kondisi di kode | Dampak untuk fitur ini |
|---|---|---|
| Katalog di `/` | `Catalog.tsx` menampilkan **semua** template aktif dalam satu grid (2 kolom ponsel, 4 kolom desktop) | Landing hanya menampilkan template unggulan; grid lengkap pindah ke `/katalog` |
| Filter | Chip **kategori**, hanya muncul jika ada lebih dari satu kategori. Saat ini hanya ada Pernikahan, jadi **tidak ada filter sama sekali** | Tambah chip **gaya** |
| Data template | Nama, kategori, dan urutan section ditulis di kode (`packages/shared/src/templates/registry.ts`). Harga dan status aktif ada di tabel `templates` | Gaya ditulis di kode (melekat pada desain). Tanda unggulan disimpan di database (keputusan pemasaran, diubah admin) |
| Jumlah template | 10, semuanya Pernikahan | Contoh pembagian gaya ada di C2 |
| Endpoint katalog | `GET /api/public/templates` → `{ items: CatalogTemplate[], onlineOrder }` | Ditambah `isFeatured` dan `styles` per item. Tetap satu endpoint |
| Halaman admin Template | Gambar mini, harga, saklar aktif, jumlah pemakaian, tombol demo | Tambah saklar **Unggulan** dan label gaya |
| Rute `/katalog` | Slug `katalog` **sudah** termasuk slug terlarang (`invitation/slug.ts`) | Rute baru aman dipakai, tidak bentrok dengan undangan |
| Header situs | Tautan "Template" menuju `#template` di halaman utama | Diarahkan ke `/katalog` (B1) |

---

## Gambaran Alur (rekomendasi)

```
/  (halaman utama)
 └─ Katalog: "Template pilihan" (maks. 8 kartu unggulan)
      ├─ baris tautan gaya: Elegan · Minimalis · Floral & Alam · ...  ──▶ /katalog?gaya=<kode>
      └─ tombol "Lihat semua template (10)"                            ──▶ /katalog

/katalog
 ├─ judul "Semua Template", jumlah template
 ├─ chip gaya: [Semua] [Elegan] [Minimalis] [Floral & Alam] ...   (pilihan tersimpan di URL ?gaya=)
 └─ grid kartu (sama dengan kartu di halaman utama) ──▶ Lihat Demo / Pesan
```

---

## A. Halaman Utama & Template Unggulan

### A1. Cara memilih template yang tampil di halaman utama
**Rekomendasi:** admin menandai template sebagai **Unggulan** lewat saklar baru di halaman Template admin. Halaman
utama menampilkan template unggulan yang **aktif dan tersedia** (aturan katalog yang sama).
- **Belum ada template unggulan** (misalnya setelah deploy pertama): halaman utama menampilkan **8 template pertama**
  katalog, agar halaman tidak pernah kosong.
- **Katalog berisi 8 template atau kurang**: semua tampil, tanpa tombol "Lihat semua".

Alternatif: tanpa tanda unggulan, halaman utama selalu menampilkan 8 template pertama sesuai urutan registry. Lebih
sederhana, tetapi admin tidak bisa memilih template mana yang dipromosikan.

**Jawaban:** setuju (dijawab lewat chat, 17 Desember 2026)


### A2. Batas jumlah template unggulan
**Rekomendasi:** **maksimal 8** (dua baris di desktop, empat baris di ponsel). Saat admin menyalakan yang ke-9,
saklar ditolak dengan pesan *"Maksimal 8 template unggulan. Matikan salah satu terlebih dahulu."*
- Batas dihitung dari semua template yang ditandai, aktif maupun tidak.
- Menonaktifkan template **tidak** menghapus tanda unggulannya, tetapi template itu tidak tampil di halaman utama
  selama nonaktif. Template yang dihapus dari kode kehilangan tanda unggulannya.

Alternatif: tanpa batas. Admin bebas, tetapi halaman utama bisa kembali penuh.

**Jawaban:** setuju (dijawab lewat chat, 17 Desember 2026)


### A3. Urutan template unggulan
**Rekomendasi:** mengikuti **urutan registry** (sama dengan katalog dan halaman admin). Tidak ada pengaturan urutan
terpisah.

Alternatif: admin mengatur urutan sendiri (seret-lepas atau nomor urut). Lebih fleksibel, tetapi butuh kolom dan
tampilan tambahan.

**Jawaban:** setuju (dijawab lewat chat, 17 Desember 2026)


### A4. Isi bagian katalog di halaman utama
**Rekomendasi:**
- Judul tetap *"Pilih template Anda"*, dengan label kecil *"Template pilihan"*.
- **Tanpa chip filter** di halaman utama. Di bawah grid ada **baris tautan gaya** (*"Cari berdasarkan gaya:
  Elegan · Minimalis · …"*) yang membuka `/katalog?gaya=<kode>`, lalu tombol **"Lihat semua template (N)"** menuju
  `/katalog`.
- Kartu template sama persis dengan kartu di `/katalog` (gambar, gaya, nama, harga, Lihat Demo, Pesan).

**Jawaban:** setuju (dijawab lewat chat, 17 Desember 2026)


---

## B. Halaman `/katalog`

### B1. Rute, isi, dan tautan
**Rekomendasi:**
- Rute baru **`/katalog`** dengan header dan footer situs yang sama. Isinya judul *"Semua Template"*, jumlah
  template (*"10 template"*), chip gaya, dan grid kartu.
- Tautan **"Template"** di header diarahkan ke `/katalog`. Tombol **"Lihat Template"** di hero tetap menggulir ke
  bagian katalog di halaman utama.
- Boleh diindeks mesin pencari dan masuk `sitemap.xml`, dengan judul *"Semua Template Undangan Pernikahan —
  Datengin"*. Alamat dengan filter (`?gaya=`) memakai canonical `/katalog`.
- Katalog kosong: pesan yang sama dengan halaman utama (*"Template sedang disiapkan."* + kontak).

**Jawaban:** setuju (dijawab lewat chat, 17 Desember 2026)


### B2. Perilaku filter gaya
**Rekomendasi:**
- Chip **pilih satu**: *Semua* (default) atau satu gaya. Mengetuk chip yang sedang terpilih kembali ke *Semua*.
- Pilihan disimpan di URL (`/katalog?gaya=floral`), sehingga bisa dibagikan, dan tombol Kembali dari halaman demo
  kembali ke filter yang sama.
- Chip hanya menampilkan gaya yang **dimiliki minimal satu template di katalog**, dengan jumlahnya
  (*"Floral & Alam (4)"*).
- Gaya di URL yang tidak dikenal atau tidak punya template: halaman menampilkan *Semua*.
- Chip kategori yang sudah ada tetap mengikuti aturan lama (hanya muncul jika ada lebih dari satu kategori), di atas
  chip gaya. Chip gaya mengikuti kategori yang dipilih.

Alternatif: chip **pilih banyak** (misalnya Elegan + Floral). Lebih fleksibel, tetapi dengan 10–30 template
hasilnya sering kosong dan lebih membingungkan di ponsel.

**Jawaban:** setuju (dijawab lewat chat, 17 Desember 2026)


### B3. Urutan, pencarian, dan "Muat lebih banyak"
**Rekomendasi:** **belum dibuat** di fitur ini. Dengan 10 template, satu grid di `/katalog` masih nyaman. Dipertimbangkan lagi
setelah template mencapai sekitar 30. Catatan ini masuk bagian *"Tidak termasuk"* di spesifikasi.

**Jawaban:** setuju (dijawab lewat chat, 17 Desember 2026)


---

## C. Gaya Template (Tag)

### C1. Daftar gaya: tetap atau bebas?
**Rekomendasi:** **daftar tetap per kategori, ditulis di kode**, di definisi kategori Pernikahan (kode stabil +
label, misalnya `floral` → *"Floral & Alam"*). Setiap template di registry wajib punya **1–3 gaya** dari daftar
kategorinya. TypeScript dan `templates.test.ts` menolak gaya yang salah ketik atau jumlah yang tidak sesuai, sama
seperti `sectionOrder`.
- Gaya **tidak** bisa diubah admin. Gaya melekat pada desain, dan menambah template memang dikerjakan di kode.
- Kode gaya tidak boleh diganti setelah dipakai (dipakai di URL `?gaya=`).

Alternatif: admin mengisi tag bebas di halaman Template. Fleksibel, tetapi mudah tidak konsisten (*"Floral"* vs
*"Bunga"*) dan butuh tabel baru.

**Jawaban:** setuju (dijawab lewat chat, 17 Desember 2026)


### C2. Daftar gaya Pernikahan dan pembagian 10 template
Disusun dari gambar mini setiap template. Silakan ubah nama gaya atau pembagiannya.

**Rekomendasi:** 5 gaya:

| Kode | Label | Ciri |
|---|---|---|
| `elegan` | Elegan | Huruf sambung atau serif halus, warna emas, merah marun, atau krem |
| `minimalis` | Minimalis | Polos, banyak ruang kosong, sedikit hiasan |
| `floral` | Floral & Alam | Daun, bunga, gunung |
| `tradisional` | Tradisional | Motif budaya Nusantara |
| `ilustrasi` | Ilustrasi & Kekinian | Gambar ilustrasi besar, warna berani, suasana kota |

| Template | Gaya |
|---|---|
| Gading Kencana (`elegan-01`) | Elegan, Floral & Alam |
| Lembaran (`modern-01`) | Minimalis |
| Hitam Putih (`monokrom-01`) | Minimalis |
| Rimbun (`botani-01`) | Floral & Alam |
| Kelopak Mawar (`mawar-merah-01`) | Floral & Alam, Elegan |
| Menuju Puncak (`gunung-01`) | Floral & Alam, Ilustrasi & Kekinian |
| Lakon Asmara (`wayang-01`) | Tradisional, Elegan |
| Kota Neon (`neo-city-01`) | Ilustrasi & Kekinian |
| Senja Jakarta (`senja-jakarta`) | Ilustrasi & Kekinian |
| Sutra Merona (`sutra-merona`) | Elegan, Minimalis |

Hasilnya: Elegan 4, Minimalis 3, Floral & Alam 4, Tradisional 1, Ilustrasi & Kekinian 3.

**Jawaban:** setuju (dijawab lewat chat, 17 Desember 2026)


### C3. Gaya di kartu template
Saat ini kartu menampilkan label kategori (*"PERNIKAHAN"*) di atas nama. Dengan satu kategori, label ini sama di
semua kartu.

**Rekomendasi:** label di atas nama diganti **gaya template**, dipisah titik (*"ELEGAN · FLORAL & ALAM"*). Label
kategori kembali ditampilkan di depannya hanya jika katalog punya lebih dari satu kategori.

**Jawaban:** setuju (dijawab lewat chat, 17 Desember 2026)


### C4. Gaya dan tanda unggulan di halaman admin Template
**Rekomendasi:**
- Di bawah nama template: label gaya (badge, hanya baca).
- Kolom baru **Unggulan** berupa saklar, di sebelah saklar Aktif. Template yang sudah dihapus dari kode tidak bisa
  dijadikan unggulan.
- Tanpa filter gaya di halaman admin, karena jumlah template masih sedikit.

**Jawaban:** setuju (dijawab lewat chat, 17 Desember 2026)


---

## D. Data & API

### D1. Perubahan data dan endpoint
**Rekomendasi:**
- Tabel `templates`: kolom baru **`is_featured boolean NOT NULL DEFAULT false`** (migrasi Prisma). Semua template
  yang ada mulai sebagai bukan unggulan, sehingga halaman utama memakai cadangan A1 (8 template pertama) sampai admin
  memilih.
- `PUT /api/admin/templates/:slug` menerima `isFeatured` (selain `price` dan `isActive`). Batas 8 (A2) dicek di API.
- `TemplateSummary` (admin) dan `CatalogTemplate` (publik) ditambah `isFeatured` dan
  `styles: { code, label }[]`.
- Tetap **satu** endpoint katalog publik. Halaman utama dan `/katalog` memilih isinya sendiri di server Next.js,
  sehingga harga tetap dibaca setiap request (aturan 8 fitur 14).

**Jawaban:** setuju (dijawab lewat chat, 17 Desember 2026)


---

## E. Tahapan Pembangunan

### E1. Urutan tahap
**Rekomendasi:** tiga tahap, masing-masing satu commit dan dicatat di `riwayat-commit.md`:
1. **Gaya**: daftar gaya di kategori Pernikahan, gaya di ke-10 template, tes registry, `styles` di respons katalog,
   label gaya di kartu dan di halaman admin.
2. **Unggulan**: kolom `is_featured`, API admin + batas 8, saklar Unggulan di halaman admin.
3. **Halaman katalog**: rute `/katalog` dengan chip gaya, halaman utama hanya unggulan + tautan gaya + tombol
   "Lihat semua", tautan header, sitemap, dan pembaruan spesifikasi fitur 14.

**Jawaban:** setuju (dijawab lewat chat, 17 Desember 2026)
