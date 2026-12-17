import { z } from "zod";
import { defineSection } from "../define";
import { GALLERY_MAX_PHOTOS } from "../../media/constants";
import { createFields, imageSchema } from "../fields";
import type { ContentOf } from "../types";

/**
 * The 13 sections of the Pernikahan category, in the order of the admin form.
 * Field rules: docs/features/02-kategori-section.md §5.1. The order on the invitation
 * page is decided by each template, not by this list.
 */

export const TIME_ZONES = ["WIB", "WITA", "WIT"] as const;
export type TimeZone = (typeof TIME_ZONES)[number];

export const ACCOUNT_TYPES = ["BANK", "EWALLET"] as const;
export type AccountType = (typeof ACCOUNT_TYPES)[number];

export const STREAMING_PLATFORMS = ["YOUTUBE", "INSTAGRAM", "ZOOM", "LAINNYA"] as const;
export type StreamingPlatform = (typeof STREAMING_PLATFORMS)[number];

export const cover = defineSection({
  key: "cover",
  label: "Cover",
  description: "Halaman pembuka dengan nama panggilan mempelai, sapaan tamu, dan tombol Buka Undangan.",
  required: true,
  defaultEnabled: true,
  build: (mode) => {
    const f = createFields(mode);
    return z.object({
      foto: f.image(),
      tanggalUtama: f.date({ required: true }),
      teksPengantar: f.text(50),
    });
  },
  defaultData: { foto: null, tanggalUtama: "", teksPengantar: "The Wedding of" },
});

export const pembuka = defineSection({
  key: "pembuka",
  label: "Pembuka / Ayat / Kutipan",
  description: "Salam pembuka dan ayat, doa, atau kutipan.",
  required: false,
  defaultEnabled: true,
  build: (mode) => {
    const f = createFields(mode);
    return z.object({
      salam: f.text(200),
      kutipan: f.requiredText(1000),
      sumberKutipan: f.text(100),
    });
  },
  defaultData: { salam: "", kutipan: "", sumberKutipan: "" },
});

function personSchema(mode: Parameters<typeof createFields>[0]) {
  const f = createFields(mode);
  return z.object({
    namaLengkap: f.requiredText(100),
    namaPanggilan: f.requiredText(30),
    foto: f.image(),
    keteranganAnak: f.text(100),
    namaAyah: f.text(100),
    namaIbu: f.text(100),
    instagram: f.instagram(),
  });
}

const emptyPerson = {
  namaLengkap: "",
  namaPanggilan: "",
  foto: null,
  keteranganAnak: "",
  namaAyah: "",
  namaIbu: "",
  instagram: "",
};

export const mempelai = defineSection({
  key: "mempelai",
  label: "Mempelai",
  description: "Data mempelai pria dan wanita beserta orang tua.",
  required: true,
  defaultEnabled: true,
  build: (mode) => z.object({ pria: personSchema(mode), wanita: personSchema(mode) }),
  defaultData: { pria: { ...emptyPerson }, wanita: { ...emptyPerson } },
});

export const acara = defineSection({
  key: "acara",
  label: "Acara",
  description: "1–5 acara (misalnya Akad Nikah dan Resepsi) dengan waktu dan tempat.",
  required: false,
  defaultEnabled: true,
  build: (mode) => {
    const f = createFields(mode);
    const item = z.object({
      namaAcara: f.requiredText(50),
      tanggal: f.date({ required: true }),
      jamMulai: f.time({ required: true }),
      jamSelesai: f.time({ required: false }),
      zonaWaktu: z.enum(TIME_ZONES, { error: "Zona waktu tidak valid" }),
      namaTempat: f.requiredText(100),
      alamat: f.requiredText(300),
      linkMaps: f.googleMapsUrl({ required: false }),
    });
    return z.object({ items: f.list(item, { min: 1, max: 5, noun: "acara" }) });
  },
  // One empty item, so the form opens with something to fill in and countdown
  // (enabled by default) has an event to count down to.
  defaultData: {
    items: [
      {
        namaAcara: "",
        tanggal: "",
        jamMulai: "",
        jamSelesai: "",
        zonaWaktu: "WIB",
        namaTempat: "",
        alamat: "",
        linkMaps: "",
      },
    ],
  },
});

export const countdown = defineSection({
  key: "countdown",
  label: "Countdown",
  description: "Hitung mundur ke acara pertama. Hanya bisa aktif jika section Acara aktif dan punya acara.",
  required: false,
  defaultEnabled: true,
  build: () => z.object({}),
  defaultData: {},
});

export const galeri = defineSection({
  key: "galeri",
  label: "Galeri",
  description: "1–10 foto.",
  required: false,
  defaultEnabled: true,
  build: (mode) => {
    const f = createFields(mode);
    return z.object({ foto: f.list(imageSchema, { min: 1, max: GALLERY_MAX_PHOTOS, noun: "foto" }) });
  },
  defaultData: { foto: [] },
});

