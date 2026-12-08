import { z } from "zod";

/**
 * Variables that can be used in a WhatsApp message (docs/features/10-whatsapp.md
 * "Variabel pesan"). They are replaced when a message is sent; unknown variables are
 * left as they are. The renderer itself comes with fitur 10.
 */
export const WA_MESSAGE_VARIABLES = [
  { token: "{nama_tamu}", description: "Nama tamu" },
  { token: "{link_undangan}", description: "Link undangan personal tamu (wajib ada)" },
  { token: "{judul_acara}", description: "Judul undangan, contoh “Budi & Ani”" },
  { token: "{tanggal_acara}", description: "Tanggal acara, contoh “Sabtu, 12 Desember 2026”" },
] as const;

export const WA_LINK_VARIABLE = "{link_undangan}";
export const WA_MESSAGE_MAX_LENGTH = 1000;

/**
 * Rules for any WhatsApp message that gets stored: the category default (fitur 02)
 * and the customer's own version (fitur 10). The length is counted BEFORE variables
 * are replaced. Without {link_undangan} the guest would receive no link at all.
 */
export const waMessageField = z
  .string({ error: "Pesan wajib diisi" })
  .trim()
  .min(1, { error: "Pesan wajib diisi", abort: true }) // empty: do not also report the missing link
  .max(WA_MESSAGE_MAX_LENGTH, { error: `Pesan maksimal ${WA_MESSAGE_MAX_LENGTH} karakter` })
  .refine((message) => message.includes(WA_LINK_VARIABLE), {
    error: `Pesan wajib mengandung ${WA_LINK_VARIABLE}`,
  });
