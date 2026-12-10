import { z } from "zod";
import { isIsoDate } from "../lib/date";
import { todayWib } from "../invitation/ends-at";
import { MEDIA_NOT_FOUND_MESSAGE } from "../media/constants";
import {
  PAYMENT_AMOUNT_MAX,
  PAYMENT_AMOUNT_MAX_MESSAGE,
  PAYMENT_AMOUNT_MIN_MESSAGE,
  PAYMENT_AMOUNT_REQUIRED_MESSAGE,
  PAYMENT_METHODS,
  PAYMENT_NOTE_MAX_LENGTH,
  PAYMENT_PAID_AT_FUTURE_MESSAGE,
  PAYMENT_PAID_AT_MIN,
  PAYMENT_PAID_AT_TOO_EARLY_MESSAGE,
} from "../payment/constants";

/** Request schema of the payment endpoints (docs/features/12-pembayaran.md §5, §7). */

/**
 * POST …/payments and PUT …/payments/:paymentId. "Today" is the day in WIB when the
 * request is checked (rule 3), so a payment at 00:30 WIB can be recorded for that day.
 * ISO dates compare correctly as strings.
 */
export const paymentInputSchema = z.object({
  amount: z
    .number({ error: PAYMENT_AMOUNT_REQUIRED_MESSAGE })
    .int({ error: "Nominal harus bilangan bulat rupiah" })
    .min(1, { error: PAYMENT_AMOUNT_MIN_MESSAGE })
    .max(PAYMENT_AMOUNT_MAX, { error: PAYMENT_AMOUNT_MAX_MESSAGE }),
  paidAt: z
    .string({ error: "Tanggal bayar wajib diisi" })
    .refine(isIsoDate, { error: "Format tanggal tidak valid" })
    .refine((day) => day >= PAYMENT_PAID_AT_MIN, { error: PAYMENT_PAID_AT_TOO_EARLY_MESSAGE })
    .refine((day) => day <= todayWib(), { error: PAYMENT_PAID_AT_FUTURE_MESSAGE }),
  method: z.enum(PAYMENT_METHODS, { error: "Pilih metode pembayaran" }),
  note: z
    .string({ error: "Catatan harus berupa teks" })
    .trim()
    .max(PAYMENT_NOTE_MAX_LENGTH, { error: `Catatan maksimal ${PAYMENT_NOTE_MAX_LENGTH} karakter` })
    .nullish()
    .transform((value) => (value ? value : null)),
  proofMediaId: z.uuid({ error: MEDIA_NOT_FOUND_MESSAGE }).nullish().transform((value) => value ?? null),
});
export type PaymentInput = z.input<typeof paymentInputSchema>;
export type PaymentData = z.output<typeof paymentInputSchema>;
