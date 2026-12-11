import { z } from "zod";
import { INVALID_PHONE_MESSAGE, normalizePhone } from "../guest/phone";
import {
  ORDER_AGREE_REQUIRED_MESSAGE,
  ORDER_CUSTOMER_EMAIL_MAX,
  ORDER_CUSTOMER_NAME_MAX,
  ORDER_PAGE_SIZE_DEFAULT,
  ORDER_PAGE_SIZE_MAX,
  ORDER_STATUSES,
} from "../order/constants";

/** POST /api/public/orders (docs/features/16-pemesanan-online.md rule 2). */
export const createOrderSchema = z.object({
  templateSlug: z.string({ error: "Template wajib dipilih" }).trim().min(1, { error: "Template wajib dipilih" }),
  customerName: z
    .string({ error: "Nama wajib diisi" })
    .trim()
    .min(1, { error: "Nama wajib diisi" })
    .max(ORDER_CUSTOMER_NAME_MAX, { error: `Nama maksimal ${ORDER_CUSTOMER_NAME_MAX} karakter` }),
  customerPhone: z
    .string({ error: "Nomor WhatsApp wajib diisi" })
    .trim()
    .min(1, { error: "Nomor WhatsApp wajib diisi" })
    .transform((value, ctx) => {
      const normalized = normalizePhone(value);
      if (normalized === null) {
        ctx.issues.push({ code: "custom", message: INVALID_PHONE_MESSAGE, input: value });
        return z.NEVER;
      }
      return normalized;
    }),
  /** Optional: "" is stored as null. */
  customerEmail: z
    .string({ error: "Email harus berupa teks" })
    .trim()
    .max(ORDER_CUSTOMER_EMAIL_MAX, { error: `Email maksimal ${ORDER_CUSTOMER_EMAIL_MAX} karakter` })
    .nullish()
    .transform((value) => value || null)
    .pipe(z.email({ error: "Format email tidak valid" }).nullable()),
  /** A checkbox: false is a normal form value, refused with the message. */
  agree: z
    .boolean({ error: ORDER_AGREE_REQUIRED_MESSAGE })
    .refine((value) => value, { error: ORDER_AGREE_REQUIRED_MESSAGE }),
});
export type CreateOrderInput = z.input<typeof createOrderSchema>;
export type CreateOrderData = z.output<typeof createOrderSchema>;

/** POST /api/public/orders/:token/simulate, only with the mock gateway (rule 12). */
export const simulateOrderSchema = z.object({
  result: z.enum(["paid", "failed", "expired"], { error: "Hasil simulasi tidak valid" }),
});
export type SimulateOrderInput = z.infer<typeof simulateOrderSchema>;

/** GET /api/admin/orders (rule 21). */
export const listOrdersQuerySchema = z.object({
  status: z.enum(ORDER_STATUSES, { error: "Status tidak valid" }).optional(),
  q: z.string().trim().max(100, { error: "Pencarian maksimal 100 karakter" }).optional(),
  page: z.coerce.number({ error: "Halaman tidak valid" }).int().min(1, { error: "Halaman tidak valid" }).default(1),
  pageSize: z.coerce
    .number({ error: "Ukuran halaman tidak valid" })
    .int()
    .min(1, { error: "Ukuran halaman tidak valid" })
    .max(ORDER_PAGE_SIZE_MAX, { error: `Ukuran halaman maksimal ${ORDER_PAGE_SIZE_MAX}` })
    .default(ORDER_PAGE_SIZE_DEFAULT),
});
export type ListOrdersQuery = z.infer<typeof listOrdersQuerySchema>;
