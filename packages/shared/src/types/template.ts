/** API response shapes of the template endpoints (docs/features/03-template.md §7). */

/** One row of GET /api/admin/templates and the response of PUT /api/admin/templates/:slug. */
export interface TemplateSummary {
  slug: string;
  name: string;
  categoryCode: string;
  /** Label of the category, or the code itself if the category was removed from code. */
  categoryLabel: string;
  /** Rupiah. 0 for a template that was just added by the sync. */
  price: number;
  /** Can be chosen for a NEW invitation (together with isAvailable). */
  isActive: boolean;
  /** false = the template was removed from code; invitations using it need attention. */
  isAvailable: boolean;
  /** Invitations that use this template. Always 0 until fitur 04 (invitations) exists. */
  usedCount: number;
  /** Full link of the demo page, e.g. https://domain.com/demo/elegan-01. */
  demoUrl: string;
  /** Picture of the cover, or null when the template is no longer in code. */
  thumbnailUrl: string | null;
}
