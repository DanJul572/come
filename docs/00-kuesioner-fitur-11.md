# Kuesioner Fitur 11 — Portal Customer

> Spesifikasi [features/11-portal-customer.md](features/11-portal-customer.md) sudah menjelaskan token, PIN,
> penguncian, session portal, dan hak akses per status. Saat dicocokkan dengan kode fitur 01–10, ada beberapa hal
> yang belum ada (tabel penguncian), belum rinci (cara cookie ditandatangani, arti "satu periode", apa yang dilihat
> orang sebelum memasukkan PIN), atau berisiko (tebakan PIN dari banyak IP, `updated_at` yang ikut berubah). Setiap
> pertanyaan disertai **rekomendasi**; cukup tulis *"setuju"* jika sependapat. Setelah kuesioner ini dijawab,
> spesifikasi 11 diperbarui lalu pembangunan dimulai.

---

## Kondisi Sekarang

| Bagian | Rencana di dokumen | Kondisi di kode |
|---|---|---|
| Kolom `portal_token`, `portal_pin_encrypted`, `portal_pin_version` | §6 | **Sudah ada** di `schema.prisma` (fitur 04) |
| Tabel `portal_lockouts` | §6, model data 2.11 | **Belum ada** di `schema.prisma`, perlu migrasi (lihat B2) |
| `generateToken()`, `generatePin()`, `encryptPin()`, `decryptPin()` | `shared/lib/crypto.ts` | **Sudah ada** (AES-256-GCM, kunci dari `APP_KEY` lewat HKDF) |
| Token & PIN dibuat saat aktivasi pertama, tidak berubah saat aktivasi ulang | Aturan 1 | **Sudah ada** di `invitationService.activate()` |
| `GET /api/admin/invitations/:id/portal` | §7 | **Sudah ada** (`previewUrl`, `publicUrl`, `portalUrl`, `pin`) |
| Tab "Akses Customer" | §8 | **Sudah ada** versi sederhana: link preview, link kelola, PIN (tampilkan/sembunyikan), "Salin pesan untuk customer". "Buat PIN Baru" belum ada |
| Aturan aktor `customer` di service | Fitur 08, 09, 10 | **Sudah ada & diuji**: `guestService`, `rsvpService`, `whatsappService` (AKTIF penuh, BERAKHIR hanya baca, lainnya 403 "Halaman kelola sedang tidak tersedia…") |
| Komponen web dengan `scope` portal | Fitur 08, 09, 10 | **Sudah ada**: `GuestManager` (`scope`, `readOnly`, `invitationActive`), `RsvpManager` (`canDelete`), `WaMessageEditor` (`readOnly`, `publicUrl`), `PublicLinkTools`. API client sudah membentuk path `/portal/<token>/…` |
| Login PIN, penguncian, cookie portal, `requirePortal` | §4.2, aturan 3–5 | Belum ada |
| Route portal tamu, RSVP, WhatsApp | §7 | Belum ada (`guest.portal.routes.ts`, `rsvp.portal.routes.ts`, `whatsapp.portal.routes.ts`) |
| Halaman `/kelola/[token]` | §8 | Belum ada |
| Session admin | Fitur 01 | `express-session` + tabel `sessions`, hanya dipasang di `/api/auth` dan `/api/admin`. CSRF: cookie `SameSite=Lax` + `csrfGuard` (cek Origin & JSON) untuk semua route |
| Rate limit login admin | Fitur 01 | `express-rate-limit` di memori, kunci IP (IPv6 dikelompokkan per /56) + email |
| Kode error API | `ApiErrorCode` | Belum ada `INVALID_PIN`, `LOCKED`, `PORTAL_CLOSED` (lihat B4) |

---

## A. Lingkup & Tahap

### A1. Pembagian tahap
**Rekomendasi:** dua commit, seperti fitur 08–10:
- **11a — API:** migrasi `portal_lockouts`, `portal.service` (login, penguncian, cookie), `requirePortal`,
  `GET/POST /api/portal/:token…`, `regenerate-pin`, pemasangan route portal tamu/RSVP/WhatsApp (memakai service
  yang sudah ada dengan aktor `customer`), test integrasi, pembaruan dokumen.
