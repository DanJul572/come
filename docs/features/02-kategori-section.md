# Fitur 02 — Kategori & Section

> Status: Draf v1 · 7 Desember 2026

## 1. Tujuan
Mendefinisikan **jenis acara** (kategori) beserta **section** dan field form-nya dalam satu tempat di kode. Definisi ini dipakai bersama oleh form admin, validasi backend, dan template. Kategori baru cukup ditambah developer tanpa mengubah fitur lain.

## 2. Ruang Lingkup
**Termasuk:** kontrak definisi kategori, definisi lengkap kategori Pernikahan, pesan WA default per kategori (bisa diedit admin), halaman daftar kategori di dashboard.
**Tidak termasuk:** membuat kategori atau section dari dashboard, section custom bebas.

## 3. User Story
- Sebagai **developer**, saya ingin menambah kategori baru cukup dengan satu folder definisi agar form, validasi, dan template langsung mengikutinya.
- Sebagai **admin**, saya ingin melihat daftar kategori dan mengubah pesan WA default per kategori.
- Sebagai **admin**, saya ingin form undangan otomatis menampilkan section sesuai kategorinya.

## 4. Kontrak Definisi Kategori

Ditulis di `packages/shared/src/categories/types.ts`:

```ts
interface SectionDefinition<TData> {
  key: string;                 // contoh "mempelai"
  label: string;               // contoh "Mempelai"
  description?: string;        // keterangan singkat untuk admin
  required: boolean;           // true = tidak bisa dinonaktifkan (contoh: cover)
  defaultEnabled: boolean;
  draftSchema: ZodType<TData>; // validasi longgar saat simpan draf
  schema: ZodType<TData>;      // validasi lengkap saat aktivasi
  defaultData: TData;
}

interface CategoryDefinition {
  code: string;                // contoh "pernikahan"
  label: string;               // contoh "Pernikahan"
  sections: SectionDefinition<any>[];
  styles: { code: string; label: string }[];  // gaya template, fitur 18
  defaultWaMessage: string;
  demoContent: Content;        // isi awal undangan demo
  getTitle(content): string;           // contoh "Budi & Ani"
  getEventDate(content): string|null;  // tanggal utama (YYYY-MM-DD)
  getOgDescription(content): string;   // deskripsi preview link
  getOgImage(content): Image|null;     // gambar preview link
}
```

> **Catatan implementasi (v1.0, 8 Desember 2026):** kontrak di kode menambahkan `validateContent?(content, mode)` untuk aturan lintas section (contoh: countdown ↔ acara), memakai tipe kuat (`defineCategory`, `ContentOf`) alih-alih `any`, dan membuat `draftSchema`/`schema` dari satu fungsi `build(mode)`. Lihat commit `2f77928` di [`docs/riwayat-commit.md`](../riwayat-commit.md).

### Menambah kategori baru (developer)
1. Buat folder `packages/shared/src/categories/<kode>/` berisi `sections.ts`, `styles.ts` (daftar gaya template, [18](18-katalog-gaya.md) aturan 1), `defaults.ts`, `summary.ts`, `index.ts`.
2. Daftarkan di `packages/shared/src/categories/index.ts`.
3. Buat form section di `apps/web/src/features/invitation/forms/<kode>/` (lihat [04-undangan.md](04-undangan.md)).
4. Buat minimal satu template di `apps/web/src/templates/<kode>/` (lihat [03-template.md](03-template.md)).
5. Jalankan API. Sinkronisasi otomatis membuat `category_settings` dan undangan demo.

## 5. Definisi Kategori Pernikahan

Tipe bersama: `Image = { mediaId: string, url: string }`.

| # | Key | Label | Wajib aktif | Default aktif |
|---|---|---|---|---|
| 1 | `cover` | Cover | ✔ | ✔ |
| 2 | `pembuka` | Pembuka / Ayat / Kutipan | | ✔ |
| 3 | `mempelai` | Mempelai | ✔ | ✔ |
| 4 | `acara` | Acara | | ✔ |
| 5 | `countdown` | Countdown | | ✔ |
| 6 | `galeri` | Galeri | | ✔ |
| 7 | `video` | Video | | |
| 8 | `love_story` | Love Story | | |
| 9 | `rsvp` | RSVP | | ✔ |
| 13 | `ucapan` | Ucapan & Doa *(fitur 17)* | | ✔ |
| 10 | `amplop` | Amplop Digital | | ✔ |
| 11 | `live_streaming` | Live Streaming | | |
| 12 | `penutup` | Penutup | | ✔ |

> Nomor di tabel hanyalah urutan form admin. **Urutan tampil di undangan ditentukan oleh template.**

