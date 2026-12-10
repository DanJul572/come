import { z } from "zod";
import { waMessageField } from "../whatsapp/variables";

/** PUT …/wa-message (docs/features/10-whatsapp.md §7): same rules as the category default. */
export const updateWaMessageSchema = z.object({
  message: waMessageField,
});
export type UpdateWaMessageInput = z.infer<typeof updateWaMessageSchema>;
