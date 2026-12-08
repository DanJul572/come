import path from "node:path";
import { z } from "zod";

/**
 * All environment variables are validated ONCE at startup. A missing or wrong value
 * stops the app immediately with a clear message, instead of failing later on the
 * first request that happens to need it.
 */
const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1),
  SESSION_SECRET: z.string().min(32, { error: "SESSION_SECRET minimal 32 karakter" }),
  /**
   * Key for encrypting the customer portal PIN (docs/features/11-portal-customer.md §5).
   * Changing it makes every stored PIN unreadable, so it must stay the same once set.
   */
  APP_KEY: z.string().min(32, { error: "APP_KEY minimal 32 karakter" }),
  APP_URL: z.url(),
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  BCRYPT_COST: z.coerce.number().int().min(4).max(15).default(12),
  /**
   * Send the session cookie only over HTTPS. Empty = follow NODE_ENV (on in production).
   * Must be "false" while a production build is served over plain http: express-session
   * refuses to set a secure cookie on a request that did not arrive over HTTPS.
   */
  // "COOKIE_SECURE=" (empty, as in .env.example) means "not set".
  COOKIE_SECURE: z.preprocess((value) => (value === "" ? undefined : value), z.enum(["true", "false"]).optional()),
  /**
   * Folder of uploaded images (docs/features/05-media.md). Relative paths are resolved
   * from the working directory. Checked to be writable at startup (media.storage.ts).
   */
  UPLOAD_DIR: z.string().min(1, { error: "UPLOAD_DIR wajib diisi" }),
  /** Express serves /uploads until Nginx does (rule 10). Set "false" once Nginx serves it. */
  SERVE_UPLOADS: z.enum(["true", "false"]).default("true"),
});

function loadConfig() {
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    throw new Error(`Konfigurasi environment tidak valid:\n${z.prettifyError(result.error)}`);
  }
  const env = result.data;
  return {
    ...env,
    isProduction: env.NODE_ENV === "production",
    isTest: env.NODE_ENV === "test",
    cookieSecure: env.COOKIE_SECURE === undefined ? env.NODE_ENV === "production" : env.COOKIE_SECURE === "true",
    /** Only scheme + host + port, the same shape as the browser's Origin header. */
    appOrigin: new URL(env.APP_URL).origin,
    uploadDir: path.resolve(env.UPLOAD_DIR),
    serveUploads: env.SERVE_UPLOADS === "true",
  };
}

export const config = loadConfig();
export type AppConfig = typeof config;
