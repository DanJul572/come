import { WISH_INTRO_EXAMPLE } from "../../wish/constants";
import type { Image, StarterContent } from "../types";
import type { PernikahanContent } from "./sections";

/**
 * Starting content of a Pernikahan invitation bought online (docs/features/16-pemesanan-online.md
 * rule 13a). Everything the guest sees is filled in with example text and cartoon images, so the
 * customer only fills in what nobody else can know and then publishes:
 *
 * - mempelai: full name and nickname of both (left empty: required, so publishing asks for them);
 * - cover.tanggalUtama and the date of every acara (left empty for the same reason).
 *
 * Examples that a guest could act on say so: the bank and account holder contain "Contoh"
 * and the numbers are only zeros. Parents' names stay empty: a guest would read a made-up
 * parent as real, and the templates hide empty parents.
 */

export const PERNIKAHAN_STARTER_IMAGE_KEYS = [
  "sampul",
  "mempelai-pria",
  "mempelai-wanita",
  "pertama-bertemu",
  "lamaran",
  "cincin",
  "kue",
  "buket",
  "gedung",
  "merpati",
] as const;

type StarterImageKey = (typeof PERNIKAHAN_STARTER_IMAGE_KEYS)[number];

function emptyPerson(foto: Image) {
  return {
    namaLengkap: "",
    namaPanggilan: "",
    foto,
    keteranganAnak: "",
    namaAyah: "",
    namaIbu: "",
    instagram: "",
  };
}

const EXAMPLE_PLACE = {
  zonaWaktu: "WIB" as const,
  namaTempat: "Gedung Contoh",
  alamat: "Jl. Contoh No. 1, Kota Contoh",
  linkMaps: "",
};

function build(images: Readonly<Record<string, Image>>): PernikahanContent {
  const image = (key: StarterImageKey): Image => {
    const found = images[key];
    if (!found) throw new Error(`Starter image "${key}" is missing`);
    return found;
  };

  return {
    cover: { enabled: true, data: { foto: image("sampul"), tanggalUtama: "", teksPengantar: "The Wedding of" } },
    pembuka: {
      enabled: true,
      data: {
        salam: "Assalamu'alaikum Warahmatullahi Wabarakatuh",
        kutipan:
          "Dan di antara tanda-tanda (kebesaran)-Nya ialah Dia menciptakan pasangan-pasangan untukmu dari jenismu sendiri, agar kamu cenderung dan merasa tenteram kepadanya, dan Dia menjadikan di antaramu rasa kasih dan sayang.",
        sumberKutipan: "QS. Ar-Rum: 21",
      },
    },
    mempelai: {
      enabled: true,
      data: { pria: emptyPerson(image("mempelai-pria")), wanita: emptyPerson(image("mempelai-wanita")) },
    },
    acara: {
      enabled: true,
      data: {
        items: [
          { namaAcara: "Akad Nikah", tanggal: "", jamMulai: "08:00", jamSelesai: "10:00", ...EXAMPLE_PLACE },
          { namaAcara: "Resepsi", tanggal: "", jamMulai: "11:00", jamSelesai: "13:00", ...EXAMPLE_PLACE },
        ],
      },
    },
    countdown: { enabled: true, data: {} },
    galeri: {
      enabled: true,
      data: {
        foto: (["sampul", "pertama-bertemu", "lamaran", "cincin", "kue", "buket", "gedung", "merpati"] as const).map(image),
      },
    },
    video: { enabled: false, data: { urlYoutube: "" } },
    love_story: {
      enabled: true,
      data: {
        items: [
          {
            judul: "Pertama Bertemu",
            waktu: "Contoh: Maret 2020",
            cerita: "Contoh cerita: kami pertama kali bertemu di sebuah acara dan mulai berteman sejak saat itu.",
            foto: image("pertama-bertemu"),
          },
          {
            judul: "Lamaran",
            waktu: "Contoh: Januari 2027",
            cerita: "Contoh cerita: dengan restu kedua keluarga, kami memutuskan melangkah ke jenjang yang lebih serius.",
            foto: image("lamaran"),
          },
        ],
      },
    },
    rsvp: { enabled: true, data: { teksPengantar: "Mohon konfirmasi kehadiran Anda melalui form berikut." } },
    ucapan: { enabled: true, data: { teksPengantar: WISH_INTRO_EXAMPLE } },
    amplop: {
      enabled: true,
      data: {
        teksPengantar: "Doa restu Anda merupakan karunia yang sangat berarti bagi kami.",
        rekening: [
          { jenis: "BANK", namaBank: "Bank Contoh", nomor: "0000 0000 0000", atasNama: "Nama Contoh" },
          { jenis: "EWALLET", namaBank: "E-Wallet Contoh", nomor: "0000 0000 0000", atasNama: "Nama Contoh" },
        ],
        qris: null,
        alamatKado: null,
      },
    },
    live_streaming: { enabled: false, data: { items: [] } },
    penutup: {
      enabled: true,
      data: {
        teks: "Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.",
        salamPenutup: "Wassalamu'alaikum Warahmatullahi Wabarakatuh",
        yangMengundang: "Kami yang berbahagia, kedua mempelai beserta keluarga besar",
      },
    },
  };
}

export const starter: StarterContent<PernikahanContent> = {
  imageKeys: PERNIKAHAN_STARTER_IMAGE_KEYS,
  ogImageKeys: ["sampul"],
  build,
};
