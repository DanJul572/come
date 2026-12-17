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
 * PUT /api/admin/templates/:slug. Every field is optional because the admin page changes
 * them separately (price input, active switch, featured switch), but at least one is required.
 */
export const updateTemplateSchema = z
  .object({
    price: templatePriceField.optional(),
    isActive: z.boolean({ error: "Status aktif harus true atau false" }).optional(),
    isFeatured: z.boolean({ error: "Status unggulan harus true atau false" }).optional(),
  })
  .refine((input) => input.price !== undefined || input.isActive !== undefined || input.isFeatured !== undefined, {
    error: "Isi harga, status aktif, atau status unggulan",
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

/** Most templates shown on the landing page (docs/features/18-katalog-gaya.md rules 6 and 9). */
export const FEATURED_TEMPLATE_LIMIT = 8;
export const FEATURED_LIMIT_MESSAGE = `Maksimal ${FEATURED_TEMPLATE_LIMIT} template unggulan. Matikan salah satu terlebih dahulu.`;
/** Rule 7: a template removed from code cannot be featured. */
export const FEATURE_UNAVAILABLE_MESSAGE = "Template ini sudah dihapus dari kode dan tidak bisa dijadikan unggulan";
