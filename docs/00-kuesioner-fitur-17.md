# Kuesioner Fitur 17 — Ucapan & Doa dari Tamu

> Permintaan: tamu bisa **menulis ucapan** di halaman undangan, dan ucapan itu **tampil di undangan**. Jika
> ucapannya banyak, daftar ditampilkan dalam **kotak yang bisa digulir (overflow)** dan **teks tiap ucapan dibatasi**.
> Karena ini section baru, **semua template** perlu menambah tampilannya.
>
> Fitur ini memindahkan *"Buku ucapan"* dari daftar **ditunda** di [00-overview.md](00-overview.md) §6 ke ruang
> lingkup, dan mengubah catatan *"Tidak termasuk: buku ucapan"* di [features/09-rsvp.md](features/09-rsvp.md) §2.
>
> Setiap pertanyaan disertai **rekomendasi**; cukup tulis *"setuju"* jika sependapat. Setelah dijawab, dibuat
> spesifikasi `features/17-ucapan.md`, lalu pembangunan dimulai per tahap (lihat G).

---

## Kondisi Sekarang

| Bagian | Kondisi di kode | Dampak untuk fitur ini |
|---|---|---|
| Daftar section | 12 section Pernikahan di `packages/shared/src/categories/pernikahan/sections.ts`. Tidak ada section ucapan | Tambah section baru (`defineSection`), ikut otomatis di form Konten admin & portal |
| Kontrak template | `TemplateModule.sections` **wajib** punya komponen untuk setiap section kategori; `sectionOrder` wajib memuat semua section sekali (`templates.test.ts`) | Ke-10 template **wajib** menambah `sections/Ucapan.tsx` dan posisi di `sectionOrder`, kalau tidak build gagal. Ini sekaligus pengaman agar tidak ada template yang terlewat |
| Template yang ada | 10: Gading Kencana, Lembaran, Hitam Putih, Botani, Mawar Merah, Gunung, Wayang, Neo City, Senja Jakarta, Sutra Merona | 10 tampilan section Ucapan, masing-masing mengikuti gaya templatenya |
| Konten undangan tersimpan | `validateContent` menolak konten yang **tidak punya** salah satu section (*"Data section tidak valid"*) | Semua undangan lama dan demo **wajib** ditambah `ucapan` lewat migrasi data, kalau tidak undangan lama tidak bisa disimpan |
| Konten contoh | `defaults.ts` (demo) dan `starter.ts` (pesanan online) | Keduanya ditambah data section `ucapan` |
| Pola form tamu | RSVP: `useRsvpForm` + `RsvpHoneypot` di `_core`, endpoint publik dengan rate limit per IP + slug, simulasi di demo/preview | Dipakai sebagai pola: hook `useWishes` di `_core`, template hanya menggambar |
| Data halaman publik | Dimuat server Next.js (`getPublicInvitation`), dilindungi `limit_req` Nginx | Ucapan halaman pertama bisa ikut di respons ini (C2) |
| Portal customer | Bar tab bawah di ponsel berupa **grid 4 kolom** (Konten, Tamu, Pesan WA, Kehadiran) | Tab ke-5 membuat bar padat di 375 px, lihat D1 |
| Detail undangan admin | Tab Konten · Pengaturan · Tamu · Pesan WA · RSVP · Pembayaran · Akses Customer | Tambah tab Ucapan (D3) |

---

## Gambaran Alur (rekomendasi)

```
 Tamu di section "Ucapan & Doa"
   ├─ link personal (?g=): nama terkunci dari data tamu
   └─ link bebas (?to=) / tanpa param: nama diisi sendiri (?to= mengisi otomatis)
 Tulis ucapan (maks. 500 karakter, ada penghitung) ──▶ Kirim
   ──▶ POST /api/public/invitations/:slug/wishes
   ──▶ sukses: ucapan langsung muncul paling atas di daftar
 Daftar ucapan (terbaru di atas)
   ├─ kotak dengan tinggi maksimal, isi digulir di dalam kotak (overflow-y)
   ├─ tiap ucapan dipotong 4 baris + tombol "Selengkapnya" / "Tutup"
   └─ 20 ucapan pertama ikut dimuat bersama halaman; "Muat lebih banyak" di dasar kotak
 Customer (portal) & admin: lihat semua ucapan, sembunyikan / tampilkan lagi, hapus, unduh CSV
```

