import { z } from "zod";

/**
 * Variables that can be used in a WhatsApp message (docs/features/10-whatsapp.md
 * "Variabel pesan"). They are replaced by renderMessage() (message.ts); unknown
 * variables are left as they are.
 */
export const WA_MESSAGE_VARIABLES = [
  { token: "{nama_tamu}", description: "Nama tamu" },
  { token: "{link_undangan}", description: "Link undangan personal tamu (wajib ada)" },
  { token: "{judul_acara}", description: "Judul undangan, contoh “Budi & Ani”" },
  { token: "{tanggal_acara}", description: "Tanggal acara, contoh “Sabtu, 12 Desember 2026”" },
] as const;

export type WaMessageVariable = (typeof WA_MESSAGE_VARIABLES)[number]["token"];

export const WA_LINK_VARIABLE = "{link_undangan}";
export const WA_MESSAGE_MAX_LENGTH = 1000;

/** docs/features/10-whatsapp.md rule 8: a customer of an ended invitation only sees the message. */
export const WA_MESSAGE_READ_ONLY_MESSAGE = "Undangan sudah berakhir. Pesan WA hanya bisa dilihat.";
/** Rule 16: why the Kirim button is disabled. */
export const WA_SEND_INACTIVE_MESSAGE = "Kirim hanya bisa dipakai saat undangan aktif, karena link personal baru bisa dibuka tamu saat itu.";
/** Rule 12: WhatsApp opened, but saving "sudah dikirim" failed. */
export const WA_MARK_SENT_FAILED_MESSAGE = "Status kirim gagal disimpan. Tandai manual.";
/** Rule 18: shown above the guest list of the admin dashboard. */
export const WA_ADMIN_SENDER_NOTICE =
  "Kirim membuka WhatsApp di perangkat ini. Pesan terkirim dari nomor WhatsApp yang sedang login di perangkat ini.";

/**
 * Rules for any WhatsApp message that gets stored: the category default (fitur 02)
 * and the customer's own version (fitur 10 rule 4). The length is counted BEFORE
 * variables are replaced. Without {link_undangan} the guest would receive no link at
 * all. Windows line breaks (\r\n) become \n first, so the count matches the textarea.
 */
export const waMessageField = z
  .string({ error: "Pesan wajib diisi" })
  .overwrite((message) => message.replace(/\r\n?/g, "\n"))
  .trim()
  .min(1, { error: "Pesan wajib diisi", abort: true }) // empty: do not also report the missing link
  .max(WA_MESSAGE_MAX_LENGTH, { error: `Pesan maksimal ${WA_MESSAGE_MAX_LENGTH} karakter` })
  .refine((message) => message.includes(WA_LINK_VARIABLE), {
    error: `Pesan wajib mengandung ${WA_LINK_VARIABLE}`,
  });
