import { z } from "zod";
import {
  WISH_MESSAGE_MAX,
  WISH_NAME_MAX,
  WISH_PAGE_SIZE_DEFAULT,
  WISH_PAGE_SIZE_MAX,
  WISH_SEARCH_MIN_LENGTH,
} from "../wish/constants";
import { normalizeWishMessage } from "../wish/normalize";

/**
 * The wish form (docs/features/17-ucapan.md rule 4). The template hook validates the form
 * in the browser with it, and POST /api/public/invitations/:slug/wishes validates the same
 * data with it, so the counter and the API always agree on the length.
 */
export const createWishSchema = z.object({
  /** Code of a registered guest (?g=); absent for a free link. */
  guestCode: z.string().trim().max(50).optional(),
  name: z
    .string({ error: "Nama wajib diisi" })
    .trim()
    .min(1, { error: "Nama wajib diisi" })
    .max(WISH_NAME_MAX, { error: `Nama maksimal ${WISH_NAME_MAX} karakter` }),
  message: z
    .string({ error: "Ucapan wajib diisi" })
    .transform(normalizeWishMessage)
    .pipe(
      z
        .string()
        .min(1, { error: "Ucapan wajib diisi" })
        .max(WISH_MESSAGE_MAX, { error: `Ucapan maksimal ${WISH_MESSAGE_MAX} karakter` }),
    ),
  /** Rule 10: the honeypot (RSVP_HONEYPOT_FIELD). People leave it empty. */
  website: z.string().max(200).optional(),
});
export type WishInput = z.input<typeof createWishSchema>;
export type WishData = z.output<typeof createWishSchema>;

/** GET …/wishes?cursor= on the invitation (rule 16). The page size is fixed. */
export const publicWishesQuerySchema = z.object({
  cursor: z.string().trim().max(200).optional(),
});

export const WISH_VISIBILITY_FILTERS = ["all", "visible", "hidden"] as const;
export type WishVisibilityFilter = (typeof WISH_VISIBILITY_FILTERS)[number];

/** GET …/wishes?visibility=&q=&page=&pageSize= in the portal and the admin (rules 26–27). */
export const listWishesQuerySchema = z.object({
  visibility: z.enum(WISH_VISIBILITY_FILTERS, { error: "Filter tampilan tidak valid" }).default("all"),
  q: z
    .string()
    .trim()
    .max(100, { error: "Pencarian maksimal 100 karakter" })
    .optional()
    .transform((value) => (value && value.length >= WISH_SEARCH_MIN_LENGTH ? value : undefined)),
  page: z.coerce.number({ error: "Halaman tidak valid" }).int().min(1, { error: "Halaman tidak valid" }).default(1),
  pageSize: z.coerce
    .number({ error: "Ukuran halaman tidak valid" })
    .int()
    .min(1, { error: "Ukuran halaman tidak valid" })
    .max(WISH_PAGE_SIZE_MAX, { error: `Ukuran halaman maksimal ${WISH_PAGE_SIZE_MAX}` })
    .default(WISH_PAGE_SIZE_DEFAULT),
});
export type ListWishesQuery = z.output<typeof listWishesQuerySchema>;
export type ListWishesQueryInput = z.input<typeof listWishesQuerySchema>;

/** PATCH …/wishes/:wishId (rule 23): hide or show again. The text itself never changes. */
export const updateWishSchema = z.object({
  isHidden: z.boolean({ error: "Status tampil tidak valid" }),
});
export type UpdateWishInput = z.infer<typeof updateWishSchema>;
