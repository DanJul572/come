# Model Data

> Status: Draf v5 · 11 Desember 2026 (tabel `invitations` diperbarui untuk fitur 04, tabel `media` untuk fitur 05, tabel `payments` untuk fitur 12; kolom `updated_via`/`uploaded_via` untuk fitur 15; kolom `source`, metode `ONLINE`, `payments.order_id`, dan tabel `orders` untuk fitur 16; tabel `wishes` dan section `ucapan` untuk fitur 17)
> Nama tabel dan kolom memakai `snake_case` di database (Prisma memetakannya ke `camelCase` di kode).
> Semua tabel punya `created_at` dan `updated_at`, kecuali disebutkan lain.

## 1. Diagram Relasi

```
admins ──< sessions (store express-session)

category_settings  (1 baris per kategori, kategori didefinisikan di kode)
templates          (1 baris per template, metadata di kode, harga di database)

music ──< invitations >── templates
              │
              ├──< guests ──○ rsvps      (1 tamu terdaftar maksimal 1 RSVP)
              ├──< rsvps                 (termasuk RSVP dari tamu tidak terdaftar)
              ├──< wishes                (ucapan tamu, fitur 17; guests ──○ wishes: 1 tamu terdaftar maksimal 1 ucapan)
              ├──< payments ──○ media     (foto bukti opsional)
              │       └──○ orders         (pembayaran online, fitur 16)
              ├──○ orders >── templates   (pesanan online yang sudah lunas, fitur 16)
              ├──< media
              └──< portal_lockouts

──<  satu-ke-banyak      ──○  opsional
```

## 2. Tabel

### 2.1 `admins`

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | uuid PK | |
| name | varchar(100) | |
| email | varchar(150) unik | disimpan huruf kecil |
| password_hash | varchar | bcrypt |
| is_active | boolean, default true | diatur developer lewat CLI |
| last_login_at | timestamptz null | |

### 2.2 `sessions`
Tabel bawaan store session PostgreSQL (`sid`, `sess` jsonb, `expire`). Data session berisi `adminId` dan `passwordChangedAt`.

### 2.3 `category_settings`

| Kolom | Tipe | Keterangan |
|---|---|---|
| category_code | varchar PK | contoh `pernikahan`, harus ada di registry kode |
| default_wa_message | text | pesan WA default untuk kategori ini |
| updated_by | uuid FK → admins, null | |

### 2.4 `templates`

| Kolom | Tipe | Keterangan |
|---|---|---|
| slug | varchar PK | sama dengan slug di registry kode, contoh `elegan-01` |
| category_code | varchar | dari registry |
| name | varchar | dari registry, disinkronkan |
| price | integer, default 0 | rupiah, diatur admin |
| is_active | boolean, default false | apakah template bisa dipilih untuk undangan baru |
| is_available | boolean, default true | `false` jika template sudah dihapus dari kode |
| is_featured | boolean, default false | tampil di halaman utama, maksimal 8 ([18](features/18-katalog-gaya.md) aturan 6–9); `CHECK (NOT is_featured OR is_available)` |