---

## A. Lingkup & Bentuk Section

### A1. Section baru atau digabung ke RSVP?
**Rekomendasi:** **section baru `ucapan`** (label *"Ucapan & Doa"*), terpisah dari RSVP, dengan form dan daftarnya
sendiri. Tamu bisa memberi ucapan tanpa RSVP (dan sebaliknya), dan customer bisa mematikan salah satunya.

Alternatif: kolom *"Ucapan"* opsional di dalam form RSVP, dan daftarnya tampil di bawah RSVP. Satu kali kirim, tetapi
tamu yang tidak mau RSVP tidak bisa memberi ucapan, dan tidak bisa dimatikan terpisah.

**Jawaban:** saya setuju


### A2. Isi section di form Konten
**Rekomendasi:**
- Section **opsional** (bisa dimatikan), satu field: **teks pengantar** (opsional, maks. 300 karakter), misalnya
  *"Kirimkan doa dan ucapan terbaik untuk kami."* Judul section ditulis di template (seperti section lain).
- Untuk undangan **baru**: aktif secara default.
- Section ini tidak punya data wajib, jadi tidak memengaruhi validasi aktivasi/terbit.

**Jawaban:** saya setuju


### A3. Undangan yang sudah ada
Migrasi data wajib menambah `ucapan` ke konten semua undangan (lihat Kondisi Sekarang). Pertanyaannya: aktif atau tidak?

**Rekomendasi:**
- Undangan **AKTIF / NONAKTIF / BERAKHIR** yang sudah ada: ditambah dalam keadaan **nonaktif**, agar halaman yang
  sudah dibagikan ke tamu tidak berubah tiba-tiba. Customer/admin bisa menyalakannya di tab Konten.
- Undangan **DRAF** dan **undangan demo** (semua template): ditambah dalam keadaan **aktif**, agar demo di katalog
  langsung memperlihatkan fitur ini.

Alternatif: aktif untuk semua undangan.

**Jawaban:** saya setuju


### A4. Posisi section di setiap template
**Rekomendasi:** **setelah RSVP, sebelum Amplop** di ke-10 template (urutan umum undangan: konfirmasi → ucapan →
amplop → penutup). Template yang punya urutan khusus tetap mengikuti aturan ini.

**Jawaban:** saya setuju


---

## B. Form Ucapan & Aturan Kirim

### B1. Field dan batas panjang
**Rekomendasi:**
- `name`: wajib, 1–100 karakter. Link personal: diambil dari data tamu, nama yang dikirim diabaikan (sama seperti
  RSVP aturan 1). Link bebas `?to=`: terisi otomatis tapi bisa diubah.
- `message`: wajib, **1–500 karakter** setelah dipangkas spasi, baris baru boleh (baris kosong berlebih
  diringkas menjadi satu). Penghitung *"120/500"* di bawah kotak teks. Batas dihitung dalam **karakter**, bukan kata, karena
  lebih mudah dipahami tamu dan konsisten dengan field lain.
- Ditampilkan sebagai **teks biasa** (tanpa HTML, tautan tidak bisa diklik).
- Validasi memakai satu skema `createWishSchema` di browser dan API.

**Jawaban:** saya setuju


### B2. Bolehkah tamu mengirim lebih dari satu ucapan?
**Rekomendasi:** mengikuti pola RSVP:
- **Link personal:** satu tamu satu ucapan. Kiriman berikutnya **memperbarui** ucapannya (form terisi ucapan
  sebelumnya, tombol *"Perbarui Ucapan"*). Ucapan yang diperbarui naik ke atas.
- **Link bebas / tanpa param:** setiap kiriman jadi **entri baru** bertanda *"tidak terdaftar"* (hanya terlihat
  oleh customer/admin, tidak di undangan).

