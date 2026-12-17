# Fitur 17 — Ucapan & Doa dari Tamu

> Status: Draf v2 · 17 Desember 2026 · belum dibangun (v2: aturan 3 memakai status tersimpan yang benar, respons
> kirim ditambah `listed` agar sesuai aturan 5/22, urutan tab admin dilengkapi Pesan WA)
> Keputusan: [00-kuesioner-fitur-17.md](../00-kuesioner-fitur-17.md) (semua rekomendasi disetujui; C2 ditambah
> *infinite scroll* di dalam kotak daftar, tanpa memuat semua ucapan sekaligus)
> Nama folder fitur: `wish` (API dan web). Section key: `ucapan`. Tabel: `wishes`.

## 1. Tujuan
Tamu menulis ucapan dan doa di halaman undangan, dan ucapan itu tampil di undangan untuk tamu lain. Customer dan
admin bisa menyembunyikan atau menghapus ucapan yang tidak pantas, dan mengunduh semuanya sebagai kenang-kenangan.

## 2. Ruang Lingkup
**Termasuk:** section `ucapan` di kategori Pernikahan, tampilan section di **ke-10 template**, form kirim ucapan,
daftar ucapan berbentuk kotak bergulir dengan *infinite scroll* dan teks terpotong, pengelolaan di portal (tab
Kehadiran) dan di admin (tab Ucapan), ekspor CSV, migrasi data konten undangan lama.

**Tidak termasuk:** balasan dari mempelai, like/reaksi emoji, foto atau stiker di ucapan, filter kata kasar
otomatis, CAPTCHA, notifikasi ucapan baru ke customer, pembaruan daftar secara realtime, antrean persetujuan.

### Bagian dari fitur lain yang dipakai
| Bagian | Fitur | Keterangan |
|---|---|---|
| `defineSection`, `validateContent`, `defaults.ts`, `starter.ts` | [02](02-kategori-section.md) | Section baru `ucapan`; form Konten admin & portal mengikutinya otomatis. |
| `TemplateModule.sections`, `sectionOrder`, `render.test.ts` | [03](03-template.md) | Setiap template wajib punya `sections/Ucapan.tsx`; build/test gagal jika ada yang terlewat. |
| API halaman publik, `ViewContext` | [07](07-tampilan-undangan.md) | Respons ditambah `wishes` (halaman pertama) dan `guest.wish`. |
| `findGuestByCode`, `toCsv()`, rename tamu ikut ke tabel turunan | [08](08-tamu.md) | Dipakai ulang. |
| Pola form tamu: `RsvpHoneypot`, rate limit IP + slug, simulasi demo/preview, upsert per `guest_id` | [09](09-rsvp.md) | Diikuti persis. |
| Tab Kehadiran portal, session portal, `readOnly` saat BERAKHIR | [11](11-portal-customer.md) | Tab Kehadiran mendapat pilihan **Konfirmasi \| Ucapan**. |
| Daftar kartu dimuat saat digulir (< 1024 px) dan tabel + pagination bersama (≥ 1024 px) | [08](08-tamu.md) §8 | Dipakai untuk daftar ucapan di portal dan admin. |

## 3. User Story
- Sebagai **tamu**, saya ingin menulis ucapan dan doa untuk mempelai di halaman undangan.
- Sebagai **tamu**, saya ingin membaca ucapan dari tamu lain tanpa halaman menjadi sangat panjang.
- Sebagai **tamu dengan link personal**, saya ingin memperbaiki ucapan yang sudah saya kirim.
- Sebagai **customer**, saya ingin menyembunyikan atau menghapus ucapan yang tidak pantas tanpa menunggu admin.
- Sebagai **customer**, saya ingin mengunduh semua ucapan sebagai kenang-kenangan.

