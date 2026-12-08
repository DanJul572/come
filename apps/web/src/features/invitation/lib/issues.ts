import type { ApiErrorDetail } from "@come/shared";

/** Fields outside the content, reported by activation (they are set in the Pengaturan tab). */
const SETTINGS_FIELD_LABELS: Record<string, string> = {
  endsAt: "Tanggal berakhir",
  templateSlug: "Template",
  slug: "Slug",
};

export interface IssueGroup {
  /** Section key, or "pengaturan" for settings fields. */
  key: string;
  label: string;
  items: { field: string; message: string }[];
}

/** "nama Lengkap" style words from a camelCase / snake_case key: "namaLengkap" → "nama lengkap". */
function words(key: string): string {
  return key
    .replace(/_/g, " ")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .toLowerCase();
}

/**
 * The part of a content path after the section, readable for the admin:
 * "acara.items.0.alamat" → "acara 1 › alamat", "mempelai.wanita.namaLengkap" →
 * "wanita › nama lengkap", "countdown.enabled" → "" (about the section itself).
 */
export function describeFieldPath(path: string): string {
  const [, ...rest] = path.split(".");
  const parts: string[] = [];
  for (let index = 0; index < rest.length; index++) {
    const part = rest[index]!;
    const next = rest[index + 1];
    if (part === "enabled") continue;
    if (next !== undefined && /^\d+$/.test(next)) {
      // "items.0" reads as "item 1"; for named lists ("foto.2") as "foto 3".
      const noun = part === "items" ? (path.split(".")[0] ?? "item").replace(/_/g, " ") : words(part);
      parts.push(`${noun} ${Number(next) + 1}`);
      index++;
      continue;
    }
    parts.push(words(part));
  }
  return parts.join(" › ");
}

/**
 * Groups activation/validation errors per section (in the category's form order),
 * with settings problems last, so the admin sees at once what is missing where.
 */
export function groupIssues(details: ApiErrorDetail[], sections: { key: string; label: string }[]): IssueGroup[] {
  const groups: IssueGroup[] = [];
  for (const section of sections) {
    const items = details
      .filter((detail) => detail.section === section.key)
      .map((detail) => ({ field: describeFieldPath(detail.path), message: detail.message }));
    if (items.length > 0) groups.push({ key: section.key, label: section.label, items });
  }
  const known = new Set(sections.map((section) => section.key));
  const others = details
    .filter((detail) => !detail.section || !known.has(detail.section))
    .map((detail) => ({ field: SETTINGS_FIELD_LABELS[detail.path] ?? detail.path, message: detail.message }));
  if (others.length > 0) groups.push({ key: "pengaturan", label: "Pengaturan", items: others });
  return groups;
}