### 2.5 `invitations`

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | uuid PK | |
| is_demo | boolean, default false | maksimal satu demo per kategori (indeks unik parsial `(category_code) WHERE is_demo`) |
| category_code | varchar | |
| template_slug | varchar FK → templates, null | wajib untuk non-demo; demo: null (template dipilih dari URL) |
| slug | varchar unik, null | wajib untuk non-demo; demo: null |
| title | varchar | dihitung dari konten (`getTitle`), contoh "Budi & Ani" |
| event_date | date null | dihitung dari konten (`getEventDate`) |
| content | jsonb | konten semua section, lihat §3 |
| status | enum `DRAFT`, `ACTIVE`, `INACTIVE` | status tersimpan; demo selalu `DRAFT` (tidak bermakna) |
| ends_at | timestamptz null | tanggal berakhir (23:59:59 WIB); wajib sebelum aktivasi |
| activated_at | timestamptz null | pertama kali diaktifkan |
| rsvp_deadline | timestamptz null | batas RSVP (23:59:59 WIB), opsional |
| rsvp_max_pax | smallint, default 2 | maksimal jumlah orang per RSVP (1–20) |
| music_id | uuid FK → music, null | `RESTRICT`: musik yang dirujuk tidak bisa dihapus ([06](features/06-musik.md) aturan 3) |
| music_enabled | boolean, default false | |
| wa_message | text null | pesan WA versi customer; null berarti memakai default kategori. Menyimpan pesan yang sama persis dengan default juga menyimpan null ([10](features/10-whatsapp.md) aturan 6) |
| customer_name | varchar(100) null | pemesan |
| customer_phone | varchar(20) null | pemesan, sudah dinormalisasi |
| preview_token | varchar(32) unik, null | dibuat saat undangan dibuat; demo: null |
| portal_token | varchar(32) unik, null | dibuat saat aktivasi pertama; untuk undangan online dibuat saat lunas ([16](features/16-pemesanan-online.md)) |
| portal_pin_encrypted | varchar null | PIN dienkripsi (AES-256-GCM, kunci `APP_KEY`) agar admin bisa melihatnya |
| portal_pin_version | integer, default 1 | naik setiap PIN dibuat ulang; membatalkan session portal lama |
| created_by / updated_by | uuid FK → admins | null jika dibuat/diubah customer |
| source *(fitur 16)* | enum `ADMIN`, `ONLINE`, default `ADMIN` | jalur pemesanan |
| updated_via *(fitur 15)* | enum `edit_channel` (`ADMIN`, `PORTAL`), default `ADMIN` | siapa yang terakhir menyimpan konten/pengaturan |

**Aturan database** (CHECK constraint di migrasi):
- Undangan bukan demo wajib punya `slug`, `template_slug`, dan `preview_token`: `is_demo OR (slug IS NOT NULL AND template_slug IS NOT NULL AND preview_token IS NOT NULL)`.
- Undangan berstatus `ACTIVE` wajib punya `ends_at`.
- `rsvp_max_pax` antara 1 dan 20.

`updated_at` juga dipakai untuk mendeteksi perubahan bersamaan: form mengirim `updatedAt` yang terakhir diketahuinya, dan simpan ditolak jika berbeda ([04](features/04-undangan.md) aturan 26). Karena itu, menyimpan `wa_message` dan membuat PIN portal baru **tidak** mengubah `updated_at` ([11](features/11-portal-customer.md) aturan 13).

**Status efektif** (dihitung, tidak disimpan) — `getEffectiveStatus(invitation, now)`:

```
status = DRAFT                                    → DRAF
status = INACTIVE                                 → NONAKTIF
status = ACTIVE dan now > ends_at                 → BERAKHIR
status = ACTIVE dan now <= ends_at                → AKTIF
```

### 2.6 `media`

Gambar yang diunggah admin ([fitur 05](features/05-media.md)). Baris tidak pernah diubah setelah dibuat, jadi tidak ada `updated_at`.

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | uuid PK | juga nama file, contoh `<id>.webp` |
| invitation_id | uuid FK → invitations (hapus berantai) | wajib, termasuk undangan demo dan bukti bayar |
| path | varchar(100) | relatif terhadap folder upload, contoh `2026/12/<id>.webp`. URL = `/uploads/<path>` |
| og_path | varchar(100) null | versi JPEG 1200×630 untuk preview link; hanya untuk foto cover |
| width / height | integer | ukuran versi WebP |
| size_bytes | integer | ukuran file WebP |
| uploaded_by | uuid FK → admins, null | `SET NULL` jika admin dihapus; null untuk upload customer |
| uploaded_via *(fitur 15)* | enum `edit_channel` (`ADMIN`, `PORTAL`), default `ADMIN` | upload dari portal dibatasi 100 media per undangan |
| created_at | timestamptz | dipakai pembersihan yatim (umur > 24 jam) |

Index: `invitation_id`, `created_at`.

### 2.7 `music`

Koleksi musik latar ([fitur 06](features/06-musik.md)).

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | uuid PK | |
| title | varchar(150) | tidak harus unik |
| url | varchar(500) | link file audio (https), tidak harus unik |
| is_active | boolean, default true | nonaktif = tidak muncul di pilihan baru |
| created_at / updated_at | timestamptz | |

Dirujuk oleh `invitations.music_id` (index `invitations.music_id`, `ON DELETE RESTRICT`).