## 4. Alur
```
Tamu di section "Ucapan & Doa"
  ├─ link personal (?g=): nama terkunci; jika sudah pernah mengirim, form terisi ucapannya
  │                        dan tombol menjadi "Perbarui Ucapan"
  └─ link bebas (?to=) / tanpa param: nama diisi sendiri (?to= mengisi awal, bisa diubah)
Tulis ucapan (penghitung 0/500) ──▶ Kirim ──▶ POST /api/public/invitations/:slug/wishes
  ──▶ sukses: ucapan muncul paling atas di daftar, form dikosongkan
        (link personal: form tetap berisi ucapan yang baru dikirim, tombol "Perbarui Ucapan")

Daftar ucapan
  ├─ 20 ucapan terbaru ikut dimuat bersama halaman
  ├─ kotak tinggi maks. ±420 px, digulir di dalam kotak
  ├─ mendekati dasar kotak ──▶ GET …/wishes?cursor= (20 berikutnya), berulang sampai habis
  └─ tiap ucapan dipotong 4 baris ──▶ "Selengkapnya" / "Tutup"

Customer (portal: Kehadiran ▸ Ucapan) & admin (tab Ucapan)
  └─ cari, filter Tampil/Tersembunyi ──▶ Sembunyikan / Tampilkan / Hapus ──▶ Unduh CSV
```

## 5. Aturan Bisnis

### Section
1. Section `ucapan` (label **"Ucapan & Doa"**): **opsional**, default **aktif** untuk undangan baru. Satu field:
   `teksPengantar` (text ≤ 300, opsional), contoh *"Kirimkan doa dan ucapan terbaik untuk kami."* Tidak ada field
   wajib, jadi tidak memengaruhi validasi aktivasi/terbit. Judul section ditulis di template.
2. Di semua template, section `ucapan` berada **langsung setelah `rsvp`** di `sectionOrder`. Di 9 template itu berarti
   sebelum `amplop`; di Senja Jakarta, yang menaruh `amplop` sebelum `rsvp`, berarti sebelum `penutup`.
3. **Migrasi data** menambah `ucapan` ke `content` semua undangan yang belum punya (idempoten):
   - Bukan demo, kolom `status` tersimpan `ACTIVE` atau `INACTIVE` (termasuk undangan yang status efektifnya BERAKHIR, karena
     BERAKHIR hanya dihitung dari `ACTIVE` + `ends_at` dan tidak pernah disimpan, lihat
     [02-model-data.md](../02-model-data.md) §2.5, "Status efektif"): `{ enabled: false, data: { teksPengantar: "" } }`, agar halaman
     yang sudah dibagikan tidak berubah.
   - `status = DRAFT` dan undangan demo (`is_demo = true`): `enabled: true` dengan teks pengantar contoh.

### Form & kirim
4. **Field** (skema `createWishSchema`, dipakai browser dan API; error field → 422):
   - `name`: wajib, 1–100 karakter. Link personal: diambil dari data tamu, nama yang dikirim diabaikan.
   - `message`: wajib, 1–500 karakter **setelah** dipangkas dan dirapikan: spasi di awal/akhir dibuang, `\r\n` →
     `\n`, tiga baris baru atau lebih berturut diringkas menjadi dua (satu baris kosong). Penghitung *"n/500"*.
   - Disimpan dan ditampilkan sebagai **teks biasa**: tanpa HTML, tautan tidak dijadikan link, baris baru
     dipertahankan (`white-space: pre-line`).
5. **Pengisian ulang:**
   - Link personal: satu tamu satu ucapan, upsert pada indeks unik `guest_id`. Kiriman berikutnya memperbarui
     `message` dan `sent_at`, sehingga ucapan naik ke atas.
   - Ucapan tamu terdaftar yang **disembunyikan** tetap tersembunyi saat diperbarui (agar penyembunyian tidak bisa
     dilewati dengan mengirim ulang). Di halaman tamu itu, ucapannya tetap terisi di form tetapi tidak ada di daftar.
   - Link bebas / tanpa param: setiap kiriman menjadi entri baru bertanda "tidak terdaftar" (penanda ini hanya
     terlihat di portal/admin).
6. **Kapan diterima** (`isWishOpen`): status efektif **AKTIF** dan section `ucapan` aktif. Tidak ada batas waktu
   terpisah. Jika tidak terpenuhi, form diganti *"Ucapan sudah ditutup"*, tetapi daftar tetap tampil selama
   section aktif.
7. **Respons `POST …/wishes`:**
   - Slug tidak ada, demo, atau DRAF → **404**.
   - NONAKTIF/BERAKHIR atau section `ucapan` nonaktif → **403 `FORBIDDEN`** *"Ucapan sudah ditutup"*.
   - `guestCode` dikirim tetapi tidak ditemukan → disimpan sebagai entri tidak terdaftar dengan nama yang dikirim.
   - Sukses → **201** `{ wish: { id, name, message, sentAt }, listed: boolean }`. `listed: true` → ucapan langsung
     ditampilkan di atas daftar dan jumlah bertambah satu. `listed: false` (ucapan tersembunyi pada aturan 5) → tidak
     ditambahkan ke daftar dan jumlah tidak berubah; tamu tetap melihat pesan sukses biasa, tanpa keterangan bahwa
     ucapannya disembunyikan. `listed` hanya ada di respons kirim ini dan hanya menyangkut ucapan pengirim sendiri,
     jadi tidak melanggar daftar putih aturan 22. Honeypot terisi (aturan 10) dibalas `listed: true` dengan data
     kiriman itu, tanpa menyimpan.