- **11b — web:** halaman `/kelola/[token]` (form PIN, header, tab Tamu / Pesan WA / Kehadiran, banner BERAKHIR,
  Keluar), tombol "Buat PIN Baru" di tab Akses Customer admin.

**Jawaban:** setuju


### A2. Undangan demo & undangan yang belum pernah aktif
Undangan demo dan undangan DRAF yang belum pernah diaktifkan tidak punya `portal_token`.

**Rekomendasi:** keduanya tidak bisa dicapai lewat portal (token tidak ada → 404). "Buat PIN Baru" ditolak (404
untuk demo, 409 "Undangan belum pernah diaktifkan" untuk yang belum punya token) dan tombolnya tidak ditampilkan.

**Jawaban:** setuju


---

## B. Login, Penguncian & Session

### B1. Bentuk cookie session portal
Aturan 4 meminta cookie ditandatangani berisi `invitationId` + `pinVersion`, path `/`, nama unik per undangan.
Dengan path `/`, cookie setiap portal ikut terkirim ke **semua** request domain (halaman undangan publik yang dibuka
ratusan tamu, admin, upload), dan nama cookie harus memuat penanda undangan.

**Rekomendasi:**
- Cookie **tanpa tabel** (stateless), isinya `{ invitationId, pinVersion, issuedAt }`, ditandatangani HMAC-SHA256
  dengan kunci turunan `SESSION_SECRET` (HKDF, tujuan `come:portal-session:v1`). Masa berlaku diperiksa di server
  dari `issuedAt` (bukan hanya dari `maxAge` browser).
- Nama cookie cukup **`come_portal`**, dengan **path `/api/portal/<token>`**. Browser hanya mengirimnya ke API
  portal undangan itu, sehingga beberapa portal di satu browser tetap terpisah (path `/api/portal/abc` tidak cocok
  dengan `/api/portal/abcdef`), dan halaman lain tidak terbebani. Halaman `/kelola/<token>` tidak perlu cookie
  karena semua datanya diambil lewat API.
- `httpOnly`, `SameSite=Lax`, `secure` mengikuti `COOKIE_SECURE` (sama dengan admin).
- Membatalkan session lama cukup dengan `pinVersion` (aturan 5), tidak perlu daftar session.

**Jawaban:** setuju


### B2. Arti "5 kali salah dalam satu periode"
Aturan 3 belum menjelaskan kapan hitungan salah dimulai ulang tanpa PIN benar, dan apa yang terjadi setelah 15 menit
terkunci selesai.

**Rekomendasi:**
- Tabel `portal_lockouts` ditambah kolom **`last_failed_at`**. Jika kesalahan terakhir sudah lebih dari 15 menit,
  hitungan mulai dari 0 lagi.
- Kesalahan ke-5 → `locked_until = now + 15 menit`. Selama terkunci, PIN **tidak diperiksa** sama sekali (PIN benar
  pun ditolak 429), sehingga penguncian tidak bisa dipakai untuk menebak.
- Setelah kunci lewat, hitungan mulai dari 0 (5 kesempatan lagi).
- PIN benar → baris IP itu dihapus. "Buat PIN Baru" → semua baris undangan itu dihapus.
- Kolom `ip` menyimpan IP yang sama dengan pembatas login admin: IPv4 apa adanya, IPv6 dikelompokkan per /56
  (`ipKeyGenerator`), agar satu pengguna IPv6 tidak bisa berganti alamat untuk menghindari kunci.
- Penghitungan dilakukan dalam satu transaksi/`upsert` agar request bersamaan tidak lolos melebihi 5.
- Baris yang sudah lama (lebih dari 1 hari tanpa kesalahan) dihapus sesekali saat login, tanpa job terjadwal.

**Jawaban:** setuju


### B3. Tebakan PIN dari banyak IP
PIN 6 digit = 1 juta kemungkinan. Penguncian per IP saja masih bisa diakali penyerang yang memakai banyak IP
(satu IP mendapat ±10 tebakan per jam; 1.000 IP = 10.000 tebakan per jam, sehingga peluang menemukan PIN dalam satu
hari ≈ 24%, dalam empat hari hampir pasti).

