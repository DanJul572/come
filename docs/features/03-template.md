# Fitur 03 — Template

> Status: Draf v1 · 7 Desember 2026

## 1. Tujuan
Menyediakan **struktur kode baku** agar developer bisa membuat template baru dengan cepat. Template cukup berisi tampilan, sedangkan logika (toggle section, nama tamu, musik, RSVP, countdown) ditangani oleh inti (`_core`). Admin mengatur harga dan ketersediaan template dari dashboard.

## 2. Ruang Lingkup
**Termasuk:** struktur folder template, kontrak manifest dan komponen section, registry, renderer inti, sinkronisasi ke database, harga per template, halaman daftar template di dashboard, link demo.
**Tidak termasuk:** pembuat template visual (builder) di dashboard, kustomisasi warna/font oleh customer.

## 3. User Story
- Sebagai **developer**, saya ingin menyalin template yang ada lalu cukup mengubah tampilan per section, agar template baru cepat jadi.
- Sebagai **admin**, saya ingin mengatur harga setiap template dan memilih template mana yang bisa dipakai untuk undangan baru.
- Sebagai **admin**, saya ingin menyalin link demo setiap template untuk dikirim ke customer.

## 4. Struktur Template

```
packages/shared/src/templates/registry.ts      # metadata semua template (dipakai web & api)

apps/web/src/templates/
├── _core/
│   ├── types.ts                 # SectionProps, TemplateModule, ViewContext
│   ├── registry.ts              # slug → import() modul template
│   ├── InvitationRenderer.tsx   # merender section sesuai urutan & toggle
│   ├── CoverGate.tsx            # kunci scroll sampai "Buka Undangan" ditekan
│   ├── MusicPlayer.tsx          # tombol putar/jeda musik
│   ├── hooks/
│   │   ├── useCountdown.ts
│   │   ├── useRsvpForm.ts       # isi ulang, kirim RSVP (atau simulasi di demo/preview), canEdit, submitLabel
│   │   └── useCopyToClipboard.ts
│   └── components/              # komponen tanpa gaya yang bisa dipakai template
│       ├── GuestGreeting.tsx    # "Kepada Yth. …"
│       ├── EventDateTime.tsx
│       ├── MapsButton.tsx
│       ├── YoutubeEmbed.tsx
│       ├── RsvpHoneypot.tsx     # field jebakan spam, wajib dipasang di form RSVP (fitur 09 aturan 7)
│       └── ...
└── pernikahan/
    └── elegan-01/
        ├── index.ts             # export TemplateModule
        ├── theme.css            # variabel warna, font, ornamen (scoped)
        ├── Layout.tsx           # pembungkus halaman (background, ornamen)
        ├── sections/
        │   ├── Cover.tsx
        │   ├── Pembuka.tsx
        │   ├── Mempelai.tsx
        │   ├── Acara.tsx
        │   ├── Countdown.tsx
        │   ├── Galeri.tsx
        │   ├── Video.tsx
        │   ├── LoveStory.tsx
        │   ├── Rsvp.tsx
        │   ├── Amplop.tsx
        │   ├── LiveStreaming.tsx
        │   └── Penutup.tsx
        └── assets/              # ornamen, gambar default (og-default.jpg), font
```

### 4.1 Metadata di registry (shared)
```ts
// packages/shared/src/templates/registry.ts
export const templates = [
  {
    slug: "elegan-01",
    name: "Gading Kencana",
    categoryCode: "pernikahan",
    sectionOrder: ["cover", "pembuka", "mempelai", "countdown", "acara",
                   "love_story", "galeri", "video", "live_streaming",
                   "rsvp", "ucapan", "amplop", "penutup"],   // ucapan: fitur 17
    styles: ["elegan", "floral"],   // 1–3 gaya kategori, gaya utama dulu (fitur 18)
  },
] as const;
```

### 4.2 Modul template (web)
```ts
// apps/web/src/templates/pernikahan/elegan-01/index.ts
const template: TemplateModule<"pernikahan"> = {
  slug: "elegan-01",
  Layout,
  sections: { cover: Cover, pembuka: Pembuka, mempelai: Mempelai, /* … semua section */ },
  ogDefaultImage: "/templates/elegan-01/og-default.jpg",
};
export default template;
```

### 4.3 Props setiap komponen section
```ts
interface SectionProps<K extends SectionKey> {
  data: SectionData<K>;     // data section, sudah bertipe sesuai skema kategori
  content: Content;         // seluruh konten (misalnya Cover butuh nama mempelai)
  ctx: ViewContext;
}

interface ViewContext {
  mode: "public" | "demo" | "preview";
  guest: { name: string | null; code: string | null; registered: boolean;
           rsvp: { attendance; pax } | null };   // jawaban sebelumnya (fitur 09)
  invitation: { slug: string | null; rsvpOpen: boolean; rsvpMaxPax: number };
}
```

> **Catatan implementasi (v1.0, 8 Desember 2026):** gambar mini dan gambar preview link disimpan di `apps/web/public/templates/<slug>/` (`thumbnail.jpg`, `og-default.jpg`), bukan di `assets/`, karena URL `/templates/...` adalah file statis Next.js. Props section ditulis `SectionProps<"pernikahan", "cover">` (kategori ikut menjadi parameter), dan `content` hanya berisi section yang aktif. Lihat commit `f7e0044` di [`docs/riwayat-commit.md`](../riwayat-commit.md).

