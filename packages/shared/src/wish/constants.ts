/** Limits and messages of the wishes feature (docs/features/17-ucapan.md §5). */

/** Key of the wishes section in every category that has one (rule 1). */
export const WISH_SECTION_KEY = "ucapan";

/** Rule 1: example intro text for new invitations, the demo and online orders. */
export const WISH_INTRO_EXAMPLE = "Kirimkan doa dan ucapan terbaik untuk kami.";

/** Rule 4. */
export const WISH_NAME_MAX = 100;
export const WISH_MESSAGE_MAX = 500;

/** Rule 16: wishes per page on the invitation, fixed (not a query parameter). */
export const WISH_PUBLIC_PAGE_SIZE = 20;
/** Rule 27: the list of the portal and the admin. */
export const WISH_PAGE_SIZE_DEFAULT = 10;
export const WISH_PAGE_SIZE_MAX = 100;
/** Rule 26: a shorter search is ignored. */
export const WISH_SEARCH_MIN_LENGTH = 2;

/** Rule 9: submissions per minute per IP + invitation (stricter than the RSVP's 10). */
export const WISH_SUBMITS_PER_MINUTE = 5;
/** Rule 16: requests for the next page of the list, per minute per IP. */
export const WISH_LIST_REQUESTS_PER_MINUTE = 60;
/** Rule 9: same text as the RSVP. */
export const WISH_RATE_LIMITED_MESSAGE = "Terlalu banyak percobaan. Coba lagi dalam 1 menit.";

/** Rule 6: the form is replaced by this text, and the API answers 403 with it. */
export const WISH_CLOSED_MESSAGE = "Ucapan sudah ditutup";
/** Rule 15: the list when there is no wish yet. */
export const WISH_EMPTY_MESSAGE = "Jadilah yang pertama memberi ucapan.";
export const WISH_NOT_FOUND_MESSAGE = "Ucapan tidak ditemukan";
export const WISH_CURSOR_INVALID_MESSAGE = "Kursor tidak valid";
/** Rule 24: the portal of an ended invitation only shows and downloads. */
export const WISH_READ_ONLY_MESSAGE = "Undangan sudah berakhir. Ucapan hanya bisa dilihat.";

/**
 * Rule 18: the sample wishes of every demo page. Fictional names. One is long enough to be
 * cut at 4 lines, so the demo shows the "Selengkapnya" button. `minutesAgo` keeps the
 * relative times fresh ("2 jam lalu") whenever the demo is opened.
 */
export const DEMO_WISHES: readonly { name: string; message: string; minutesAgo: number }[] = [
  {
    name: "Rina & Keluarga",
    message: "Selamat menempuh hidup baru, Budi & Ani! Semoga menjadi keluarga yang sakinah, mawaddah, warahmah.",
    minutesAgo: 12,
  },
  {
    name: "Dimas",
    message:
      "Barakallahu lakuma wa baraka 'alaikuma wa jama'a bainakuma fi khair.\n\nSelamat untuk kalian berdua. Masih ingat waktu kita satu kelompok KKN dan Budi selalu bilang belum mau menikah sebelum umur tiga puluh? Ternyata jodoh datang lebih cepat. Semoga rumah tangga kalian selalu dipenuhi tawa, kesabaran, dan rezeki yang berkah. Jangan lupa traktiran bakso langganan kita, ya!",
    minutesAgo: 95,
  },
  { name: "Bu Sari", message: "Selamat ya, Nak. Doa terbaik dari kami sekeluarga.", minutesAgo: 60 * 5 },
  {
    name: "Teman Kantor Ani",
    message: "Happy wedding, Ani! Semoga langgeng sampai kakek nenek dan selalu kompak.",
    minutesAgo: 60 * 26,
  },
  { name: "Yoga", message: "Selamat Bro! Semoga lancar sampai hari H.", minutesAgo: 60 * 24 * 3 },
  {
    name: "Keluarga Besar Wijaya",
    message: "Turut berbahagia. Semoga Allah memberkahi pernikahan kalian.",
    minutesAgo: 60 * 24 * 9,
  },
];
