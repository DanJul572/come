# Dokumentasi Teknis

Folder ini menjelaskan **kode** aplikasi: isi setiap file, alasan setiap bagian ditulis seperti itu, dan riwayat perbaikannya. Kebutuhan bisnis (apa yang dibangun) ada di [`docs/features/`](../features/). Folder ini menjelaskan **bagaimana** dan **kenapa** kode dibuat seperti itu.

Dokumen ini ditujukan untuk developer baru. Baca berurutan:

1. [`00-fondasi`](00-fondasi/): monorepo, konfigurasi, error handling, session, HTTP client. Dipakai oleh semua fitur.
2. Dokumen fitur sesuai nomor di [`docs/00-overview.md`](../00-overview.md), mulai dari [`01-auth-admin`](01-auth-admin/).

## Daftar Dokumen

| Folder | Versi terbaru | Isi |
|---|---|---|
| [00-fondasi](00-fondasi/) | [v1.3](00-fondasi/v1.3.md) | Monorepo, konfigurasi, infrastruktur API & web, Docker, layout admin |
| [01-auth-admin](01-auth-admin/) | [v1.2](01-auth-admin/v1.2.md) | Login, logout, sesi, ganti password, CLI admin |
| [02-kategori-section](02-kategori-section/) | [v1.1](02-kategori-section/v1.1.md) | Definisi kategori & section, validasi konten, pesan WA default |
| [03-template](03-template/) | [v1.0](03-template/v1.0.md) | Registry & harga template, renderer undangan (`_core`), template Elegan 01, halaman demo |

## Aturan Bahasa

- **Penjelasan** ditulis dalam bahasa Indonesia.
- **Kode** ditulis dalam bahasa Inggris: nama variabel, fungsi, file, dan komentar di dalam kode.
- **Teks yang dilihat pengguna** (pesan error, label tombol) ditulis dalam bahasa Indonesia, karena aplikasinya berbahasa Indonesia.

## Aturan Versi

Setiap fitur punya satu folder, dan **setiap versi adalah satu file**:

```
docs/teknis/01-auth-admin/
├── v1.0.md      ← rilis awal
├── v1.1.md      ← perbaikan bug / perubahan kecil
└── v2.0.md      ← perubahan besar (desain ulang)
```

| Jenis perubahan | Nomor versi | Contoh |
|---|---|---|
| Rilis awal fitur | `v1.0` | Fitur pertama kali dibuat |
| Perbaikan bug, perubahan kecil yang tidak mengubah cara kerja utama | naik angka kedua: `v1.0` → `v1.1` | Pesan error salah, validasi kurang, celah keamanan kecil |
| Perubahan besar pada cara kerja atau struktur | naik angka pertama: `v1.x` → `v2.0` | Mengganti session cookie dengan JWT |

Aturannya:

1. **Versi baru adalah salinan lengkap** dari versi sebelumnya, ditambah perubahannya. Developer cukup membaca **versi terakhir** untuk memahami kode saat ini.
2. **Versi lama tidak pernah diedit.** Versi lama adalah arsip yang menunjukkan kondisi kode pada saat itu.
3. Setiap versi diawali bagian **Changelog** yang mencatat semua perubahan sejak versi pertama, dengan yang terbaru di atas.
4. Kode di dalam dokumen harus **sama persis** dengan kode di repository pada versi itu.
5. Satu perubahan kode boleh menghasilkan versi baru di beberapa folder sekaligus jika memengaruhi beberapa fitur (misalnya `00-fondasi/v1.1` dan `01-auth-admin/v1.1`).
6. Perbarui tabel "Daftar Dokumen" di atas setiap kali ada versi baru.

## Format Entri Changelog

Rilis awal (v1.0) cukup ditulis satu baris. Mulai v1.1, setiap perubahan ditulis dengan format berikut:

````markdown
### v1.1 — 2027-01-15

#### [BUG] Login gagal untuk email berhuruf kapital
- **Gejala:** admin dengan email `Budi@Mail.com` tidak bisa login.
- **Penyebab:** email tidak diubah ke huruf kecil sebelum dicari di database.
- **File:** `packages/shared/src/schemas/auth.ts`
- **Sebelum:**
  ```ts
  export const emailField = z.string().pipe(z.email());
  ```
- **Sesudah:**
  ```ts
  export const emailField = z.string().trim().toLowerCase().pipe(z.email());
  ```
- **Alasan perbaikan:** email tidak peka huruf besar/kecil (aturan bisnis §5.1), jadi harus dinormalisasi sebelum validasi dan pencarian.
- **Test yang ditambahkan:** `auth.test.ts` → "accepts the email in any case and with surrounding spaces".
````

Label jenis perubahan:

| Label | Arti |
|---|---|
| `[FEATURE]` | Penambahan kemampuan baru pada fitur/fondasi yang sudah ada |
| `[BUG]` | Perbaikan perilaku yang salah |
| `[SECURITY]` | Perbaikan celah keamanan |
| `[CHANGE]` | Perubahan perilaku yang disengaja (aturan bisnis berubah) |
| `[REFACTOR]` | Perubahan struktur kode tanpa mengubah perilaku |
| `[DOCS]` | Perbaikan isi dokumen saja, kode tidak berubah |
