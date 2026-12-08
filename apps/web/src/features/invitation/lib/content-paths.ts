import type { ApiErrorDetail, ContentIssue } from "@come/shared";

/**
 * The content editor keeps `invitations.content` as one form, so its field names
 * include the `data` level ("acara.data.items.0.alamat"). Validation issues leave it
 * out ("acara.items.0.alamat", docs/features/04-undangan.md §7). These helpers convert.
 */

/** "acara.data.items.0.alamat" → "acara.items.0.alamat"; "cover.enabled" stays as is. */
export function toIssuePath(fieldName: string): string {
  return fieldName.replace(/^([^.]+)\.data(?=\.|$)/, "$1");
}

/** The section key of a field name or issue path: its first segment. */
export function sectionOf(path: string): string {
  return path.split(".")[0] ?? "";
}

/** Validation details of a 422 response that belong to a content section. */
export function contentIssuesOf(details: ApiErrorDetail[]): ContentIssue[] {
  return details.flatMap((detail) =>
    detail.section ? [{ path: detail.path, section: detail.section, message: detail.message }] : [],
  );
}

/**
 * Issues indexed for the form: the message of each path (the first one wins), the
 * number of issues per section, and the problems about a section as a whole (its
 * toggle, or a rule like "isi minimal satu") which no single field shows.
 */
export interface IndexedIssues {
  byPath: ReadonlyMap<string, string>;
  countBySection: ReadonlyMap<string, number>;
  sectionMessages: ReadonlyMap<string, string[]>;
}

export function indexIssues(issues: readonly ContentIssue[]): IndexedIssues {
  const byPath = new Map<string, string>();
  const countBySection = new Map<string, number>();
  const sectionMessages = new Map<string, string[]>();
  for (const issue of issues) {
    if (!byPath.has(issue.path)) byPath.set(issue.path, issue.message);
    countBySection.set(issue.section, (countBySection.get(issue.section) ?? 0) + 1);
    if (issue.path === issue.section || issue.path === `${issue.section}.enabled`) {
      sectionMessages.set(issue.section, [...(sectionMessages.get(issue.section) ?? []), issue.message]);
    }
  }
  return { byPath, countBySection, sectionMessages };
}

export const NO_ISSUES: IndexedIssues = indexIssues([]);

/** Same issues in the same order (to skip re-rendering while the admin types). */
export function sameIssues(a: readonly ContentIssue[], b: readonly ContentIssue[]): boolean {
  return (
    a.length === b.length &&
    a.every((issue, index) => issue.path === b[index]?.path && issue.message === b[index]?.message)
  );
}