Alternatif: semua tamu boleh mengirim berkali-kali tanpa batas.

**Jawaban:** saya setuju


### B3. Kapan form ucapan diterima
**Rekomendasi:**
- Undangan **AKTIF** dan section `ucapan` aktif. Tidak ada batas waktu terpisah (berbeda dengan RSVP); form terbuka
  sampai undangan berakhir.
- Respons: slug tidak ada / demo / DRAF → **404**; NONAKTIF/BERAKHIR atau section nonaktif → **403** *"Ucapan sudah
  ditutup"*; sukses → **201** dengan ucapan yang tersimpan (untuk langsung ditampilkan).
- **Demo & preview:** form berfungsi di layar tetapi tidak menyimpan (simulasi, ucapan muncul di daftar hanya
  sampai halaman dimuat ulang), sama dengan RSVP aturan 5.

**Jawaban:** setuju (dijawab lewat chat, 15 Desember 2026)


### B4. Perlindungan dari spam
**Rekomendasi:**
- **Rate limit** 5 kiriman per menit per **IP + slug** (pola yang sama dengan RSVP, pesan 429 sama).
- **Honeypot** memakai `RsvpHoneypot` yang sama (dibalas sukses tanpa menyimpan).
- **Tanpa** filter kata kasar otomatis dan tanpa CAPTCHA; penanganannya lewat **sembunyikan/hapus** oleh customer
  dan admin (D2).

**Jawaban:** saya stuju


---

## C. Tampilan Daftar Ucapan di Undangan

### C1. Langsung tampil atau disetujui dulu?
**Rekomendasi:** **langsung tampil** setelah dikirim. Customer bisa **menyembunyikan** ucapan yang tidak pantas
(D2). Ini paling sederhana untuk tamu dan tidak membebani customer.

Alternatif: ucapan baru disembunyikan sampai customer menyetujuinya (moderasi). Lebih aman, tetapi ucapan tamu
tidak langsung terlihat dan customer harus rajin membuka portal.

**Jawaban:** saya setuju custommer bisa hide ucapan lewat protal mereka


### C2. Bentuk daftar: overflow dan pembatasan teks
Inti permintaan: jika ucapan banyak → overflow, jika teks panjang → dibatasi.

**Rekomendasi:**
- **Kotak daftar** dengan **tinggi maksimal ±420 px** (sekitar 4–5 ucapan di layar ponsel); isi digulir **di dalam
  kotak** (`overflow-y: auto`, `overscroll-behavior: contain` agar halaman tidak ikut bergulir di ponsel). Jika
  ucapan sedikit, kotak mengecil mengikuti isi.
- **Teks tiap ucapan dipotong 4 baris** (`line-clamp`). Jika terpotong, muncul tombol **"Selengkapnya"**, dan
  **"Tutup"** setelah dibuka. Pemotongan berdasarkan baris (bukan jumlah kata) agar rapi di semua lebar layar.
- Di atas kotak: jumlah ucapan, misalnya *"32 ucapan"*.
- Setiap ucapan: **nama**, **waktu** relatif (*"2 jam lalu"*, *"3 hari lalu"*, lalu tanggal *"12 Jun 2027"*), dan
  teks ucapan. Urutan **terbaru di atas**.
- Tidak menampilkan status kehadiran (Hadir/Tidak) di sebelah nama.
- Belum ada ucapan: *"Jadilah yang pertama memberi ucapan."*

**Jawaban:** ya, saya setuju, tapi mungkin juga implementasikan infinity scroll dan tidak boleh diload semua ekaligus


### C3. Cara memuat ucapan
**Rekomendasi:**
- **20 ucapan terbaru** ikut di respons halaman publik (`GET /api/public/invitations/:slug`), jadi tidak ada request
  tambahan saat halaman dibuka.
