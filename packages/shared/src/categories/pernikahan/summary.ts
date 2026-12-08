import { formatLongDate } from "../../lib/date";
import type { ContentIssue, Image } from "../types";
import type { PernikahanContent } from "./sections";

/**
 * Values derived from the content (docs/features/02-kategori-section.md §5.2).
 * They work on DRAFT content too, so every field may still be empty.
 */

/** "Budi & Ani". With one name only that name; with none an empty string. */
export function getTitle(content: PernikahanContent): string {
  const { pria, wanita } = content.mempelai.data;
  return [pria.namaPanggilan, wanita.namaPanggilan].filter((name) => name !== "").join(" & ");
}

/** cover.tanggalUtama (YYYY-MM-DD), or null while it is empty. */
export function getEventDate(content: PernikahanContent): string | null {
  return content.cover.data.tanggalUtama || null;
}

const INVITATION_SENTENCE = "Kami mengundang Anda untuk hadir di hari bahagia kami.";

/** "Sabtu, 12 Desember 2026 · Kami mengundang Anda …" (without the date while it is empty). */
export function getOgDescription(content: PernikahanContent): string {
  const date = getEventDate(content);
  return date ? `${formatLongDate(date)} · ${INVITATION_SENTENCE}` : INVITATION_SENTENCE;
}

/**
 * cover.foto. null = the page uses the template's default image (open question §12
 * answered as in the draft: no fallback to the couple's photos).
 */
export function getOgImage(content: PernikahanContent): Image | null {
  return content.cover.data.foto;
}

export const COUNTDOWN_NEEDS_EVENT_MESSAGE =
  "Countdown hanya bisa aktif jika section Acara aktif dan punya minimal satu acara";

/**
 * Rule across sections: the countdown targets the FIRST acara item, so it can only be
 * enabled when acara is enabled and has at least one item. Checked in both modes,
 * like the required-section rule, because it is about the toggles, not missing data.
 */
export function validatePernikahanContent(content: PernikahanContent): ContentIssue[] {
  const { countdown, acara } = content;
  if (countdown.enabled && (!acara.enabled || acara.data.items.length === 0)) {
    return [{ path: "countdown.enabled", section: "countdown", message: COUNTDOWN_NEEDS_EVENT_MESSAGE }];
  }
  return [];
}