### 2.8 `guests`

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | uuid PK | |
| invitation_id | uuid FK → invitations (hapus berantai) | |
| name | varchar(100) | |
| phone | varchar(20) | sudah dinormalisasi, contoh `6281234567890` |
| code | varchar(8) | kode link personal, 6 karakter, unik per undangan (panjang kolom memberi cadangan) |
| sent_at | timestamptz null | terisi saat ditandai "sudah dikirim"; dikosongkan saat nomor diubah |
| source | enum `ADMIN`, `CUSTOMER`, `CSV_ADMIN`, `CSV_CUSTOMER` | asal data |
| created_at | timestamptz | urutan daftar (terbaru di atas) |
| updated_at | timestamptz | |

Indeks unik: `(invitation_id, phone)` dan `(invitation_id, code)`. Indeks `(invitation_id, created_at)` untuk daftar. Batas 1.000 tamu per undangan dijaga service dengan mengunci baris undangan ([08](features/08-tamu.md) aturan 6).

### 2.9 `rsvps`

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | uuid PK | |
| invitation_id | uuid FK → invitations (hapus berantai) | |
| guest_id | uuid FK → guests, null, **unik** | null = tamu tidak terdaftar; jika tamu dihapus → di-set null |
| name | varchar(100) | nama tamu terdaftar ikut diperbarui saat nama tamu diubah ([09](features/09-rsvp.md) aturan 10) |
| attendance | enum `HADIR`, `TIDAK_HADIR`, `RAGU` | |
| pax | smallint | `TIDAK_HADIR` = 0, lainnya 1–20 (CHECK) |
| responded_at | timestamptz | waktu kirim/perbarui terakhir oleh tamu; "waktu respons" di daftar & CSV |
| created_at | timestamptz | |
| updated_at | timestamptz | |

Indeks `(invitation_id, responded_at)` untuk daftar (jawaban terbaru di atas). RSVP tamu terdaftar disimpan dengan upsert pada indeks unik `guest_id`.

### 2.10 `payments`

Catatan pembayaran di luar aplikasi yang dicatat admin ([fitur 12](features/12-pembayaran.md)), dan pembayaran online yang dicatat otomatis ([fitur 16](features/16-pemesanan-online.md)).

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | uuid PK | |
| invitation_id | uuid FK → invitations (hapus berantai) | indeks |
| amount | integer | rupiah; CHECK `amount > 0 AND amount <= 100000000` |
| paid_at | date | 2020-01-01 s.d. hari ini (WIB), dicek di API; indeks (pendapatan per bulan) |
| method | enum `payment_method`: `TRANSFER`, `TUNAI`, `LAINNYA`, `ONLINE` *(fitur 16)* | `ONLINE` hanya dibuat sistem dan tidak bisa diubah/dihapus admin |
| order_id *(fitur 16)* | uuid FK → orders, null, unik | terisi untuk pembayaran online |
| note | varchar(500) null | |
| proof_media_id | uuid FK → media, null, `ON DELETE NO ACTION` | media milik undangan yang sama; dihitung sebagai rujukan oleh pembersihan yatim, sehingga database menolak penghapusan media yang masih dirujuk |
| created_by | uuid FK → admins, null (`ON DELETE SET NULL`) | |
| updated_by | uuid FK → admins, null (`ON DELETE SET NULL`) | |

Mengubah pembayaran tidak mengubah `invitations.updated_at`.

### 2.11 `portal_lockouts`

| Kolom | Tipe | Keterangan |
|---|---|---|
| invitation_id | uuid FK | PK gabungan dengan ip |
| ip | varchar(45) | PK gabungan |
| failed_count | smallint | kesalahan beruntun; dimulai dari 0 jika `last_failed_at` lebih dari 15 menit lalu (per IP) atau 1 jam lalu (`*`) |
| last_failed_at | timestamptz | waktu kesalahan terakhir |
| locked_until | timestamptz null | |

`ip` berisi IPv4 apa adanya atau IPv6 yang dikelompokkan per /56. Baris `ip = '*'` adalah batas per undangan untuk semua IP ([fitur 11](features/11-portal-customer.md) aturan 3–4). PIN benar menghapus baris IP itu; "Buat PIN Baru" menghapus semua baris undangan itu. Baris tanpa kesalahan lebih dari 1 hari dihapus sesekali saat login.

### 2.12 `orders` *(fitur 16)*

