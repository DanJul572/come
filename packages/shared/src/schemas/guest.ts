import { z } from "zod";
import {
  GUEST_BULK_DELETE_MAX,
  GUEST_NAME_MAX_LENGTH,
  GUEST_NAME_REQUIRED_MESSAGE,
  GUEST_NAME_TOO_LONG_MESSAGE,
  GUEST_PAGE_SIZE_DEFAULT,
  GUEST_PAGE_SIZE_MAX,
  GUEST_SEARCH_MIN_LENGTH,
} from "../guest/constants";
import { INVALID_PHONE_MESSAGE, normalizePhone } from "../guest/phone";

/** Request schemas of the guest endpoints (docs/features/08-tamu.md §5, §7). */

/** Rule 1. */
export const guestNameField = z
  .string({ error: "Nama harus berupa teks" })
  .trim()
  .min(1, { error: GUEST_NAME_REQUIRED_MESSAGE })
  .max(GUEST_NAME_MAX_LENGTH, { error: GUEST_NAME_TOO_LONG_MESSAGE });

/** Rule 2: stored normalized, e.g. "6281234567890". */
export const guestPhoneField = z
  .string({ error: "Nomor WA harus berupa teks" })
  .trim()
  .min(1, { error: "Nomor WA wajib diisi" })
  .transform((value, ctx) => {
    const normalized = normalizePhone(value);
    if (normalized === null) {
      ctx.issues.push({ code: "custom", message: INVALID_PHONE_MESSAGE, input: value });
      return z.NEVER;
    }
    return normalized;
  });

/** POST …/guests and PUT …/guests/:guestId */
export const guestInputSchema = z.object({
  name: guestNameField,
  phone: guestPhoneField,
});
export type GuestInput = z.input<typeof guestInputSchema>;
export type GuestData = z.output<typeof guestInputSchema>;

export const GUEST_SENT_FILTERS = ["all", "yes", "no"] as const;
export type GuestSentFilter = (typeof GUEST_SENT_FILTERS)[number];

/** docs/features/09-rsvp.md rule 18. */
export const GUEST_RSVP_FILTERS = ["all", "responded", "none"] as const;
export type GuestRsvpFilter = (typeof GUEST_RSVP_FILTERS)[number];

/** GET …/guests?q=&sent=&rsvp=&page=&pageSize= (rules 20–22). */
export const listGuestsQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .max(100, { error: "Pencarian maksimal 100 karakter" })
    .optional()
    // Rule 21: one character would match nearly everyone; treat it as no search.
    .transform((value) => (value && value.length >= GUEST_SEARCH_MIN_LENGTH ? value : undefined)),
  sent: z.enum(GUEST_SENT_FILTERS, { error: "Filter status kirim tidak valid" }).default("all"),
  rsvp: z.enum(GUEST_RSVP_FILTERS, { error: "Filter RSVP tidak valid" }).default("all"),
  page: z.coerce.number({ error: "Halaman tidak valid" }).int().min(1, { error: "Halaman tidak valid" }).default(1),
  pageSize: z.coerce
    .number({ error: "Ukuran halaman tidak valid" })
    .int()
    .min(1, { error: "Ukuran halaman tidak valid" })
    .max(GUEST_PAGE_SIZE_MAX, { error: `Ukuran halaman maksimal ${GUEST_PAGE_SIZE_MAX}` })
    .default(GUEST_PAGE_SIZE_DEFAULT),
});
export type ListGuestsQuery = z.output<typeof listGuestsQuerySchema>;
export type ListGuestsQueryInput = z.input<typeof listGuestsQuerySchema>;

/** POST …/guests/bulk-delete (rule 27). */
export const bulkDeleteGuestsSchema = z.object({
  ids: z
    .array(z.uuid({ error: "Id tamu tidak valid" }), { error: "Pilih tamu yang akan dihapus" })
    .min(1, { error: "Pilih tamu yang akan dihapus" })
    .max(GUEST_BULK_DELETE_MAX, { error: `Maksimal ${GUEST_BULK_DELETE_MAX} tamu sekaligus` }),
});
export type BulkDeleteGuestsInput = z.infer<typeof bulkDeleteGuestsSchema>;
