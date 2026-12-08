import { z } from "zod";
import { waMessageField } from "../whatsapp/variables";

/** PUT /api/admin/categories/:code/wa-message */
export const updateCategoryWaMessageSchema = z.object({
  defaultWaMessage: waMessageField,
});
export type UpdateCategoryWaMessageInput = z.infer<typeof updateCategoryWaMessageSchema>;
