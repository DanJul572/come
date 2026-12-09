import { z } from "zod";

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
});

export interface ServerEnv {
  apiInternalUrl: string;
  /** Origin only, e.g. "https://domain.com" (no trailing slash). */
  appOrigin: string;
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
  };
  return cached;
}
