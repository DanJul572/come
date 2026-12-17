import type { CatalogTemplate } from "@come/shared";
import { getTemplateAssetUrl } from "@come/shared";
import type { Metadata } from "next";

export const SITE_TITLE = "Datengin — Undangan Digital Pernikahan";
export const SITE_DESCRIPTION =
  "Undangan digital pernikahan yang elegan: link personal untuk setiap tamu, kirim lewat WhatsApp, RSVP dan rekap kehadiran otomatis.";

/**
 * Metadata of the landing page (docs/features/14-landing-katalog.md rules 10–11): indexable,
 * link preview with the default image of the first template in the catalog.
 */
export function buildLandingMetadata(catalog: CatalogTemplate[], appOrigin: string): Metadata {
  const first = catalog[0];
  const images = first ? [{ url: getTemplateAssetUrl(first.slug, "ogDefault"), width: 1200, height: 630 }] : undefined;
  return {
    metadataBase: new URL(appOrigin),
    title: { absolute: SITE_TITLE },
    description: SITE_DESCRIPTION,
    alternates: { canonical: "/" },
    openGraph: { title: SITE_TITLE, description: SITE_DESCRIPTION, url: "/", type: "website", images },
    twitter: { card: images ? "summary_large_image" : "summary", title: SITE_TITLE, description: SITE_DESCRIPTION },
  };
}

/** Paths in sitemap.xml (rule 10, fitur 18 rule 17). Demo pages are noindex, so they are left out. */
export const SITEMAP_PATHS = ["/", "/katalog", "/syarat-ketentuan", "/kebijakan-refund", "/kontak"] as const;

/**
 * Metadata of /katalog (docs/features/18-katalog-gaya.md rule 17): indexable, one canonical
 * address for every filter.
 */
export const CATALOG_METADATA: Metadata = {
  title: "Semua Template Undangan Pernikahan",
  description: "Semua template undangan digital pernikahan Datengin, bisa disaring menurut gaya. Buka demonya dan pesan.",
  alternates: { canonical: "/katalog" },
};