### 5.1 Field per Section
Tanda `*` = wajib diisi saat aktivasi (jika section aktif).

**cover**
| Field | Tipe | Aturan |
|---|---|---|
| foto | Image | opsional |
| tanggalUtama* | date | tanggal yang tampil di cover dan dipakai untuk `{tanggal_acara}` |
| teksPengantar | string ≤ 50 | default "The Wedding of" |

Cover juga otomatis menampilkan nama panggilan kedua mempelai, sapaan tamu ("Kepada Yth. …"), dan tombol "Buka Undangan".

**pembuka**
| Field | Tipe | Aturan |
|---|---|---|
| salam | string ≤ 200 | contoh "Assalamu'alaikum Warahmatullahi Wabarakatuh" |
| kutipan* | text ≤ 1000 | ayat, doa, atau kutipan |
| sumberKutipan | string ≤ 100 | contoh "QS. Ar-Rum: 21" |

**mempelai** — berisi dua objek, `pria` dan `wanita`, dengan field yang sama:
| Field | Tipe | Aturan |
|---|---|---|
| namaLengkap* | string ≤ 100 | |
| namaPanggilan* | string ≤ 30 | dipakai untuk judul, contoh "Budi & Ani" |
| foto | Image | opsional (untuk customer yang tidak ingin menampilkan foto) |
| keteranganAnak | string ≤ 100 | contoh "Putra pertama dari" |
| namaAyah | string ≤ 100 | |
| namaIbu | string ≤ 100 | |
| instagram | string ≤ 30 | username tanpa `@` |

**acara** — `items`: 1–5 item, bisa diurutkan
| Field | Tipe | Aturan |
|---|---|---|
| namaAcara* | string ≤ 50 | contoh "Akad Nikah", "Resepsi" |
| tanggal* | date | |
| jamMulai* | time (HH:mm) | |
| jamSelesai | time (HH:mm) | kosong = tampil "Selesai" |
| zonaWaktu* | enum WIB/WITA/WIT | default WIB |
| namaTempat* | string ≤ 100 | |
| alamat* | text ≤ 300 | |
| linkMaps | url | harus link Google Maps (`maps.app.goo.gl`, `goo.gl/maps`, `google.com/maps`) |

**countdown** — tidak punya field. Target hitung mundur adalah **item acara pertama** (tanggal + jamMulai + zonaWaktu). Countdown hanya boleh aktif jika section acara aktif dan punya minimal satu item.

**galeri**
| Field | Tipe | Aturan |
|---|---|---|
| foto* | Image[] | 1–10 foto, bisa diurutkan |

**video**
| Field | Tipe | Aturan |
|---|---|---|
| urlYoutube* | url | `youtube.com/watch?v=`, `youtu.be/`, atau `youtube.com/shorts/` |

**love_story** — `items`: 1–10 item, bisa diurutkan
| Field | Tipe | Aturan |
|---|---|---|
| judul* | string ≤ 50 | contoh "Pertama Bertemu" |
| waktu | string ≤ 30 | teks bebas, contoh "Maret 2020" |
| cerita* | text ≤ 1000 | |
| foto | Image | opsional |

**rsvp**
| Field | Tipe | Aturan |
|---|---|---|
| teksPengantar | text ≤ 300 | contoh "Mohon konfirmasi kehadiran Anda" |

Batas waktu dan maksimal jumlah orang diatur di pengaturan undangan (lihat [09-rsvp.md](09-rsvp.md)).

**ucapan** *(fitur 17)*
| Field | Tipe | Aturan |
|---|---|---|
| teksPengantar | text ≤ 300 | contoh "Kirimkan doa dan ucapan terbaik untuk kami." |

Ucapan tamu disimpan di tabel `wishes`, bukan di `content` (lihat [17-ucapan.md](17-ucapan.md)). Form ditambahkan di bawah `rsvp` di form Konten; nomor 13 karena section ditambahkan belakangan.

**amplop**
| Field | Tipe | Aturan |
|---|---|---|
| teksPengantar | text ≤ 300 | |
| rekening | item[] 0–5 | `{ jenis: BANK\|EWALLET, namaBank* ≤ 30, nomor* ≤ 30, atasNama* ≤ 100 }` |
| qris | Image | opsional |
| alamatKado | object, opsional | `{ penerima* ≤ 100, alamat* ≤ 300, telepon ≤ 20 }` |

Aturan aktivasi: minimal satu dari `rekening`, `qris`, atau `alamatKado` harus terisi.

