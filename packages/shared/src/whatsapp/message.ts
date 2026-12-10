import { formatLongDate } from "../lib/date";
import type { WaMessageVariable } from "./variables";

/**
 * Turns the stored WhatsApp message into the text one guest receives, and the wa.me
 * link that opens it (docs/features/10-whatsapp.md rules 1–3 and 9–11). Runs in the
 * browser, so the preview and the sent message are built by the same code.
 */

export interface WaMessageValues {
  guestName: string;
  /** The guest's personal link https://domain.com/<slug>?g=<code>. */
  link: string;
  /** invitations.title, e.g. "Budi & Ani"; empty while the content is not filled in. */
  title: string;
  /** invitations.event_date as YYYY-MM-DD, or null while it is empty. */
  eventDate: string | null;
}

// Only lowercase names and "_" can be a variable, so "{Nama_Tamu}" never matches (rule 1).
const VARIABLE_PATTERN = /\{[a-z_]+\}/g;

/**
 * Rule 2: ONE pass over the template. Each {…} is looked up once and the replacement
 * is never scanned again, so a guest named "{link_undangan}" or "$&" stays as typed
 * (a replacer function, unlike a replacement string, gives "$" no special meaning).
 * Rule 3: an empty value leaves the variable as it is.
 */
export function renderMessage(template: string, values: WaMessageValues): string {
  const replacements = new Map<string, string>([
    ["{nama_tamu}", values.guestName],
    ["{link_undangan}", values.link],
    ["{judul_acara}", values.title],
    ["{tanggal_acara}", values.eventDate ? formatLongDate(values.eventDate) : ""],
  ] satisfies [WaMessageVariable, string][]);
  return template.replace(VARIABLE_PATTERN, (token) => replacements.get(token) || token);
}

// A lone half of an emoji pair (e.g. text cut in the middle of one) makes
// encodeURIComponent throw; it becomes the replacement character instead.
const LONE_SURROGATE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g;

/**
 * Rule 9: https://wa.me/<number>?text=<message>. The number is already normalized
 * (6281234567890); anything that is not a digit is dropped to be safe. Line breaks and
 * emoji survive because encodeURIComponent writes them as UTF-8 (%0A, %F0%9F…).
 */
export function buildWaLink(phone: string, text: string): string {
  const number = phone.replace(/\D/g, "");
  return `https://wa.me/${number}?text=${encodeURIComponent(text.replace(LONE_SURROGATE, "�"))}`;
}

/** Longest free guest name of ?to= (docs/features/07-tampilan-undangan.md §5). */
export const FREE_GUEST_NAME_MAX = 100;

/**
 * The free guest name of ?to=, tidied the way the invitation page reads it: spaces
 * collapsed, capped at 100 characters. Empty = no name (null).
 */
export function tidyFreeGuestName(raw: string | undefined | null): string | null {
  const name = raw?.replace(/\s+/g, " ").trim().slice(0, FREE_GUEST_NAME_MAX).trim();
  return name ? name : null;
}

/**
 * Rule 21: https://domain.com/<slug>?to=<name> for a guest who is not on the list.
 * Without a name it is the general link itself.
 */
export function buildNamedInvitationLink(publicUrl: string, name: string): string {
  const tidy = tidyFreeGuestName(name);
  return tidy ? `${publicUrl}?to=${encodeURIComponent(tidy)}` : publicUrl;
}

/** The preview when the invitation has no guests yet (docs/features/10-whatsapp.md §8). */
export const WA_PREVIEW_SAMPLE_GUEST = { name: "Bapak Ahmad Fauzi", code: "contoh" } as const;
