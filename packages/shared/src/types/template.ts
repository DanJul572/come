/** API response shapes of the template endpoints (docs/features/03-template.md §7). */

import type { TemplateStyle } from "../categories";

/** One row of GET /api/admin/templates and the response of PUT /api/admin/templates/:slug. */
export interface TemplateSummary {
  slug: string;
  name: string;
  categoryCode: string;
  /** Label of the category, or the code itself if the category was removed from code. */
  categoryLabel: string;
  /** Styles from code, main style first; empty when the template is no longer in code (fitur 18). */
  styles: TemplateStyle[];
  /** Rupiah. 0 for a template that was just added by the sync. */
  price: number;
  /** Can be chosen for a NEW invitation (together with isAvailable). */
  isActive: boolean;
  /** Shown on the landing page (fitur 18 rules 6–9). Kept while inactive, removed with the code. */
  isFeatured: boolean;
  /** false = the template was removed from code; invitations using it need attention. */
  isAvailable: boolean;
  /** Invitations (not the demo) that use this template. */
  usedCount: number;
  /** Full link of the demo page, e.g. https://domain.com/demo/elegan-01. */
  demoUrl: string;
  /** Picture of the cover, or null when the template is no longer in code. */
  thumbnailUrl: string | null;
}

/**
 * One template of the public catalog, GET /api/public/templates
 * (docs/features/14-landing-katalog.md §7). Only what a visitor may see.
 */
export interface CatalogTemplate {
  slug: string;
  name: string;
  categoryCode: string;
  categoryLabel: string;
  /** Styles from code, main style first (docs/features/18-katalog-gaya.md rule 3). */
  styles: TemplateStyle[];
  /** Chosen by the admin for the landing page (docs/features/18-katalog-gaya.md rule 9). */
  isFeatured: boolean;
  /** Rupiah, always > 0 (an active template has a price). */
  price: number;
  /** Relative to the site, e.g. /templates/elegan-01/thumbnail.jpg. */
  thumbnailUrl: string;
  /** Relative to the site, e.g. /demo/elegan-01. */
  demoPath: string;
}

export interface CatalogResponse {
  items: CatalogTemplate[];
  /** A payment gateway is set up: "Pesan" opens the online checkout, otherwise WhatsApp (fitur 16). */
  onlineOrder: boolean;
}