8. **Demo & preview:** form berfungsi di layar tetapi **tidak menyimpan**; ucapan simulasi ditambahkan di atas daftar
   sampai halaman dimuat ulang. Di preview form terbuka walaupun undangan belum AKTIF (hanya section `ucapan`
   yang dilihat), sama dengan RSVP aturan 5.
9. **Rate limit:** 5 kiriman per menit per **IP + slug** (IPv6 dikelompokkan `ipKeyGenerator`), pesan 429 sama
   dengan RSVP.
10. **Honeypot:** field tersembunyi yang sama dengan RSVP (`RSVP_HONEYPOT_FIELD`, komponen `RsvpHoneypot`). Terisi →
    dibalas sukses tanpa menyimpan.

### Daftar di undangan
11. **Yang tampil:** hanya ucapan `is_hidden = false`, urutan `sent_at DESC, id DESC` (terbaru di atas). Status
    kehadiran tamu tidak ditampilkan.
12. **Kotak daftar:** tinggi maksimal **±420 px** (diatur template, kisaran 380–460 px), `overflow-y: auto`,
    `overscroll-behavior: contain` agar halaman tidak ikut bergulir saat isi kotak habis. Jika ucapan sedikit,
    tinggi kotak mengikuti isi. Kotak bisa difokus keyboard (`tabindex="0"`, `role="region"`,
    `aria-label="Daftar ucapan"`).
13. **Teks dipotong 4 baris** (`line-clamp: 4`). Tombol **"Selengkapnya"** hanya muncul jika teks benar-benar
    terpotong (diukur setelah render dan saat lebar berubah); setelah dibuka menjadi **"Tutup"**. Nama dan teks
    tanpa spasi (URL panjang) tetap terbungkus (`overflow-wrap: anywhere`).
14. **Setiap ucapan:** nama, waktu relatif WIB (*"baru saja"*, *"5 menit lalu"*, *"2 jam lalu"*, *"3 hari lalu"*,
    lalu *"12 Jun 2027"* setelah 7 hari), dan teks.
15. **Jumlah** di atas kotak: *"32 ucapan"* (hanya yang tampil). Tanpa ucapan: kotak diganti teks *"Jadilah yang
    pertama memberi ucapan."*
16. **Memuat bertahap (tidak pernah semua sekaligus):**
    - **20 ucapan terbaru** ikut di respons halaman publik/preview (`wishes: { items, nextCursor, total }`).
    - **Infinite scroll di dalam kotak:** elemen penanda di dasar kotak diamati `IntersectionObserver` (root =
      kotak, `rootMargin` 200 px). Saat terlihat, 20 ucapan berikutnya diambil lewat
      `GET …/wishes?cursor=`. Satu permintaan berjalan dalam satu waktu; berhenti saat `nextCursor = null`.
    - Selama memuat tampil *"Memuat…"*; jika gagal tampil *"Gagal memuat."* + tombol **"Coba lagi"**. Tombol
      **"Muat lebih banyak"** juga selalu ada di dasar kotak sebagai cadangan (pembaca layar, observer tidak jalan).
    - **Paginasi kursor** berdasarkan `(sent_at, id)` terakhir, sehingga ucapan baru dari tamu lain tidak membuat
      duplikat atau ucapan terlewat. Ucapan yang sudah ada di daftar (misalnya baru dikirim sendiri) disaring
      berdasarkan `id`.
    - Ukuran halaman tetap 20 (tidak bisa diubah lewat query). Rate limit endpoint daftar: 60 per menit per IP.
17. Ucapan baru dari tamu lain **tidak** muncul langsung (tanpa realtime); terlihat setelah halaman dimuat ulang.
18. **Demo:** daftar berisi **6 ucapan contoh** tetap (ditulis di `@come/shared`), satu di antaranya cukup panjang
    agar tombol "Selengkapnya" terlihat. Tanpa infinite scroll. **Preview:** ucapan sungguhan undangan itu yang
    tidak disembunyikan, dengan infinite scroll lewat endpoint preview.

