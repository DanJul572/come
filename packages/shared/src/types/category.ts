/** API response shapes of the category endpoints (docs/features/02-kategori-section.md §8). */

/** One row of GET /api/admin/categories. */
export interface CategorySummary {
  code: string;
  label: string;
  sectionCount: number;
  /** Templates of this category in the code registry (inactive ones included). */
  templateCount: number;
  /** The category's demo invitation, created at API start; null only before that ran. */
  demoInvitationId: string | null;
}

/** Read-only view of a section for the admin. */
export interface SectionSummary {
  key: string;
  label: string;
  description: string | null;
  required: boolean;
  defaultEnabled: boolean;
}

/** GET /api/admin/categories/:code */
export interface CategoryDetail extends CategorySummary {
  sections: SectionSummary[];
  defaultWaMessage: string;
  /** Last time an admin changed the default message; null while it is the initial text. */
  defaultWaMessageEdit: { at: string; byName: string } | null;
}