## 5. Aturan Bisnis
1. Satu template hanya untuk **satu kategori**.
2. Template **wajib** punya komponen untuk **semua** section kategorinya. TypeScript menolak build jika ada yang terlewat.
3. `sectionOrder` wajib memuat semua key section kategori tanpa duplikat, dengan `cover` di posisi pertama. Ini divalidasi oleh unit test registry.
4. Urutan tampil ditentukan oleh template (bukan admin). Renderer melewati section yang nonaktif.
5. Komponen section **hanya mengatur tampilan**. Logika bersama memakai hook dan komponen dari `_core`.
6. CSS template harus di-scope (misalnya kelas pembungkus `.tpl-elegan-01`) agar tidak bocor ke halaman lain.
7. Modul template dimuat secara dinamis (`import()`) agar halaman undangan hanya mengunduh kode template yang dipakai.
8. **Harga dan status aktif** disimpan di database dan diatur admin:
   - `isActive = false`: template tidak bisa dipilih untuk undangan baru, tetapi undangan yang sudah memakainya tetap tampil normal, dan link demo tetap bisa dibuka admin.
   - Template baru hasil sinkronisasi masuk dengan harga 0 dan nonaktif.
   - Template tidak bisa diaktifkan jika harganya masih 0, dan harga template yang aktif tidak bisa diubah menjadi 0.
9. Template yang dihapus dari kode ditandai `isAvailable = false` dan otomatis dinonaktifkan. Jika masih dipakai undangan, dashboard menampilkan peringatan, dan halaman undangannya menampilkan "Undangan sedang dalam perbaikan" ([07](07-tampilan-undangan.md) aturan 13). Jika template itu dikembalikan ke kode, statusnya tersedia lagi tetapi tetap nonaktif sampai diaktifkan admin.
10. **Performa** ([07](07-tampilan-undangan.md) aturan 10): foto cover adalah elemen pertama yang terlihat, jadi dimuat dengan `loading="eager"` + `fetchPriority="high"`; foto lain memakai `loading="lazy"`. Pakai `<img>` biasa, bukan `next/image` (gambar sudah dikompres saat upload).
11. Setiap section harus tetap bisa dirender dengan konten **kosong** (undangan draf di link preview): field kosong disembunyikan atau memakai placeholder. Ini diperiksa oleh `templates/_core/render.test.ts` untuk semua template.

### Langkah membuat template baru (developer)
1. Salin folder template yang sudah ada, misalnya `elegan-01` menjadi `rustic-01`.
2. Ubah `theme.css`, `Layout.tsx`, dan komponen di `sections/` (termasuk `Ucapan.tsx`, memakai `useWishes`, `WishList`, `WishText` dari `_core`; lihat [17](17-ucapan.md) aturan 11–16).
3. Tambahkan metadata di `packages/shared/src/templates/registry.ts`, termasuk 1–3 `styles` dari daftar gaya kategorinya ([18](18-katalog-gaya.md) aturan 1–4).
4. Daftarkan di `apps/web/src/templates/_core/registry.ts`.
5. Deploy. Template muncul di dashboard (nonaktif, harga 0). Admin mengisi harga, lalu mengaktifkannya.

## 6. Struktur Data
Tabel `templates`. Lihat [02-model-data.md](../02-model-data.md#24-templates).

## 7. API

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/api/admin/templates?category=&active=` | daftar template: `{ slug, name, categoryCode, price, isActive, isAvailable, usedCount, demoUrl }` |
| PUT | `/api/admin/templates/:slug` | `{ price?, isActive? }`, minimal salah satu. Harga dalam rupiah, 0–100.000.000. |
| GET | `/api/public/templates` | katalog publik untuk landing page (tanpa login): hanya template aktif & tersedia. Lihat [14](14-landing-katalog.md) §7 |

Template yang **aktif** juga tampil di katalog landing page `/` dengan harganya, dan bisa dipesan dari bilah di halaman demonya ([14](14-landing-katalog.md)). Menonaktifkan template langsung mengeluarkannya dari katalog.

## 8. Halaman / UI
- **`/admin/template`**: tabel template yang dikelompokkan per kategori. Setiap baris berisi gambar mini, nama, harga (bisa diedit langsung), toggle aktif, jumlah undangan yang memakai, tombol **"Salin Link Demo"**, dan tombol **"Buka Demo"**.
- Saat membuat undangan, dropdown template hanya menampilkan template yang aktif sesuai kategori, beserta harganya.

## 9. Struktur Kode
```
apps/api/src/features/template/
├── template.routes.ts  template.controller.ts  template.service.ts
├── template.repository.ts  template.sync.ts  index.ts

apps/web/src/features/template/
├── api/  queries/ (useTemplates, useUpdateTemplate)
├── components/ (TemplateTable, PriceInput, DemoLinkButton)  index.ts

apps/web/src/templates/   (lihat §4)
```

## 10. Kriteria Penerimaan
- [ ] Template baru di registry otomatis muncul di dashboard dengan harga 0 dan nonaktif setelah deploy.
- [ ] Build gagal jika template tidak punya komponen untuk salah satu section kategorinya.
- [ ] Unit test gagal jika `sectionOrder` tidak lengkap, ada duplikat, atau cover bukan yang pertama.
- [ ] Admin bisa mengubah harga dan mengaktifkan template. Aktivasi ditolak jika harga 0.
- [ ] Template nonaktif tidak muncul di pilihan undangan baru, tetapi undangan lama tetap tampil.
- [ ] Tombol "Salin Link Demo" menyalin `https://domain.com/demo/<slug>`.
- [ ] CSS satu template tidak memengaruhi template lain atau dashboard.

## 11. Pertanyaan Terbuka
- ~~Apakah link demo template **nonaktif** boleh dibuka publik (misalnya untuk template yang sedang dicoba)?~~ Diputuskan saat implementasi: boleh dibuka siapa saja yang punya link. Template yang tidak ada di kode menghasilkan 404.