- Berikutnya lewat tombol **"Muat lebih banyak"** di dasar kotak → `GET /api/public/invitations/:slug/wishes?cursor=`
  (20 per halaman, paginasi kursor agar ucapan baru tidak membuat duplikat). Endpoint ini diberi rate limit sendiri
  (60 per menit per IP).
- Ucapan baru dari tamu lain **tidak** muncul langsung (tanpa realtime); terlihat saat halaman dimuat ulang.
- **Demo:** daftar berisi 6 ucapan contoh tetap (ditulis di kode), agar setiap template terlihat terisi di katalog.
  **Preview:** daftar ucapan sungguhan undangan itu, tanpa yang disembunyikan (sama dengan halaman publik).

**Jawaban:** saya setuju

---

## D. Mengelola Ucapan (Portal & Admin)

### D1. Letak di portal customer
Bar tab bawah portal di ponsel berisi 4 tab dalam grid; tab ke-5 membuat tiap tab ±75 px di layar 375 px dan label
*"Kehadiran"*, *"Pesan WA"* menjadi sesak.

**Rekomendasi:** ucapan masuk ke tab **Kehadiran**, dengan pilihan di atasnya **"Konfirmasi | Ucapan"**
(segmented control). Bar bawah tetap 4 tab. Saat undangan BERAKHIR, ucapan tetap bisa dilihat dan diunduh.

Alternatif: tab ke-5 **"Ucapan"** (bar bawah menjadi 5 kolom, label dipendekkan bila perlu).

**Jawaban:** saya setuju


### D2. Yang bisa dilakukan customer dan admin
**Rekomendasi:**

| Aksi | Customer | Admin | Catatan |
|---|---|---|---|
| Lihat semua ucapan (termasuk tersembunyi), cari nama/isi, filter Tampil/Tersembunyi | Ya | Ya | Daftar kartu di ponsel, tabel mulai 1024 px, sama dengan RSVP |
| **Sembunyikan / tampilkan lagi** | Ya | Ya | Tidak menghapus data; ucapan hilang dari undangan |
| **Hapus permanen** | Ya | Ya | Dialog konfirmasi menyebut nama; tidak bisa dibatalkan |
| Mengubah isi ucapan tamu | Tidak | Tidak | Ucapan adalah kata-kata tamu |
| Unduh CSV | Ya | Ya | Kenang-kenangan untuk mempelai (D4) |

Berbeda dengan RSVP (hanya admin yang menghapus), di sini customer boleh menghapus, karena ucapan tampil di halaman
publik dan customer perlu bisa membersihkan spam tanpa menunggu admin. Undangan demo tidak punya ucapan tersimpan.

**Jawaban:** ya, saya setuju


### D3. Di dashboard admin
**Rekomendasi:** tab baru **Ucapan** di detail undangan, setelah RSVP: **Konten · Pengaturan · Tamu · RSVP · Ucapan ·
Pembayaran · Akses Customer**. Memakai komponen yang sama dengan portal (`WishManager`, `scope` admin/portal).
Tidak ada angka ucapan di dashboard utama.

**Jawaban:** saya tuju


### D4. Ekspor CSV
**Rekomendasi:** header `nama,terdaftar,ucapan,status,waktu`, `status` = `Tampil`/`Tersembunyi`, waktu WIB
`YYYY-MM-DD HH:mm`, semua ucapan undangan (tidak mengikuti filter), nama file `ucapan-<slug>-<YYYYMMDD>.csv`,
memakai `toCsv()` yang sama (UTF-8 BOM, perlindungan formula Excel).

**Jawaban:** saya setuju


---

## E. Data (ringkas)

### E1. Tabel dan migrasi
**Rekomendasi:**
- Tabel baru **`wishes`**: `id`, `invitation_id` (FK, `ON DELETE CASCADE`), `guest_id?` (unik, FK `guests`
  `ON DELETE SET NULL`, seperti `rsvps`), `name` (varchar 100), `message` (varchar 500), `is_hidden` (boolean,
  default false), `sent_at` (waktu kirim/perbarui terakhir, dipakai untuk urutan), `created_at`, `updated_at`.
  Indeks `(invitation_id, is_hidden, sent_at DESC, id)`.
