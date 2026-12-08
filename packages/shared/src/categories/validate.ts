import type {
  AnyCategoryDefinition,
  ContentIssue,
  ContentOf,
  SectionEntry,
  ValidationMode,
} from "./types";

export type ContentValidationResult<TContent> =
  | { success: true; content: TContent }
  | { success: false; issues: ContentIssue[] };

type CategoryContent<C extends AnyCategoryDefinition> = ContentOf<C["sections"]>;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Validates `invitations.content` against a category (docs/features/02-kategori-section.md §6):
 *
 * 1. Every section of the category must be present as `{ enabled, data }`.
 * 2. A `required` section can never be disabled (in both modes).
 * 3. "draft": every section is checked with its draftSchema.
 *    "full":  ENABLED sections are checked with their full schema; disabled sections
 *             still use draftSchema, because their data is kept and must stay well-formed.
 * 4. Rules across sections (category.validateContent) run only when 1–3 found nothing,
 *    because they rely on the data already having the right shape.
 *
 * On success the returned content is the PARSED value: text trimmed, unknown keys
 * and unknown sections removed. Store that, not the raw input.
 */
export function validateContent<C extends AnyCategoryDefinition>(
  category: C,
  input: unknown,
  mode: ValidationMode,
): ContentValidationResult<CategoryContent<C>> {
  const record = isPlainObject(input) ? input : {};
  const issues: ContentIssue[] = [];
  const content: Record<string, SectionEntry<unknown>> = {};

  for (const section of category.sections) {
    const key = section.key;
    const entry = record[key];

    if (!isPlainObject(entry) || typeof entry["enabled"] !== "boolean") {
      issues.push({ path: `${key}.enabled`, section: key, message: "Data section tidak valid" });
      continue;
    }
    const enabled = entry["enabled"];
    if (section.required && !enabled) {
      issues.push({ path: `${key}.enabled`, section: key, message: "Section ini wajib aktif" });
    }

    const schema = mode === "full" && enabled ? section.schema : section.draftSchema;
    const result = schema.safeParse(entry["data"]);
    if (!result.success) {
      for (const issue of result.error.issues) {
        issues.push({ path: [key, ...issue.path.map(String)].join("."), section: key, message: issue.message });
      }
      continue;
    }
    content[key] = { enabled, data: result.data };
  }

  if (issues.length > 0) return { success: false, issues };

  const typed = content as CategoryContent<C>;
  const crossIssues = category.validateContent?.(typed, mode) ?? [];
  if (crossIssues.length > 0) return { success: false, issues: crossIssues };

  return { success: true, content: typed };
}

/** Content of a brand new invitation: every section with its default toggle and data. */
export function createDefaultContent<C extends AnyCategoryDefinition>(category: C): CategoryContent<C> {
  const content: Record<string, SectionEntry<unknown>> = {};
  for (const section of category.sections) {
    // A deep copy, so editing one invitation's content can never change the defaults.
    content[section.key] = { enabled: section.defaultEnabled, data: structuredClone(section.defaultData) };
  }
  return content as CategoryContent<C>;
}
