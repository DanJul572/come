import { z } from "zod";

/**
 * RSVP form rules (docs/features/09-rsvp.md §5.1). Written now because the template
 * hook useRsvpForm (fitur 03) validates the form in the browser; fitur 09 uses the same
 * schema in the API endpoint POST /api/public/invitations/:slug/rsvp.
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