- Menghapus tamu tidak menghapus ucapannya (menjadi "tidak terdaftar"); mengganti nama tamu ikut mengganti `name`
  ucapannya dalam transaksi yang sama (seperti RSVP aturan 9–10).
- **Migrasi data** konten `invitations`: menambah `ucapan` ke semua undangan sesuai A3, idempoten (dilewati jika
  sudah ada).
- Nama kode: folder fitur `wish` (API & web), tabel `wishes`, section key `ucapan`, konstanta di
  `packages/shared/src/wish/`.
- Pembaruan [02-model-data.md](02-model-data.md), [00-overview.md](00-overview.md) §6,
  [features/03-template.md](features/03-template.md) (jumlah section, langkah membuat template),
  [features/07-tampilan-undangan.md](features/07-tampilan-undangan.md) (field `wishes` di API publik),
  [features/09-rsvp.md](features/09-rsvp.md) §2.

**Jawaban:** saya setuju


---

## F. Pekerjaan di Template

### F1. Pembagian logika dan tampilan
**Rekomendasi** (sama dengan prinsip template sekarang: *template hanya menggambar*):
- `_core/hooks/useWishes.ts`: state form, validasi, isi ulang untuk link personal, kirim/simulasi, daftar,
  "Muat lebih banyak", tambah ucapan baru di atas.
- `_core/components/WishText.tsx`: teks ucapan dengan potong 4 baris + tombol "Selengkapnya/Tutup" (mendeteksi
  apakah teks benar-benar terpotong; tombol tidak muncul untuk teks pendek). Template memberi kelas gaya.
- `_core/components/WishList.tsx` (headless): kotak overflow, jumlah, tombol muat, keadaan kosong; isi tiap
  item digambar template lewat render prop.
- Setiap template: `sections/Ucapan.tsx` (judul, form, daftar dengan gaya template) + `sectionOrder` di registry
  shared + peta pemakaian di test.

**Jawaban:** saya setuju


### F2. Pengecekan tampilan
**Rekomendasi:** setiap template dicek di browser pada **375×812** dan **360×640**: tidak ada scroll ke samping,
kotak daftar bergulir di dalam tanpa ikut menggulir halaman, tombol "Selengkapnya" bekerja, nama panjang dan
ucapan tanpa spasi (misalnya URL panjang) tetap terbungkus (`overflow-wrap: anywhere`), keadaan kosong, error
validasi, dan sukses kirim. Dicek juga di demo (6 ucapan contoh) dan halaman publik dengan 30+ ucapan.

**Jawaban:** saya setuju


---

## G. Tahap Pembangunan

**Rekomendasi:** tiga commit fitur (masing-masing diikuti commit docs pengisi hash di `riwayat-commit.md`):
1. **Data & API:** section `ucapan` di shared, skema & konstanta, tabel `wishes` + migrasi data konten, endpoint
   publik (kirim, daftar), admin & portal (daftar, sembunyikan, hapus, CSV), field `wishes` di API halaman publik,
   test.
2. **Template:** `_core` (`useWishes`, `WishText`, `WishList`), `Ucapan.tsx` di ke-10 template, ucapan contoh demo,
   pengecekan 375 px.
3. **Kelola:** `WishManager` di tab Kehadiran portal (atau tab baru, sesuai D1) dan tab Ucapan admin.

Spesifikasi `features/17-ucapan.md` dan pembaruan dokumen di E1 dibuat lebih dulu, setelah kuesioner ini dijawab.

**Jawaban:** saya setuju


---

## H. Hal yang Tetap Di Luar Lingkup

**Rekomendasi:** tidak termasuk: balasan dari mempelai, like/reaksi emoji, foto atau stiker di ucapan, filter kata
kasar otomatis, notifikasi ucapan baru ke customer, pembaruan daftar secara realtime, dan antrean persetujuan (jika
C1 memilih langsung tampil). Semuanya bisa ditambah nanti tanpa mengubah struktur di atas.

**Jawaban:** saya setuju
