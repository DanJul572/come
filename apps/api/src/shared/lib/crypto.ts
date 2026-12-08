import { createCipheriv, createDecipheriv, hkdfSync, randomBytes, randomInt } from "node:crypto";
import { config } from "./config";

/**
 * Random tokens and the encryption of the customer portal PIN
 * (docs/01-arsitektur.md "Token", docs/features/11-portal-customer.md §5 rule 2).
 */

/**
 * URL-safe random token, e.g. for /preview/<token> and /kelola/<token>.
 * 18 random bytes = 144 bits = 24 base64url characters (fits varchar(32)).
 */
export function generateToken(): string {
  return randomBytes(18).toString("base64url");
}

/** 6-digit PIN from a cryptographically secure generator, e.g. "042719". */
export function generatePin(): string {
  return randomInt(0, 1_000_000).toString().padStart(6, "0");
}

const PIN_FORMAT_VERSION = "v1";
const IV_BYTES = 12; // the recommended IV size for GCM

/**
 * The AES-256 key is derived from APP_KEY with HKDF, so APP_KEY can be any long random
 * string and the key is bound to this one purpose.
 */
let pinKey: Buffer | undefined;
function getPinKey(): Buffer {
  pinKey ??= Buffer.from(hkdfSync("sha256", config.APP_KEY, "", "come:portal-pin:v1", 32));
  return pinKey;
}

/** "123456" → "v1.<iv>.<auth tag>.<ciphertext>" (base64url parts). A new random IV every time. */
export function encryptPin(pin: string): string {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv("aes-256-gcm", getPinKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(pin, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [PIN_FORMAT_VERSION, iv, tag, ciphertext]
    .map((part) => (typeof part === "string" ? part : part.toString("base64url")))
    .join(".");
}

/**
 * Reverses encryptPin. Throws if the value was changed or APP_KEY is not the key it
 * was encrypted with (GCM authenticates the data).
 */
export function decryptPin(encrypted: string): string {
  const [version, iv, tag, ciphertext] = encrypted.split(".");
  if (version !== PIN_FORMAT_VERSION || !iv || !tag || !ciphertext) {
    throw new Error("Unknown encrypted PIN format");
  }
  const decipher = createDecipheriv("aes-256-gcm", getPinKey(), Buffer.from(iv, "base64url"));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(ciphertext, "base64url")), decipher.final()]).toString("utf8");
}
