import { WISH_INTRO_EXAMPLE } from "../../wish/constants";
import type { PernikahanContent } from "./sections";

/**
 * Initial `category_settings.default_wa_message` (docs/features/02-kategori-section.md §5.3).
 * Only used when the row is first created; after that the admin's version in the
 * database wins, and changing this text does NOT overwrite it.
 */
export const defaultWaMessage = `Assalamu'alaikum Warahmatullahi Wabarakatuh

Kepada Yth. {nama_tamu}

Tanpa mengurangi rasa hormat, kami mengundang Bapak/Ibu/Saudara/i untuk hadir di acara pernikahan kami, {judul_acara}, pada {tanggal_acara}.

Info lengkap acara:
{link_undangan}

Merupakan suatu kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.

Terima kasih.`;

/**
 * Initial content of the Pernikahan demo invitation, shown by every /demo/<template>
 * link of this category. The people, places and accounts are fictional. Images are
 * empty because no media exists yet; the admin uploads them when editing the demo.
 * Video and live streaming stay disabled: there is no neutral link to put in them.
 */
export const demoContent: PernikahanContent = {
  cover: {
    enabled: true,
    data: { foto: null, tanggalUtama: "2027-06-12", teksPengantar: "The Wedding of" },
  },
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
    data: {
      pria: {
        namaLengkap: "Budi Santoso, S.T.",
        namaPanggilan: "Budi",
        foto: null,
        keteranganAnak: "Putra pertama dari",
        namaAyah: "Bapak Ahmad Santoso",
        namaIbu: "Ibu Siti Aminah",
        instagram: "",
      },
      wanita: {
        namaLengkap: "Ani Lestari, S.Pd.",
        namaPanggilan: "Ani",
        foto: null,
        keteranganAnak: "Putri kedua dari",
        namaAyah: "Bapak Hadi Wijaya",
        namaIbu: "Ibu Dewi Rahayu",
        instagram: "",
      },
    },
  },
  acara: {
    enabled: true,
    data: {
      items: [
        {
          namaAcara: "Akad Nikah",
          tanggal: "2027-06-12",
          jamMulai: "08:00",
          jamSelesai: "10:00",
          zonaWaktu: "WIB",
          namaTempat: "Gedung Serbaguna Melati",
          alamat: "Jl. Melati No. 10, Jakarta",
          linkMaps: "https://www.google.com/maps/search/?api=1&query=Jl.+Melati+No.+10+Jakarta",
        },
        {
          namaAcara: "Resepsi",
          tanggal: "2027-06-12",
          jamMulai: "11:00",
          jamSelesai: "",
          zonaWaktu: "WIB",
          namaTempat: "Gedung Serbaguna Melati",
          alamat: "Jl. Melati No. 10, Jakarta",
          linkMaps: "https://www.google.com/maps/search/?api=1&query=Jl.+Melati+No.+10+Jakarta",
        },
      ],
    },
  },
  countdown: { enabled: true, data: {} },
  galeri: { enabled: true, data: { foto: [] } },
  video: { enabled: false, data: { urlYoutube: "" } },
  love_story: {
    enabled: true,
    data: {
      items: [
        {
          judul: "Pertama Bertemu",
          waktu: "Maret 2020",
          cerita: "Kami pertama kali bertemu di sebuah acara kampus dan mulai berteman sejak saat itu.",
          foto: null,
        },
        {
          judul: "Lamaran",
          waktu: "Januari 2027",
          cerita: "Dengan restu kedua keluarga, kami memutuskan untuk melangkah ke jenjang yang lebih serius.",
          foto: null,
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
      rekening: [{ jenis: "BANK", namaBank: "Bank Contoh", nomor: "1234567890", atasNama: "Budi Santoso" }],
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
      yangMengundang: "Kami yang berbahagia, Budi & Ani beserta keluarga besar",
    },
  },
};
