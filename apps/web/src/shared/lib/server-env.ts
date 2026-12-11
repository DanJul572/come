import { normalizePhone } from "@come/shared";
import { z } from "zod";

/** An unset variable and an empty one (`CONTACT_EMAIL=` in .env) both mean "not set". */
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (typeof value === "string" && value.trim() === "" ? undefined : value), schema.optional());

/**
 * Environment of the Next.js SERVER (never sent to the browser). Checked once when the
 * server starts (src/instrumentation.ts), so a missing value stops the app with a
 * clear message instead of producing broken pages.
 */
const serverEnvSchema = z.object({
  /** Where the Express API listens, seen from this server, e.g. http://api:4000. */
  API_INTERNAL_URL: z.url().default("http://localhost:4000"),
  /**
   * The address guests open, e.g. https://domain.com. Link previews (og:image, og:url)
   * must be full URLs (docs/features/07-tampilan-undangan.md rule 4). Same value as the
   * API's APP_URL.
   */
  APP_URL: z.url(),
  /**
   * The admin's WhatsApp number shown on the landing page (docs/features/14-landing-katalog.md
   * rule 5), e.g. 0812-3456-7890. Optional: without it the WhatsApp buttons are hidden.
   */
  CONTACT_WHATSAPP: optional(
    z.string().transform((value, ctx) => {
      const phone = normalizePhone(value);
      if (phone) return phone;
      ctx.addIssue({ code: "custom", message: "not a valid WhatsApp number" });
      return z.NEVER;
    }),
  ),
  /** Shown on the contact page. Optional. */
  CONTACT_EMAIL: optional(z.email()),
});

export interface ServerEnv {
  apiInternalUrl: string;
  /** Origin only, e.g. "https://domain.com" (no trailing slash). */
  appOrigin: string;
  /** Normalized (6281234567890), or null when not set. */
  contactWhatsapp: string | null;
  contactEmail: string | null;
}

let cached: ServerEnv | undefined;

export function getServerEnv(): ServerEnv {
  if (cached) return cached;
  const result = serverEnvSchema.safeParse(process.env);
  if (!result.success) {
    const problems = result.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; ");
    throw new Error(`Invalid web environment (${problems}). See apps/web/.env.example.`);
  }
  cached = {
    apiInternalUrl: result.data.API_INTERNAL_URL.replace(/\/+$/, ""),
    appOrigin: new URL(result.data.APP_URL).origin,
    contactWhatsapp: result.data.CONTACT_WHATSAPP ?? null,
    contactEmail: result.data.CONTACT_EMAIL ?? null,
  };
  return cached;
}
