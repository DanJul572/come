import { z } from "zod";
import { INVALID_PHONE_MESSAGE, normalizePhone } from "../guest/phone";
import { EFFECTIVE_STATUSES } from "../invitation/status";
import { slugField } from "../invitation/slug";
import { isIsoDate } from "../lib/date";
import { MUSIC_REQUIRED_WHEN_ENABLED_MESSAGE } from "./music";

/** Request schemas of the invitation endpoints (docs/features/04-undangan.md §7). */

export const RSVP_MAX_PAX_MIN = 1;
export const RSVP_MAX_PAX_MAX = 20;
export const RSVP_MAX_PAX_DEFAULT = 2;
export const CUSTOMER_NAME_MAX_LENGTH = 100;

export const RSVP_DEADLINE_AFTER_ENDS_AT_MESSAGE = "Batas RSVP tidak boleh melewati tanggal berakhir";

/** Optional name of the customer; "" and null both mean "not filled in" and are stored as null. */
const customerNameField = z
  .string({ error: "Nama pemesan harus berupa teks" })
  .trim()
  .max(CUSTOMER_NAME_MAX_LENGTH, { error: `Nama pemesan maksimal ${CUSTOMER_NAME_MAX_LENGTH} karakter` })
  .nullish()
  .transform((value) => value || null);

/** Optional WhatsApp number of the customer, stored normalized (rule 20), e.g. "6281234567890". */
const customerPhoneField = z
  .string({ error: "Nomor WA harus berupa teks" })
  .trim()
  .nullish()
  .transform((value, ctx) => {
    if (!value) return null;
    const normalized = normalizePhone(value);
    if (normalized === null) {
      ctx.issues.push({ code: "custom", message: INVALID_PHONE_MESSAGE, input: value });
      return z.NEVER;
    }
    return normalized;
  });

/** A day picked in a date input (YYYY-MM-DD), or null when empty. */
const optionalDayField = z
  .string({ error: "Format tanggal tidak valid" })
  .refine(isIsoDate, { error: "Format tanggal tidak valid" })
  .nullable();

/** updated_at the form loaded; the save is refused if the invitation changed since (rule 26). */
const updatedAtField = z.iso.datetime({ error: "updatedAt tidak valid", offset: true });

/** POST /api/admin/invitations */
export const createInvitationSchema = z.object({
  categoryCode: z.string({ error: "Pilih kategori" }).trim().min(1, { error: "Pilih kategori" }),
  templateSlug: z.string({ error: "Pilih template" }).trim().min(1, { error: "Pilih template" }),
  slug: slugField,
  customerName: customerNameField,
  customerPhone: customerPhoneField,
});
export type CreateInvitationInput = z.input<typeof createInvitationSchema>;
export type CreateInvitationData = z.output<typeof createInvitationSchema>;

/** PUT /api/admin/invitations/:id/settings */
export const updateInvitationSettingsSchema = z
  .object({
    templateSlug: z.string({ error: "Pilih template" }).trim().min(1, { error: "Pilih template" }),
    slug: slugField,
    endsAt: optionalDayField,
    rsvpDeadline: optionalDayField,
    rsvpMaxPax: z
      .number({ error: "Harus berupa angka" })
      .int({ error: "Harus bilangan bulat" })
      .min(RSVP_MAX_PAX_MIN, { error: `Minimal ${RSVP_MAX_PAX_MIN} orang` })
      .max(RSVP_MAX_PAX_MAX, { error: `Maksimal ${RSVP_MAX_PAX_MAX} orang` }),
    musicId: z.uuid({ error: "Musik tidak valid" }).nullable(),
    musicEnabled: z.boolean({ error: "Harus true atau false" }),
    customerName: customerNameField,
    customerPhone: customerPhoneField,
    updatedAt: updatedAtField,
  })
  // Rule 19. Both are stored as 23:59:59 WIB of their day, so comparing the days is enough.
  .refine((input) => input.rsvpDeadline === null || input.endsAt === null || input.rsvpDeadline <= input.endsAt, {
    error: RSVP_DEADLINE_AFTER_ENDS_AT_MESSAGE,
    path: ["rsvpDeadline"],
  })
  // docs/features/06-musik.md rule 11: the switch "Musik aktif" needs a chosen music.
  .refine((input) => !input.musicEnabled || input.musicId !== null, {
    error: MUSIC_REQUIRED_WHEN_ENABLED_MESSAGE,
    path: ["musicEnabled"],
  });