### Data
19. Menghapus tamu tidak menghapus ucapannya (`wishes.guest_id → guests ON DELETE SET NULL`); ucapan itu menjadi
    "tidak terdaftar" dengan nama tetap.
20. Mengganti **nama** tamu ikut memperbarui `wishes.name` miliknya dalam transaksi yang sama (seperti RSVP aturan 10).
21. `sent_at` diisi setiap kali tamu mengirim atau memperbarui. Kolom ini (bukan `updated_at`) menjadi "waktu" di
    daftar dan CSV, karena menyembunyikan atau mengganti nama tamu tidak boleh mengubah urutan.
22. Ucapan dari halaman pertama di respons publik dan endpoint daftar memakai **daftar putih** field:
    `{ id, name, message, sentAt }` (tanpa `guest_id`, status terdaftar, atau `is_hidden`). Satu-satunya tambahan
    adalah `listed` di respons `POST …/wishes` (aturan 7).

### Akses & pengelolaan
23. **Customer (portal) dan admin** bisa: melihat semua ucapan (termasuk tersembunyi), mencari, memfilter,
    **menyembunyikan / menampilkan lagi**, **menghapus permanen** (dialog konfirmasi menyebut nama: *"Hapus ucapan
    dari <nama>? Ucapan yang dihapus tidak bisa dikembalikan."*), dan mengunduh CSV. Isi ucapan **tidak bisa
    diubah** oleh siapa pun selain tamu pengirimnya.
24. Portal saat undangan **BERAKHIR**: hanya lihat dan unduh CSV (sembunyikan/hapus tidak tersedia, sama dengan
    `readOnly` tab lain). DRAF tanpa link kelola dan NONAKTIF: portal tertutup seperti sekarang. DRAF mode
    persiapan (fitur 16): tab Kehadiran belum ada, jadi ucapan juga belum ada.
25. Semua endpoint ucapan admin untuk **undangan demo** mengembalikan 404, dan editor demo tidak punya tab Ucapan.

### Daftar di portal & admin
26. Filter `visibility`: `all` / `visible` / `hidden`. `q` minimal 2 karakter, mencari di **nama** dan **isi
    ucapan** (tidak peka huruf besar/kecil).
27. `pageSize` default 10, maksimal 100. Urutan sama dengan undangan (`sent_at DESC, id DESC`).
28. Setiap baris/kartu: nama (+ keterangan *"Tidak terdaftar"*), waktu, badge *"Tersembunyi"* bila
    disembunyikan, teks ucapan (dipotong 3 baris + "Selengkapnya"), tombol **Sembunyikan/Tampilkan** dan
    **Hapus**. Di bawah 1024 px berupa kartu yang dimuat saat digulir (penanda jumlah, tombol cadangan, tombol ↑);
    mulai 1024 px tabel dengan pagination bersama. Tombol aksi minimal 44 × 44 px di ponsel.
29. Baris ringkas di atas daftar: *"32 ucapan · 2 disembunyikan"*.

### Ekspor CSV
30. Header `nama,terdaftar,ucapan,status,waktu`: `terdaftar` = `ya`/`tidak`, `status` = `Tampil`/`Tersembunyi`,
    `waktu` = `sent_at` WIB `YYYY-MM-DD HH:mm`. Baris baru di dalam ucapan dipertahankan di dalam sel (diapit tanda
    kutip oleh `toCsv()`).
31. Berisi **semua** ucapan undangan (tidak mengikuti filter), urutan sama dengan daftar. Nama file
    `ucapan-<slug>-<YYYYMMDD>.csv` (tanggal WIB). Dibuat dengan `toCsv()` (UTF-8 BOM, koma, perlindungan formula).

## 6. Struktur Data
Tabel baru `wishes`, dan section `ucapan` di `invitations.content`. Lihat
[02-model-data.md](../02-model-data.md#213-wishes-fitur-17).

## 7. API

| Method | Endpoint | Keterangan |
|---|---|---|
| POST | `/api/public/invitations/:slug/wishes` | `{ guestCode?, name, message, website? }` → 201 `{ wish, listed }` (aturan 4–10) |
| GET | `/api/public/invitations/:slug/wishes?cursor=` | `{ items, nextCursor }`, 20 per halaman, hanya yang tampil. 404 jika DRAF/demo/tidak ada; NONAKTIF/BERAKHIR atau section nonaktif → `{ items: [], nextCursor: null }` |
| GET | `/api/public/preview/:token/wishes?cursor=` | sama, untuk link preview |
| GET | `/api/admin/invitations/:id/wishes` | query `visibility`, `q`, `page`, `pageSize` → `{ items, total, page, pageSize }`. Item: `id, name, registered, message, isHidden, sentAt` |
| GET | `/api/admin/invitations/:id/wishes/summary` | `{ total, visible, hidden }` |
| PATCH | `/api/admin/invitations/:id/wishes/:wishId` | `{ isHidden }` → 200 item |
| DELETE | `/api/admin/invitations/:id/wishes/:wishId` | 204 |
| GET | `/api/admin/invitations/:id/wishes/export.csv` | aturan 30–31 |
| GET, PATCH, DELETE | `/api/portal/:token/wishes…` | sama dengan admin; PATCH/DELETE → 403 saat `readOnly` (BERAKHIR) |

Perubahan pada `GET /api/public/invitations/:slug?g=` dan `GET /api/public/preview/:token`:
```jsonc
{
  // … field yang sudah ada
  "wishes": { "items": [ { "id": "…", "name": "Rina", "message": "Selamat ya!", "sentAt": "2027-06-01T03:00:00Z" } ],
              "nextCursor": "…" | null, "total": 32, "open": true } | null,   // null jika section ucapan nonaktif
  "guest": { "name": "…", "code": "…", "rsvp": { … } | null, "wish": { "message": "…" } | null } | null
}
```
`GET /api/public/demo/:templateSlug` mengirim `wishes` berisi 6 ucapan contoh, `nextCursor: null`, `open: true`.

## 8. Halaman / UI
- **Halaman undangan**: komponen section `Ucapan` dari tiap template, memakai `useWishes` dan komponen `_core`
  (`WishForm`, `WishList`, `WishText`, `RsvpHoneypot`). Form ucapan adalah komponen `_core` yang sama di semua
  template agar field, pesan error, dan aksesibilitasnya seragam; template memberi kelas form RSVP-nya sendiri
  (`classes`), jadi tampilannya sama dengan form RSVP template itu. Warna kotak daftar diatur lewat variabel
  `--tpl-wish-*` di `theme.css` (lihat `_core/components/wishes.css`). Susunan umum: judul + teks pengantar → form
  (nama, ucapan dengan penghitung, tombol "Kirim Ucapan" / "Perbarui Ucapan") → jumlah → kotak daftar.
- **Portal, tab Kehadiran**: pilihan **Konfirmasi | Ucapan** (segmented control, lebar penuh di ponsel) di atas
  isi tab. Pilihan disimpan di URL (`?tab=kehadiran&view=ucapan`) agar tetap saat dimuat ulang. Bar tab bawah tetap
  4 tab.
- **Admin, detail undangan**: urutan tab **Konten · Pengaturan · Tamu · Pesan WA · RSVP · Ucapan · Pembayaran · Akses
  Customer** (tab Ucapan disisipkan setelah RSVP di `InvitationDetailView`; tab lain tidak berubah). Tab aktif tetap
  lewat `?tab=`, dengan kunci baru `ucapan`.
- Portal dan admin memakai komponen yang sama, `WishManager` (`scope`: `admin`/`portal`, `readOnly`).

## 9. Struktur Kode
```
packages/shared/src/wish/constants.ts        # batas panjang, ukuran halaman, pesan, 6 ucapan contoh demo
packages/shared/src/wish/normalize.ts        # perapian teks ucapan (aturan 4)
packages/shared/src/schemas/wish.ts          # createWishSchema, listWishesQuerySchema, updateWishSchema
packages/shared/src/types/wish.ts            # PublicWish, WishPage, WishItem, WishListPage, WishSummary
packages/shared/src/categories/pernikahan/   # section ucapan di sections.ts, defaults.ts, starter.ts

apps/api/prisma/migrations/<ts>_wishes/      # tabel wishes + migrasi data content (aturan 3)
apps/api/src/features/wish/
├── wish.public.routes.ts  wish.admin.routes.ts  wish.portal.routes.ts
├── wish.controller.ts  wish.service.ts  wish.repository.ts
├── wish.rules.ts        # isWishOpen
├── wish.cursor.ts       # encode/decode kursor (sent_at, id)
├── wish.export.ts
├── wish.rateLimit.ts
└── index.ts

apps/web/src/features/wish/
├── api/  queries/ (useWishes, useWishesInfinite, useWishSummary, useUpdateWish, useDeleteWish)
├── components/ (WishManager, WishTable, WishCardList, DeleteWishDialog)
└── index.ts
apps/web/src/templates/_core/hooks/useWishes.ts        # state form + daftar, kirim (simulasi di demo/preview)
apps/web/src/templates/_core/components/WishForm.tsx   # form ucapan bersama, kelas dari template
apps/web/src/templates/_core/components/WishList.tsx   # kotak overflow, infinite scroll, kosong, jumlah
apps/web/src/templates/_core/components/WishText.tsx   # potong 4 baris + Selengkapnya/Tutup
apps/web/src/templates/_core/components/wishes.css     # tampilan dasar daftar + form, variabel --tpl-wish-*
apps/web/src/templates/_core/lib/relative-time.ts
apps/web/src/templates/pernikahan/<10 template>/sections/Ucapan.tsx
```

## 10. Tahap Pembangunan
1. **Data & API** — section `ucapan` di shared (+ defaults, starter, ucapan contoh), skema, tabel `wishes`, migrasi
   data konten, endpoint publik/preview/admin/portal, field `wishes` & `guest.wish` di API halaman publik, test.
2. **Template** — `_core` (`useWishes`, `WishList`, `WishText`, waktu relatif), `Ucapan.tsx` di ke-10 template,
   `sectionOrder`, pengecekan browser 375×812 dan 360×640 per template.
3. **Kelola** — `WishManager`, pilihan Konfirmasi | Ucapan di tab Kehadiran portal, tab Ucapan admin, dicek di 375 px.

Setiap tahap = satu commit fitur + satu commit docs pengisi hash di [riwayat-commit.md](../riwayat-commit.md).

## 11. Kriteria Penerimaan
- [ ] Ke-10 template menampilkan section Ucapan langsung setelah RSVP; test gagal jika ada template tanpa `Ucapan`.
- [ ] Undangan lama AKTIF tidak berubah tampilannya setelah migrasi (section `ucapan` nonaktif) dan tetap bisa disimpan; demo menampilkan 6 ucapan contoh.
- [ ] Tamu link personal mengirim dua kali (juga bersamaan) → satu ucapan dengan isi terbaru, naik ke atas; form terisi ucapan sebelumnya.
- [ ] Tamu link bebas mengirim dua kali → dua entri "tidak terdaftar".
- [ ] Ucapan tersembunyi yang diperbarui tamunya tetap tersembunyi: respons `listed: false`, tidak muncul di daftar, jumlah tidak berubah.
- [ ] Ucapan 501 karakter ditolak (browser dan API); HTML ditampilkan sebagai teks, baris baru dipertahankan.
- [ ] Kiriman ke-6 dalam satu menit dari IP yang sama ke undangan yang sama ditolak (429); honeypot terisi tidak tersimpan.
- [ ] NONAKTIF/BERAKHIR/section nonaktif → 403; DRAF → 404; demo dan preview tidak menyimpan.
- [ ] Undangan dengan 100 ucapan: saat dibuka hanya 20 yang dimuat; menggulir kotak memuat 20 berikutnya sampai habis, tanpa duplikat walau ada ucapan baru di tengah jalan.
- [ ] Kotak daftar bergulir di dalam tanpa ikut menggulir halaman; tidak ada scroll ke samping di 375 px dan 360 px, termasuk nama panjang dan URL panjang.
- [ ] "Selengkapnya" muncul hanya untuk ucapan yang terpotong, dan "Tutup" mengembalikannya.
- [ ] Customer dan admin bisa menyembunyikan, menampilkan lagi, dan menghapus; ucapan tersembunyi tidak tampil di undangan dan tidak ikut dihitung.
- [ ] Portal BERAKHIR: hanya lihat dan unduh; PATCH/DELETE → 403.
- [ ] Menghapus tamu tetap menyimpan ucapannya; mengganti nama tamu ikut mengganti nama di ucapannya.
- [ ] CSV terbuka rapi di Excel (karakter Indonesia, baris baru di dalam sel).
- [ ] Endpoint ucapan admin untuk undangan demo → 404.

## 12. Pertanyaan Terbuka
- Tidak ada.
