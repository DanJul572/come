"use client";

import { createContext, useContext } from "react";
import { NO_ISSUES, toIssuePath, type IndexedIssues } from "../../lib/content-paths";

/**
 * Problems found in the content, shared with every field of the editor:
 * - errors (red): block saving, or block activation;
 * - warnings (amber): only for the demo invitation, which is saved as a draft but
 *   whose enabled sections should be complete (rule 25).
 */
export interface EditorIssues {
  errors: IndexedIssues;
  warnings: IndexedIssues;
}

const IssuesContext = createContext<EditorIssues>({ errors: NO_ISSUES, warnings: NO_ISSUES });

export const IssuesProvider = IssuesContext.Provider;

export interface FieldIssue {
  message: string;
  severity: "error" | "warning";
}

function lookup({ errors, warnings }: EditorIssues, fieldName: string): FieldIssue | null {
  const path = toIssuePath(fieldName);
  const error = errors.byPath.get(path);
  if (error) return { message: error, severity: "error" };
  const warning = warnings.byPath.get(path);
  return warning ? { message: warning, severity: "warning" } : null;
}

/** The problem of one form field (by its form name, e.g. "acara.data.items.0.alamat"). */
export function useFieldIssue(fieldName: string): FieldIssue | null {
  return lookup(useContext(IssuesContext), fieldName);
}

/** Looks up problems of fields whose number is not fixed, e.g. each photo of a gallery. */
export function useIssueLookup(): (fieldName: string) => FieldIssue | null {
  const issues = useContext(IssuesContext);
  return (fieldName) => lookup(issues, fieldName);
}

/** Problems about a whole section (its toggle, or a rule across its fields). */
export function useSectionIssues(sectionKey: string) {
  const { errors, warnings } = useContext(IssuesContext);
  return {
    errorCount: errors.countBySection.get(sectionKey) ?? 0,
    warningCount: warnings.countBySection.get(sectionKey) ?? 0,
    errorMessages: errors.sectionMessages.get(sectionKey) ?? [],
    warningMessages: warnings.sectionMessages.get(sectionKey) ?? [],
  };
}