export type UpdateInvitationSettingsInput = z.input<typeof updateInvitationSettingsSchema>;
export type UpdateInvitationSettingsData = z.output<typeof updateInvitationSettingsSchema>;

/**
 * PUT /api/admin/categories/:code/demo/music: the music of a category's demo invitation
 * (docs/features/07-tampilan-undangan.md §6), which has no settings tab. Same rules as
 * the music of the invitation settings (docs/features/06-musik.md rule 11).
 */
export const updateDemoMusicSchema = z
  .object({
    musicId: z.uuid({ error: "Musik tidak valid" }).nullable(),
    musicEnabled: z.boolean({ error: "Harus true atau false" }),
  })
  .refine((input) => !input.musicEnabled || input.musicId !== null, {
    error: MUSIC_REQUIRED_WHEN_ENABLED_MESSAGE,
    path: ["musicEnabled"],
  });
export type UpdateDemoMusicInput = z.infer<typeof updateDemoMusicSchema>;

/**
 * PUT /api/admin/invitations/:id/content. The content itself is checked against the
 * category definition (validateContent), not here.
 */
export const saveInvitationContentSchema = z.object({
  content: z.unknown(),
  updatedAt: updatedAtField,
});
export type SaveInvitationContentInput = z.infer<typeof saveInvitationContentSchema>;

/** DELETE /api/admin/invitations/:id (rule 21: the admin types the slug to confirm). */
export const deleteInvitationSchema = z.object({
  confirmSlug: z.string({ error: "Ketik slug undangan untuk konfirmasi" }).trim(),
});
export type DeleteInvitationInput = z.infer<typeof deleteInvitationSchema>;

export const INVITATION_PAGE_SIZE_DEFAULT = 10;
export const INVITATION_PAGE_SIZE_MAX = 100;

/** GET /api/admin/invitations?status=&category=&q=&page=&pageSize= */
export const listInvitationsQuerySchema = z.object({
  status: z.enum(EFFECTIVE_STATUSES, { error: "Status tidak valid" }).optional(),
  category: z.string().trim().min(1).optional(),
  /** Fitur 16 rule 22: ordered through the admin or online. */
  source: z.enum(["ADMIN", "ONLINE"], { error: "Sumber tidak valid" }).optional(),
  q: z.string().trim().max(100, { error: "Pencarian maksimal 100 karakter" }).optional(),
  page: z.coerce.number({ error: "Halaman tidak valid" }).int().min(1, { error: "Halaman tidak valid" }).default(1),
  pageSize: z.coerce
    .number({ error: "Ukuran halaman tidak valid" })
    .int()
    .min(1, { error: "Ukuran halaman tidak valid" })
    .max(INVITATION_PAGE_SIZE_MAX, { error: `Ukuran halaman maksimal ${INVITATION_PAGE_SIZE_MAX}` })
    .default(INVITATION_PAGE_SIZE_DEFAULT),
});
export type ListInvitationsQuery = z.infer<typeof listInvitationsQuerySchema>;

/**
 * GET /api/admin/invitations/check-slug?slug=&invitationId=
 * invitationId (optional) = the invitation being edited, whose own slug counts as available.
 */
export const checkSlugQuerySchema = z.object({
  slug: z.string({ error: "Slug wajib diisi" }),
  invitationId: z.uuid({ error: "invitationId tidak valid" }).optional(),
});
export type CheckSlugQuery = z.infer<typeof checkSlugQuerySchema>;

/**
 * PUT /api/portal/:token/settings (docs/features/15-konten-customer.md rule 5): what the
 * customer may change. The end date is not sent: the API checks the RSVP deadline against
 * the stored one.
 */
export const updatePortalSettingsSchema = z
  .object({
    slug: slugField,
    rsvpDeadline: optionalDayField,
    rsvpMaxPax: updateInvitationSettingsSchema.shape.rsvpMaxPax,
    musicId: z.uuid({ error: "Musik tidak valid" }).nullable(),
    musicEnabled: z.boolean({ error: "Harus true atau false" }),
    updatedAt: updatedAtField,
  })
  .refine((input) => !input.musicEnabled || input.musicId !== null, {
    error: MUSIC_REQUIRED_WHEN_ENABLED_MESSAGE,
    path: ["musicEnabled"],
  });
export type UpdatePortalSettingsInput = z.input<typeof updatePortalSettingsSchema>;
export type UpdatePortalSettingsData = z.output<typeof updatePortalSettingsSchema>;
