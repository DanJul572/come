import { z } from "zod";
import { PORTAL_PIN_FORMAT_MESSAGE, PORTAL_PIN_LENGTH } from "../portal/constants";

/** POST /api/portal/:token/login (docs/features/11-portal-customer.md rule 5). */
export const portalLoginSchema = z.object({
  pin: z.string({ error: PORTAL_PIN_FORMAT_MESSAGE }).regex(new RegExp(`^\\d{${PORTAL_PIN_LENGTH}}$`), {
    error: PORTAL_PIN_FORMAT_MESSAGE,
  }),
});
export type PortalLoginInput = z.infer<typeof portalLoginSchema>;