**Rekomendasi:** tambahan batas **per undangan** untuk semua IP: lebih dari **50 kesalahan dalam 1 jam** →
login portal undangan itu ditutup **1 jam** (pesan *"Terlalu banyak percobaan. Coba lagi nanti atau hubungi
admin."*). Customer yang sudah masuk (punya cookie) tidak terpengaruh, dan "Buat PIN Baru" oleh admin membuka
kembali. Disimpan di baris `portal_lockouts` khusus (`ip = '*'`), tanpa tabel baru.

Alternatif: cukup per IP sesuai spesifikasi (lebih sederhana, risiko di atas diterima).

**Jawaban:** setuju


### B4. Respons API & kode error
**Rekomendasi:**

| Keadaan | Respons |
|---|---|
| Token tidak ada | 404 `NOT_FOUND` |
| DRAF / NONAKTIF (login maupun request lain) | 403 `PORTAL_CLOSED`, PIN **tidak** diperiksa dan tidak dihitung |
| Belum masuk, cookie salah/kedaluwarsa, `pinVersion` lama | 401 `UNAUTHENTICATED` (cookie lama dihapus) |
| PIN salah | 401 `INVALID_PIN`, `details` berisi `remainingAttempts` |
| Terkunci | 429 `LOCKED` + `lockedUntil` |
| Ubah data saat BERAKHIR | 403 `FORBIDDEN` (sudah ada di service) |

- Error `ApiErrorBody` ditambah field opsional `meta` (`{ remainingAttempts }` / `{ lockedUntil }`) agar tidak
  menyalahgunakan `details` yang dipakai untuk error per field.
- PIN dibandingkan dengan `timingSafeEqual`. Body login divalidasi: tepat 6 digit (selain itu 422, tidak dihitung
  sebagai salah).
- Semua route portal tamu/RSVP/WhatsApp memakai `requirePortal`, yang mengubah token menjadi `invitationId` dan
  memastikan cookie milik undangan yang sama (kriteria "token A tidak bisa membuka data B").

**Jawaban:** setuju


### B5. Masa berlaku session
Aturan 4: 30 hari. Belum jelas apakah dihitung dari login atau diperpanjang selama dipakai.

**Rekomendasi:** **diperpanjang** saat dipakai: jika cookie sudah berumur lebih dari 1 hari, `GET /api/portal/:token`
menerbitkan cookie baru (30 hari dari sekarang). Customer yang rutin membuka portal tidak perlu mengetik PIN lagi;
yang tidak membuka selama 30 hari harus memasukkan PIN.

**Jawaban:** setuju


### B6. Apa yang terlihat sebelum PIN dimasukkan
Untuk menampilkan pesan "tidak tersedia" sebelum form PIN (§4.2), halaman perlu tahu status undangan tanpa session.

**Rekomendasi:** `GET /api/portal/:token` tanpa session hanya menjawab **401 / 403 / 404** tanpa data apa pun. Form
PIN menampilkan judul umum *"Halaman Kelola Undangan"*, **bukan** judul acara, sehingga orang yang menemukan link
tidak mendapat informasi tambahan. Data undangan baru dikirim setelah PIN benar.

**Jawaban:** setuju


---

## C. Halaman Portal

### C1. Data header & isi `GET /api/portal/:token`
Spesifikasi mencantumkan `guestCount` dan `sentCount`, padahal `GuestManager` sudah menampilkan jumlah tamu dan
"sudah dikirim" dari daftar tamu.

**Rekomendasi:** respons menjadi `{ title, publicUrl, effectiveStatus, endsAt, readOnly, eventDate }`, tanpa
`guestCount`/`sentCount` (satu sumber angka) dan tanpa `slug` (sudah ada di `publicUrl`). Tidak ada harga, catatan
pembayaran, nama admin, atau data customer (aturan 7).

**Jawaban:** setuju


### C2. Session habis atau status berubah saat portal terbuka
Admin bisa membuat PIN baru, menonaktifkan undangan, atau undangan melewati tanggal berakhir saat customer sedang
membuka portal.

**Rekomendasi:**
- Request portal mana pun yang mendapat **401** → cache dihapus, kembali ke form PIN dengan pesan *"Sesi berakhir.
  Masukkan PIN lagi."*
- **403 `PORTAL_CLOSED`** → seluruh halaman berganti menjadi pesan "Halaman kelola sedang tidak tersedia…".
- Info portal dimuat ulang saat jendela kembali fokus, sehingga banner BERAKHIR dan mode hanya-baca muncul tanpa
  perlu muat ulang halaman. Jika aksi ubah ditolak karena BERAKHIR, info portal ikut dimuat ulang.

**Jawaban:** setuju


### C3. Tab, perubahan belum disimpan, dan tampilan
**Rekomendasi:**
- Tab **Tamu · Pesan WA · Kehadiran**, default Tamu, tab aktif disimpan di URL (`?tab=`) agar tidak hilang saat
  dimuat ulang.
- Tab Pesan WA memakai tanda ● dan peringatan keluar halaman seperti di admin. Tautan "Ubah pesan WA" di tab Tamu
  membuka tab Pesan WA.
- Tanpa sidebar admin, lebar maksimum ~960 px di tengah, dioptimalkan untuk 375 px.
- Tombol **Lihat Undangan** membuka link umum di tab baru (juga saat BERAKHIR, halaman publik menampilkan keadaan
  berakhir dari fitur 07).
- Tombol **Keluar** tanpa konfirmasi, lalu kembali ke form PIN.
- Halaman `/kelola/*` diberi `noindex` dan `Referrer-Policy: no-referrer`, agar token di URL tidak terindeks atau
  terbawa ke situs lain.

**Jawaban:** setuju


### C4. Form PIN
**Rekomendasi:**
- 6 kotak angka (`inputMode="numeric"`, `autocomplete="one-time-code"`), otomatis pindah kotak, Backspace kembali
  ke kotak sebelumnya, **tempel 6 digit sekaligus** didukung.
- **Otomatis dikirim** saat kotak keenam terisi (tombol Masuk tetap ada).
- PIN salah → kotak dikosongkan dan fokus kembali ke kotak pertama, pesan *"PIN salah, sisa X percobaan."*
- Terkunci → kotak dinonaktifkan, pesan *"Terlalu banyak percobaan. Coba lagi pukul HH.MM."* (jam lokal), kotak aktif
  kembali otomatis saat waktunya lewat.
- Teks bantuan: *"Lupa PIN? Hubungi admin."*

**Jawaban:** setuju


### C5. Portal dirancang untuk ponsel (permintaan tambahan)
Catatan Anda saat menyetujui kuesioner: customer jarang memakai laptop, jadi pengelolaan undangan dilakukan dari
ponsel. Portal dirancang **mulai dari layar 375 px**; layar lebar menyesuaikan.

**Rancangan:**
- **Navigasi tab di bawah layar** (Tamu · Pesan WA · Kehadiran, dengan ikon), mudah dijangkau jempol, memperhitungkan
  area aman iPhone (`safe-area-inset-bottom`). Dari 768 px ke atas, tab pindah ke atas di bawah header.
- **Header ringkas** satu baris: judul (dipotong jika panjang), badge status, menu ⋯ berisi Lihat Undangan dan
  Keluar. Tanggal berakhir di baris kecil di bawahnya.
- **Tab Tamu:**
  - ringkasan kemajuan di atas: *"45 dari 120 tamu sudah dikirim"* dengan bilah kemajuan;
  - filter status kirim berupa **chip** (Semua · Belum dikirim · Sudah dikirim) yang bisa diketuk, pencarian lebar
    penuh, filter RSVP tetap pilihan;
  - kartu tamu dengan tombol **Kirim** besar (tinggi 44 px) di kanan, Salin Link dan ⋯ di sebelahnya;
  - tombol **+ Tambah Tamu** melayang di kanan bawah (di atas navigasi bawah); Import CSV di menu ⋯ bagian atas
    daftar, karena jarang dipakai dari ponsel.
- **Tab Pesan WA:** tombol Simpan/Batalkan menempel di bawah layar saat ada perubahan, pratinjau di bawah editor.
- **Tab Kehadiran:** kartu rekap 2 × 2, daftar berupa kartu (sudah ada), Unduh CSV tetap tersedia.
- **Dialog** (Tambah/Ubah Tamu, Hapus, konfirmasi) di ponsel muncul dari bawah selebar layar (*bottom sheet*), tombol
  utama di bawah dan mudah dijangkau.
- **Ukuran sentuh** minimal 44 px untuk semua tombol di portal; **ukuran huruf kolom isian 16 px** di ponsel agar
  iPhone tidak memperbesar halaman saat kolom diketuk (berlaku juga di admin, di layar ≥ 640 px tetap 14 px).
- Perubahan pada komponen bersama (`GuestManager`, `RsvpManager`, `WaMessageEditor`, `Dialog`, isian) juga
  memperbaiki tampilan admin di ponsel, tanpa mengubah tampilan admin di laptop.
- Dicek di browser pada 375 px (dan 360 px untuk Android kecil) sebelum dianggap selesai, serta di desktop.

**Jawaban:** permintaan Anda (10 Desember 2026)


---

## D. Sisi Admin

### D1. "Buat PIN Baru"
**Rekomendasi:**
- Tombol di kartu "Halaman kelola customer", tampil jika link kelola sudah ada, di status apa pun (DRAF setelah
  pernah aktif, AKTIF, NONAKTIF, BERAKHIR).
- Dialog konfirmasi: *"PIN lama tidak bisa dipakai lagi dan customer akan keluar dari semua perangkat. Kirimkan PIN
  baru ke customer."*
- Setelah berhasil, PIN baru langsung **ditampilkan** (tidak disembunyikan) dan "Salin pesan untuk customer" memakai
  PIN baru. Penguncian undangan itu ikut dihapus (B2).
- Tidak ada tombol "ganti link kelola"; link tetap sama (aturan 1).

**Jawaban:** setuju


### D2. `updated_at` undangan ikut berubah
`updated_at` dipakai sebagai versi simpan Konten/Pengaturan (aturan 26 fitur 04). Prisma memperbaruinya otomatis di
setiap `update`. Saat ini `whatsappRepository.saveMessage()` ikut menaikkan `updated_at`; dengan portal, **customer
yang menyimpan pesan WA** akan membuat admin yang sedang mengedit Konten mendapat 409 "Undangan sudah diubah oleh
admin lain", padahal kontennya tidak berubah. Hal yang sama terjadi saat "Buat PIN Baru".

**Rekomendasi:** simpan pesan WA dan buat PIN baru **tidak mengubah** `updated_at` (diisi ulang dengan nilai lamanya
dalam query yang sama), dengan test. Kemungkinan hal ini juga sudah terjadi di admin sejak fitur 10 (simpan Pesan WA
lalu simpan Konten); akan saya periksa dan perbaiki di tahap 11a.

**Jawaban:** setuju


---

## E. Pengujian

### E1. Cakupan test
**Rekomendasi:**
- **Unit test:** tanda tangan cookie (isi benar, diubah, kunci lain, kedaluwarsa), hitung penguncian (periode 15
  menit, kunci, reset), parser PIN.
- **Test integrasi API:**
  - login benar → cookie (path, `httpOnly`), `GET` portal berhasil; tanpa cookie 401;
  - salah 5× → 429 `LOCKED`, PIN benar pun ditolak selama terkunci, terbuka setelah waktu lewat (waktu dipalsukan);
    IP lain tidak terkunci; batas per undangan (jika B3 disetujui);
  - DRAF/NONAKTIF → 403 `PORTAL_CLOSED` tanpa menghitung; BERAKHIR → baca boleh, ubah 403;
  - "Buat PIN Baru" → PIN lama ditolak, cookie lama 401, penguncian hilang, `updated_at` tidak berubah;
  - cookie undangan A dipakai di token B → 401;
  - route portal tamu, RSVP (tanpa DELETE), WhatsApp terpasang dan memakai aturan aktor `customer`;
  - Origin asing ditolak `csrfGuard`.
- **Cek manual oleh saya** (server dev, browser): form PIN (ketik, tempel, salah, terkunci), tetap masuk setelah
  tab ditutup, tiga tab portal di 375 px dan desktop, banner BERAKHIR, Keluar, Buat PIN Baru dari admin lalu portal
  kembali ke form PIN. Login admin tetap oleh Anda di panel browser.
- Dokumen yang diperbarui: spesifikasi 11 v2, model data (`portal_lockouts.last_failed_at`), kode error di
  arsitektur, dan `riwayat-commit.md`.

**Jawaban:** setuju
