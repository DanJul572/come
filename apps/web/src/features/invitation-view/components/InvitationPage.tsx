import type { PublicInvitationResult } from "@come/shared";
import { InvitationRenderer } from "@/templates/_core/InvitationRenderer";
import { loadTemplate } from "@/templates/_core/registry";
import type { ViewMode } from "@/templates/_core/types";
import { resolveGuest, wishesPagePath } from "../lib/guest";
import { ModeRibbon } from "./ModeRibbon";
import { StatusPage } from "./StatusPage";

const CLOSED_KIND = { inactive: "inactive", ended: "ended", unavailable: "unavailable" } as const;

interface InvitationPageProps {
  result: PublicInvitationResult;
  mode: ViewMode;
  /** The tidied ?to= name, or null. */
  freeName: string | null;
  /** The token of /preview/<token>, for the preview's own wish list endpoint (fitur 17 rule 18). */
  previewToken?: string;
}

/**
 * Chooses what an invitation URL shows (docs/features/07-tampilan-undangan.md §6–§7): a
 * status page, or the invitation drawn with its template. Demo and preview get their
 * ribbon. Server component.
 */
export async function InvitationPage({ result, mode, freeName, previewToken }: InvitationPageProps) {
  if (result.view !== "invitation") {
    return <StatusPage kind={CLOSED_KIND[result.view]} title={result.pageTitle} />;
  }

  // The API already checked the template; this only fails if web and API run different code.
  const template = await loadTemplate(result.templateSlug);
  if (!template) return <StatusPage kind="unavailable" title={result.og.title} />;

  return (
    <>
      {mode === "public" ? null : <ModeRibbon mode={mode} />}
      <InvitationRenderer
        template={template}
        content={result.content}
        music={result.music}
        ctx={{
          mode,
          guest: resolveGuest(result.guest, freeName),
          invitation: { slug: result.slug, rsvpOpen: result.rsvp.open, rsvpMaxPax: result.rsvp.maxPax },
          wishes: result.wishes
            ? { ...result.wishes, pagePath: wishesPagePath(mode, result.slug, previewToken ?? null) }
            : null,
        }}
      />
    </>
  );
}
