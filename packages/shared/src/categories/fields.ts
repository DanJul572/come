import { z } from "zod";
import { isIsoDate } from "../lib/date";
import type { ValidationMode } from "./types";

/**
 * Field builders for section schemas. Every section is written ONCE as a function of
 * the validation mode; these builders decide what "required" means in that mode:
 *
 * - "draft": a required field may still be empty ("" / [] ), but types, max lengths
 *   and formats of filled-in values are always checked.
 * - "full":  required fields must be filled in and lists must reach their minimum.
 *
 * Empty values are stored as "" (text, date, time, url), null (single image) and
 * [] (lists), never undefined, so the admin form always has a controlled value.
 */

export const REQUIRED_MESSAGE = "Wajib diisi";

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const INSTAGRAM_PATTERN = /^[A-Za-z0-9._]*$/;
const PHONE_PATTERN = /^[0-9+\-\s]*$/;

function parseHttpUrl(value: string): URL | null {
  try {
    const url = new URL(value);
    // Only http(s): a "javascript:" URL in an <a href> would run code on the guest's browser.
    return url.protocol === "https:" || url.protocol === "http:" ? url : null;
  } catch {
    return null;
  }
}

function hostIs(url: URL, ...hosts: string[]): boolean {
  const host = url.hostname.toLowerCase();
  return hosts.some((allowed) => host === allowed || host === `www.${allowed}`);
}

/** maps.app.goo.gl/…, goo.gl/maps/…, google.com/maps/… (spec §5.1 acara.linkMaps). */
export function isGoogleMapsUrl(value: string): boolean {
  const url = parseHttpUrl(value);
  if (!url) return false;
  if (hostIs(url, "maps.app.goo.gl")) return url.pathname.length > 1;
  if (hostIs(url, "goo.gl")) return url.pathname.startsWith("/maps");
  if (hostIs(url, "google.com")) return url.pathname.startsWith("/maps");
  return false;
}

/** The video id of youtube.com/watch?v=…, youtu.be/… or youtube.com/shorts/…, else null. */
export function getYoutubeVideoId(value: string): string | null {
  const url = parseHttpUrl(value);
  if (!url) return null;
  if (hostIs(url, "youtu.be")) return url.pathname.slice(1).split("/")[0] || null;
  if (hostIs(url, "youtube.com", "m.youtube.com")) {
    if (url.pathname === "/watch") return url.searchParams.get("v") || null;
    if (url.pathname.startsWith("/shorts/")) return url.pathname.split("/")[2] || null;
  }
  return null;
}

/** Image as stored in content. The URL must point to our own uploads, never to another site. */
export const imageSchema = z.object(
  {
    mediaId: z.uuid({ error: "Gambar tidak valid" }),
    url: z.string().startsWith("/uploads/", { error: "Gambar tidak valid" }),
  },
  { error: "Gambar tidak valid" },
);

export function createFields(mode: ValidationMode) {
  const full = mode === "full";

  const text = (max: number) =>
    z
      .string({ error: "Harus berupa teks" })
      .trim()
      .max(max, { error: `Maksimal ${max} karakter` });

  /** Optional unless `required`; when filled in, `check` must pass. */
  const formatted = (required: boolean, check: (value: string) => boolean, message: string, max = 500) =>
    text(max)
      .refine((value) => !(full && required && value === ""), { error: REQUIRED_MESSAGE })
      .refine((value) => value === "" || check(value), { error: message });

  return {
    /** Optional text with a maximum length. */
    text,

    /** Text that must be filled in on activation. */
    requiredText: (max: number) => (full ? text(max).min(1, { error: REQUIRED_MESSAGE }) : text(max)),

    /** YYYY-MM-DD. */
    date: ({ required }: { required: boolean }) =>
      formatted(required, isIsoDate, "Format tanggal tidak valid"),

    /** HH:mm, 24 hours. */
    time: ({ required }: { required: boolean }) =>
      formatted(required, (value) => TIME_PATTERN.test(value), "Format jam tidak valid (JJ:MM)"),

    url: ({ required }: { required: boolean }) =>
      formatted(required, (value) => parseHttpUrl(value) !== null, "Link tidak valid (harus diawali https://)"),

    googleMapsUrl: ({ required }: { required: boolean }) =>
      formatted(required, isGoogleMapsUrl, "Harus link Google Maps"),

    youtubeUrl: ({ required }: { required: boolean }) =>
      formatted(
        required,
        (value) => getYoutubeVideoId(value) !== null,
        "Harus link video YouTube (youtube.com/watch?v=…, youtu.be/…, atau youtube.com/shorts/…)",
      ),

    instagram: () =>
      text(30).regex(INSTAGRAM_PATTERN, {
        error: "Tulis username saja tanpa @ (huruf, angka, titik, garis bawah)",
      }),

    phone: (max: number) => text(max).regex(PHONE_PATTERN, { error: "Hanya boleh angka, spasi, +, dan -" }),

    /** Optional image: null when empty. */
    image: () => imageSchema.nullable(),

    /** A list (repeatable items or photos). The minimum only applies on activation. */
    list: <T extends z.ZodType>(item: T, { min, max, noun = "item" }: { min: number; max: number; noun?: string }) => {
      const array = z.array(item, { error: "Harus berupa daftar" }).max(max, { error: `Maksimal ${max} ${noun}` });
      return full && min > 0 ? array.min(min, { error: `Minimal ${min} ${noun}` }) : array;
    },
  };
}
