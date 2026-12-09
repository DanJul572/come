import { z } from "zod";
import {
  RSVP_PAGE_SIZE_DEFAULT,
  RSVP_PAGE_SIZE_MAX,
  RSVP_SEARCH_MIN_LENGTH,
} from "../rsvp/constants";

/**
 * RSVP form rules (docs/features/09-rsvp.md rule 1). The template hook useRsvpForm
 * validates the form in the browser with it, and POST /api/public/invitations/:slug/rsvp
 * validates the same data with it.
 */

export const RSVP_ATTENDANCES = ["HADIR", "TIDAK_HADIR", "RAGU"] as const;
export type RsvpAttendance = (typeof RSVP_ATTENDANCES)[number];

export const RSVP_ATTENDANCE_LABELS: Record<RsvpAttendance, string> = {
  HADIR: "Hadir",
  TIDAK_HADIR: "Tidak Hadir",
  RAGU: "Masih Ragu",
};

export const RSVP_NAME_MAX = 100;

/**
 * @param maxPax `invitations.rsvp_max_pax` (1–20): the most people one RSVP may bring.
 * TIDAK_HADIR is always stored with pax 0, whatever was sent.
 */
export function createRsvpSchema(maxPax: number) {
  return z
    .object({
      /** Code of a registered guest (?g=); absent for a free link. */
      guestCode: z.string().trim().max(50).optional(),
      name: z
        .string({ error: "Nama wajib diisi" })
        .trim()
        .min(1, { error: "Nama wajib diisi" })
        .max(RSVP_NAME_MAX, { error: `Nama maksimal ${RSVP_NAME_MAX} karakter` }),
      attendance: z.enum(RSVP_ATTENDANCES, { error: "Pilih kehadiran" }),
      pax: z.number({ error: "Jumlah orang harus berupa angka" }).int({ error: "Jumlah orang harus bilangan bulat" }),
      /** Rule 7: the honeypot (RSVP_HONEYPOT_FIELD). People leave it empty. */
      website: z.string().max(200).optional(),
    })
    .superRefine((input, ctx) => {
      if (input.attendance !== "TIDAK_HADIR" && (input.pax < 1 || input.pax > maxPax)) {
        ctx.addIssue({ code: "custom", path: ["pax"], message: `Jumlah orang 1–${maxPax}` });
      }
    })
    .transform((input) => (input.attendance === "TIDAK_HADIR" ? { ...input, pax: 0 } : input));
}

export type RsvpInput = z.input<ReturnType<typeof createRsvpSchema>>;
export type RsvpData = z.output<ReturnType<typeof createRsvpSchema>>;

export const RSVP_ATTENDANCE_FILTERS = ["all", ...RSVP_ATTENDANCES] as const;
export type RsvpAttendanceFilter = (typeof RSVP_ATTENDANCE_FILTERS)[number];

export const RSVP_REGISTERED_FILTERS = ["all", "yes", "no"] as const;
export type RsvpRegisteredFilter = (typeof RSVP_REGISTERED_FILTERS)[number];

/** GET …/rsvps?q=&attendance=&registered=&page=&pageSize= (rules 14–16). */
export const listRsvpsQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .max(100, { error: "Pencarian maksimal 100 karakter" })
    .optional()
    .transform((value) => (value && value.length >= RSVP_SEARCH_MIN_LENGTH ? value : undefined)),
  attendance: z.enum(RSVP_ATTENDANCE_FILTERS, { error: "Filter kehadiran tidak valid" }).default("all"),
  registered: z.enum(RSVP_REGISTERED_FILTERS, { error: "Filter terdaftar tidak valid" }).default("all"),
  page: z.coerce.number({ error: "Halaman tidak valid" }).int().min(1, { error: "Halaman tidak valid" }).default(1),
  pageSize: z.coerce
    .number({ error: "Ukuran halaman tidak valid" })
    .int()
    .min(1, { error: "Ukuran halaman tidak valid" })
    .max(RSVP_PAGE_SIZE_MAX, { error: `Ukuran halaman maksimal ${RSVP_PAGE_SIZE_MAX}` })
    .default(RSVP_PAGE_SIZE_DEFAULT),
});
export type ListRsvpsQuery = z.output<typeof listRsvpsQuerySchema>;
export type ListRsvpsQueryInput = z.input<typeof listRsvpsQuerySchema>;
