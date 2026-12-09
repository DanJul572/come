import type { PublicInvitationResult } from "@come/shared";
import type { Metadata } from "next";

/** Invitations are private: never in search results (rule 5). Demo and preview too (§4). */
export const NO_INDEX: Metadata["robots"] = { index: false, follow: false };

/**
 * <title> and link preview of an invitation page (docs/features/07-tampilan-undangan.md
 * rule 4, questionnaire 07 C1–C3). Never contains the guest's name, so every guest's
 * link shows the same preview.
 *
 * @param appOrigin e.g. "https://domain.com": og:image and og:url must be full URLs.
 * @param path the page's own path WITHOUT ?g= / ?to=, e.g. "/budi-ani".
 */
export function buildInvitationMetadata(result: PublicInvitationResult, appOrigin: string, path: string): Metadata {
  const base: Metadata = { metadataBase: new URL(appOrigin), robots: NO_INDEX };

  if (result.view !== "invitation") {
    // Status pages (questionnaire 07 B2): the title only, no photo.
    return {
      ...base,
      title: { absolute: result.pageTitle },
      openGraph: { title: result.pageTitle, url: path, type: "website" },
      twitter: { card: "summary", title: result.pageTitle },
    };
  }

  const { og } = result;
  const image = { url: og.image, width: og.imageWidth, height: og.imageHeight };
  return {
    ...base,
    title: { absolute: og.title },
    description: og.description,
    openGraph: { title: og.title, description: og.description, url: path, type: "website", images: [image] },
    twitter: { card: "summary_large_image", title: og.title, description: og.description, images: [og.image] },
  };
}

/** Metadata of a page whose invitation does not exist (the not-found page follows). */
export const NOT_FOUND_METADATA: Metadata = { title: { absolute: "Undangan tidak ditemukan" }, robots: NO_INDEX };