export const video = defineSection({
  key: "video",
  label: "Video",
  description: "Video dari YouTube.",
  required: false,
  defaultEnabled: false,
  build: (mode) => {
    const f = createFields(mode);
    return z.object({ urlYoutube: f.youtubeUrl({ required: true }) });
  },
  defaultData: { urlYoutube: "" },
});

export const loveStory = defineSection({
  key: "love_story",
  label: "Love Story",
  description: "1–10 cerita perjalanan mempelai.",
  required: false,
  defaultEnabled: false,
  build: (mode) => {
    const f = createFields(mode);
    const item = z.object({
      judul: f.requiredText(50),
      waktu: f.text(30),
      cerita: f.requiredText(1000),
      foto: f.image(),
    });
    return z.object({ items: f.list(item, { min: 1, max: 10, noun: "cerita" }) });
  },
  defaultData: { items: [] },
});

export const rsvp = defineSection({
  key: "rsvp",
  label: "RSVP",
  description: "Form konfirmasi kehadiran. Batas waktu dan jumlah orang diatur di pengaturan undangan.",
  required: false,
  defaultEnabled: true,
  build: (mode) => {
    const f = createFields(mode);
    return z.object({ teksPengantar: f.text(300) });
  },
  defaultData: { teksPengantar: "" },
});

/**
 * Wishes from the guests (docs/features/17-ucapan.md rule 1). The wishes themselves live
 * in the `wishes` table, not in the content: this section only switches the form and the
 * list on and holds the intro text.
 */
export const ucapan = defineSection({
  key: "ucapan",
  label: "Ucapan & Doa",
  description: "Form ucapan dan doa dari tamu, beserta daftar ucapan yang sudah masuk.",
  required: false,
  defaultEnabled: true,
  build: (mode) => {
    const f = createFields(mode);
    return z.object({ teksPengantar: f.text(300) });
  },
  defaultData: { teksPengantar: "" },
});

export const AMPLOP_EMPTY_MESSAGE = "Isi minimal satu: rekening, QRIS, atau alamat kado";

export const amplop = defineSection({
  key: "amplop",
  label: "Amplop Digital",
  description: "Rekening/e-wallet, QRIS, dan alamat kirim kado. Minimal satu harus diisi.",
  required: false,
  defaultEnabled: true,
  build: (mode) => {
    const f = createFields(mode);
    const account = z.object({
      jenis: z.enum(ACCOUNT_TYPES, { error: "Jenis rekening tidak valid" }),
      namaBank: f.requiredText(30),
      nomor: f.requiredText(30),
      atasNama: f.requiredText(100),
    });
    const giftAddress = z.object({
      penerima: f.requiredText(100),
      alamat: f.requiredText(300),
      telepon: f.phone(20),
    });
    const schema = z.object({
      teksPengantar: f.text(300),
      rekening: f.list(account, { min: 0, max: 5, noun: "rekening" }),
      qris: f.image(),
      alamatKado: giftAddress.nullable(),
    });
    return mode === "full"
      ? schema.refine((data) => data.rekening.length > 0 || data.qris !== null || data.alamatKado !== null, {
          error: AMPLOP_EMPTY_MESSAGE,
        })
      : schema;
  },
  defaultData: { teksPengantar: "", rekening: [], qris: null, alamatKado: null },
});

export const liveStreaming = defineSection({
  key: "live_streaming",
  label: "Live Streaming",
  description: "1–3 link siaran langsung.",
  required: false,
  defaultEnabled: false,
  build: (mode) => {
    const f = createFields(mode);
    const item = z.object({
      platform: z.enum(STREAMING_PLATFORMS, { error: "Platform tidak valid" }),
      url: f.url({ required: true }),
      keterangan: f.text(100),
    });
    return z.object({ items: f.list(item, { min: 1, max: 3, noun: "link" }) });
  },
  defaultData: { items: [] },
});

export const penutup = defineSection({
  key: "penutup",
  label: "Penutup",
  description: "Kalimat penutup dan nama yang mengundang.",
  required: false,
  defaultEnabled: true,
  build: (mode) => {
    const f = createFields(mode);
    return z.object({
      teks: f.requiredText(1000),
      salamPenutup: f.text(200),
      yangMengundang: f.text(300),
    });
  },
  defaultData: { teks: "", salamPenutup: "", yangMengundang: "" },
});

export const pernikahanSections = [
  cover,
  pembuka,
  mempelai,
  acara,
  countdown,
  galeri,
  video,
  loveStory,
  rsvp,
  ucapan,
  amplop,
  liveStreaming,
  penutup,
] as const;

export type PernikahanContent = ContentOf<typeof pernikahanSections>;