**live_streaming** — `items`: 1–3 item
| Field | Tipe | Aturan |
|---|---|---|
| platform* | enum YOUTUBE/INSTAGRAM/ZOOM/LAINNYA | |
| url* | url | |
| keterangan | string ≤ 100 | contoh "Akad, 08.00 WIB" |

**penutup**
| Field | Tipe | Aturan |
|---|---|---|
| teks* | text ≤ 1000 | |
| salamPenutup | string ≤ 200 | |
| yangMengundang | text ≤ 300 | contoh "Kami yang berbahagia, Keluarga Besar …" |

### 5.2 Ringkasan dari Konten
| Fungsi | Hasil |
|---|---|
| `getTitle` | `"<namaPanggilan pria> & <namaPanggilan wanita>"` |
| `getEventDate` | `cover.tanggalUtama` |
| `getOgDescription` | contoh "Sabtu, 12 Desember 2026 · Kami mengundang Anda…" |
| `getOgImage` | `cover.foto`; jika kosong, memakai gambar default template |

### 5.3 Pesan WA Default Pernikahan
```
Assalamu'alaikum Warahmatullahi Wabarakatuh

Kepada Yth. {nama_tamu}

Tanpa mengurangi rasa hormat, kami mengundang Bapak/Ibu/Saudara/i untuk hadir di acara pernikahan kami, {judul_acara}, pada {tanggal_acara}.

Info lengkap acara:
{link_undangan}

Merupakan suatu kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.

Terima kasih.
```

## 6. Aturan Bisnis
1. Section dengan `required: true` tidak bisa dinonaktifkan.
2. **Simpan draf** memakai `draftSchema`: hanya tipe dan panjang maksimal yang dicek; field wajib boleh kosong.
3. **Aktivasi** memakai `schema` lengkap, tetapi hanya untuk section yang aktif.
4. Pesan WA default per kategori bisa diubah admin. Perubahan ini **tidak** mengubah undangan yang sudah punya pesan versi customer.
5. Kode kategori tidak boleh berubah setelah dipakai, karena tersimpan di data undangan.

## 7. Struktur Data
Tabel `category_settings`. Definisi kategori ada di kode. Lihat [02-model-data.md](../02-model-data.md#23-category_settings).

## 8. API

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/api/admin/categories` | daftar kategori: `{ code, label, sectionCount, templateCount, demoInvitationId }` |
| GET | `/api/admin/categories/:code` | detail + daftar section + `defaultWaMessage` |
| PUT | `/api/admin/categories/:code/wa-message` | `{ defaultWaMessage }`: tidak boleh kosong, maksimal 1000 karakter, wajib berisi `{link_undangan}`, baris baru `\r\n` dinormalisasi menjadi `\n` (sama dengan aturan pesan di [10-whatsapp.md](10-whatsapp.md) aturan 4) |

## 9. Halaman / UI
- **`/admin/kategori`**: tabel kategori (nama, jumlah section, jumlah template), dengan tombol "Edit Demo" dan "Pesan WA Default".
- **`/admin/kategori/[code]`**: daftar section (hanya baca) dan form pesan WA default dengan daftar variabel yang bisa dipakai.

## 10. Struktur Kode
```
packages/shared/src/categories/
├── types.ts  index.ts
└── pernikahan/ sections.ts  defaults.ts  summary.ts  index.ts

apps/api/src/features/category/
├── category.routes.ts  category.controller.ts  category.service.ts
├── category.repository.ts  category.sync.ts (sinkronisasi saat start)  index.ts

apps/web/src/features/category/
├── api/  queries/  components/ (CategoryTable, WaMessageForm)  index.ts
```

## 11. Kriteria Penerimaan
- [ ] Kategori Pernikahan muncul di dashboard dengan 13 section (12 + `ucapan` dari fitur 17).
- [ ] Section Cover dan Mempelai tidak bisa dinonaktifkan.
- [ ] Draf bisa disimpan walaupun field wajib masih kosong.
- [ ] Aktivasi gagal dan menunjukkan field yang kurang jika section aktif belum lengkap.
- [ ] Countdown tidak bisa diaktifkan jika acara nonaktif atau belum punya item.
- [ ] Admin bisa mengubah pesan WA default dan perubahan langsung berlaku untuk undangan yang belum punya pesan sendiri.
- [ ] Menambah kategori dummy di kode (uji coba) otomatis membuat `category_settings` dan undangan demo saat API dijalankan.

## 12. Pertanyaan Terbuka
- ~~`getOgImage`: jika cover tidak punya foto, apakah memakai foto mempelai atau gambar default template?~~ Diputuskan saat implementasi: memakai gambar default template (`getOgImage` mengembalikan `null`).