Pesanan online lewat Midtrans ([fitur 16](features/16-pemesanan-online.md)). Undangan baru dibuat setelah pesanan lunas.

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | uuid PK | |
| code | varchar(32) unik | `DATENGIN-YYYYMMDD-XXXXXX`, dipakai sebagai `order_id` Midtrans |
| token | varchar(32) unik | token halaman `/pesanan/<token>` |
| template_slug | varchar FK → templates | |
| amount | integer, check > 0 | harga template saat checkout (rupiah) |
| customer_name | varchar(100) | |
| customer_phone | varchar(20) | dinormalisasi |
| customer_email | varchar(150) null | |
| status | enum `order_status`: `PENDING`, `PAID`, `EXPIRED`, `FAILED`, `CANCELLED`, `REFUNDED` | indeks |
| payment_type | varchar(30) null | dari Midtrans, contoh `qris`, `bank_transfer` |
| gateway_transaction_id | varchar(64) null | `transaction_id` Midtrans |
| snap_token | varchar(64) null | |
| expires_at | timestamptz | batas bayar (24 jam) |
| paid_at | timestamptz null | |
| invitation_id | uuid FK → invitations, null, unik, `ON DELETE SET NULL` | terisi saat lunas |
| created_at, updated_at | timestamptz | indeks `created_at` |
| last_notification | jsonb null | notifikasi terakhir dari gateway, untuk penelusuran |

### 2.13 `wishes` *(fitur 17)*

Ucapan & doa dari tamu ([fitur 17](features/17-ucapan.md)).

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | uuid PK | |
| invitation_id | uuid FK → invitations (hapus berantai) | |
| guest_id | uuid FK → guests, null, **unik** | null = tamu tidak terdaftar; jika tamu dihapus → di-set null |
| name | varchar(100) | nama tamu terdaftar ikut diperbarui saat nama tamu diubah ([17](features/17-ucapan.md) aturan 20) |
| message | varchar(500) | teks biasa yang sudah dirapikan (aturan 4); CHECK panjang 1–500 |
| is_hidden | boolean, default false | disembunyikan customer/admin; tetap tersembunyi saat tamu memperbaruinya |
| sent_at | timestamptz | waktu kirim/perbarui terakhir oleh tamu; dasar urutan dan kursor |
| created_at | timestamptz | |
| updated_at | timestamptz | |

Indeks `(invitation_id, is_hidden, sent_at DESC, id DESC)` untuk daftar di undangan (kursor) dan `(invitation_id, sent_at DESC, id DESC)` untuk daftar portal/admin. Ucapan tamu terdaftar disimpan dengan upsert pada indeks unik `guest_id`.

## 3. Struktur Kolom `content` (jsonb)

Bentuknya sama untuk semua kategori. Daftar section dan field-nya ditentukan oleh definisi kategori di `packages/shared`.

```jsonc
{
  "cover":    { "enabled": true,  "data": { "foto": { "mediaId": "…", "url": "/uploads/…" }, "tanggalUtama": "2026-12-12" } },
  "mempelai": { "enabled": true,  "data": { "pria": { … }, "wanita": { … } } },
  "acara":    { "enabled": true,  "data": { "items": [ { … }, { … } ] } },
  "video":    { "enabled": false, "data": { "urlYoutube": "" } }
  // … satu entri untuk setiap section kategori
}
```

- Setiap section kategori **selalu ada** di `content` (diisi dari `defaults.ts` saat undangan dibuat), meskipun nonaktif.
- Data section yang nonaktif tetap disimpan, jadi ketika diaktifkan kembali, isinya tidak hilang.
- Section baru ditambahkan ke undangan lama lewat migrasi data yang idempoten, karena `validateContent` menolak konten yang tidak lengkap. Contoh: section `ucapan` (fitur 17) ditambahkan nonaktif ke undangan dengan `status` `ACTIVE`/`INACTIVE` (termasuk yang efektifnya BERAKHIR) dan aktif ke `DRAFT` serta demo.
- Gambar disimpan sebagai `{ mediaId, url }`. Saat konten disimpan, API memastikan setiap `mediaId` milik undangan itu dan menulis ulang `url` dari tabel `media` ([fitur 05](features/05-media.md) aturan 12).
- Field per section untuk kategori Pernikahan: lihat [features/02-kategori-section.md](features/02-kategori-section.md).
