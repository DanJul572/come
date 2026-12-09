import { z } from "zod";

/** Request schemas of the music endpoints (docs/features/06-musik.md §5, §7). */

export const MUSIC_TITLE_MAX_LENGTH = 150;
export const MUSIC_URL_MAX_LENGTH = 500;

export const MUSIC_URL_INVALID_MESSAGE = "Link tidak valid. Contoh: https://contoh.com/lagu.mp3";
export const MUSIC_URL_HTTPS_MESSAGE = "Link harus diawali https://";
/** Rule 11: picking a music that is inactive or no longer exists. */
export const MUSIC_NOT_SELECTABLE_MESSAGE = "Musik ini tidak bisa dipilih";
/** Rule 11: the switch "Musik aktif" without a chosen music. */
export const MUSIC_REQUIRED_WHEN_ENABLED_MESSAGE = "Pilih musik terlebih dahulu";

/** Rule 3: the 409 message when the admin deletes a music that invitations still use. */
export function musicInUseMessage(usedCount: number): string {
  return `Musik masih dipakai ${usedCount} undangan. Nonaktifkan saja agar tidak muncul di pilihan baru.`;
}

/**
 * Rule 1: a complete https URL. The API never downloads it (rule 10), so this only
 * checks the form. Returns the error message, or null when the URL is fine.
 */
export function getMusicUrlError(url: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return MUSIC_URL_INVALID_MESSAGE;
  }
  if (parsed.protocol !== "https:") return MUSIC_URL_HTTPS_MESSAGE;
  if (parsed.hostname === "") return MUSIC_URL_INVALID_MESSAGE;
  return null;
}

/** Rule 1: ".mp3" is recommended, not required. The form shows a hint when it is missing. */
export function hasMp3Extension(url: string): boolean {
  try {
    return new URL(url).pathname.toLowerCase().endsWith(".mp3");
  } catch {
    return false;
  }
}

const musicTitleField = z
  .string({ error: "Judul harus berupa teks" })
  .trim()
  .min(1, { error: "Judul wajib diisi" })
  .max(MUSIC_TITLE_MAX_LENGTH, { error: `Judul maksimal ${MUSIC_TITLE_MAX_LENGTH} karakter` });

const musicUrlField = z
  .string({ error: "Link harus berupa teks" })
  .trim()
  .min(1, { error: "Link wajib diisi" })
  .max(MUSIC_URL_MAX_LENGTH, { error: `Link maksimal ${MUSIC_URL_MAX_LENGTH} karakter` })
  .transform((value, ctx) => {
    const error = getMusicUrlError(value);
    if (error !== null) {
      ctx.issues.push({ code: "custom", message: error, input: value });
      return z.NEVER;
    }
    return value;
  });

/** POST /api/admin/music. A new music is always active. */
export const createMusicSchema = z.object({
  title: musicTitleField,
  url: musicUrlField,
});
export type CreateMusicInput = z.input<typeof createMusicSchema>;
export type CreateMusicData = z.output<typeof createMusicSchema>;

/** PUT /api/admin/music/:id. Always the whole record, also for the active switch in the table. */
export const updateMusicSchema = z.object({
  title: musicTitleField,
  url: musicUrlField,
  isActive: z.boolean({ error: "Status aktif harus true atau false" }),
});
export type UpdateMusicInput = z.input<typeof updateMusicSchema>;
export type UpdateMusicData = z.output<typeof updateMusicSchema>;

/** Query of GET /api/admin/music?active= (optional filter). */
export const listMusicQuerySchema = z.object({
  active: z
    .enum(["true", "false"], { error: "active harus true atau false" })
    .transform((value) => value === "true")
    .optional(),
});
export type ListMusicQuery = z.infer<typeof listMusicQuerySchema>;
