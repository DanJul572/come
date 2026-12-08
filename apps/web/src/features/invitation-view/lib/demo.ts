import { getCategory, pickEnabledSections } from "@come/shared";
import { loadTemplate, type LoadedTemplate } from "@/templates/_core/registry";
import type { ViewContext } from "@/templates/_core/types";

/** Default of invitations.rsvp_max_pax (docs/02-model-data.md §2.5). */
const DEMO_RSVP_MAX_PAX = 2;

export interface DemoView {
  template: LoadedTemplate;
  content: Record<string, unknown>;
  ctx: ViewContext;
}

/**
 * Data of /demo/<template>. TEMPORARY (fitur 03): the content is the category's
 * `demoContent` from code. Fitur 07 replaces this with GET /api/public/demo/:templateSlug,
 * which returns the demo invitation the admin edits in the database (fitur 04).
 *
 * Every template in the registry has a demo, active or not (open question §11:
 * anyone with the link may open it). null = unknown template → 404.
 */
export async function getDemoView(templateSlug: string, guestName: string | null): Promise<DemoView | null> {
  const template = await loadTemplate(templateSlug);
  if (!template) return null;
  const category = getCategory(template.meta.categoryCode);
  if (!category) return null;

  return {
    template,
    content: pickEnabledSections(category.demoContent),
    ctx: {
      mode: "demo",
      guest: { name: guestName, code: null, registered: false },
      invitation: { slug: null, rsvpOpen: true, rsvpMaxPax: DEMO_RSVP_MAX_PAX },
    },
  };
}
