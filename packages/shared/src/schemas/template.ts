import { z } from "zod";

/** Highest price an admin can enter, in rupiah. Keeps the value far below the int4 limit. */
export const TEMPLATE_MAX_PRICE = 100_000_000;

/** Price in whole rupiah (docs/02-model-data.md §2.4 `price integer`). */
export const templatePriceField = z
  .number({ error: "Harga harus berupa angka" })
  .int({ error: "Harga harus bilangan bulat" })
  .min(0, { error: "Harga tidak boleh negatif" })
  .max(TEMPLATE_MAX_PRICE, { error: "Harga maksimal Rp100.000.000" });

/**
 * PUT /api/admin/templates/:slug. Both fields are optional because the admin page
 * changes them separately (price input, active switch), but at least one is required.
 */
export const updateTemplateSchema = z
  .object({
    price: templatePriceField.optional(),
    isActive: z.boolean({ error: "Status aktif harus true atau false" }).optional(),
  })
  .refine((input) => input.price !== undefined || input.isActive !== undefined, {
    error: "Isi harga atau status aktif",
  });
export type UpdateTemplateInput = z.infer<typeof updateTemplateSchema>;

/** Query of GET /api/admin/templates?category=&active= (both optional filters). */
export const listTemplatesQuerySchema = z.object({
  category: z.string().trim().min(1).optional(),
  active: z
    .enum(["true", "false"], { error: "active harus true atau false" })
    .transform((value) => value === "true")
    .optional(),
});
export type ListTemplatesQuery = z.infer<typeof listTemplatesQuerySchema>;

/** Business rule §5.8: a template with price 0 cannot be active. */
export const ACTIVATE_WITHOUT_PRICE_MESSAGE = "Isi harga template terlebih dahulu sebelum mengaktifkan";
export const ZERO_PRICE_WHILE_ACTIVE_MESSAGE = "Harga tidak boleh 0 selama template aktif. Nonaktifkan dulu.";
/** A template removed from code cannot be activated again (it cannot be rendered). */
export const ACTIVATE_UNAVAILABLE_MESSAGE = "Template ini sudah dihapus dari kode dan tidak bisa diaktifkan";
