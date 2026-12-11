import type { ApiSuccessBody, CatalogResponse, CatalogTemplate } from "@come/shared";
import { cache } from "react";
import { getServerEnv } from "@/shared/lib/server-env";

/**
 * The public catalog (docs/features/14-landing-katalog.md §7), read on the Next.js server
 * on every request (rule 8). React's cache() shares one API call between
 * generateMetadata and the page of the same request.
 */
export const getCatalogResponse = cache(async (): Promise<CatalogResponse> => {
  const { apiInternalUrl } = getServerEnv();
  const response = await fetch(`${apiInternalUrl}/api/public/templates`, { cache: "no-store" });
  if (!response.ok) throw new Error(`GET /api/public/templates failed with HTTP ${response.status}`);
  return ((await response.json()) as ApiSuccessBody<CatalogResponse>).data;
});

export async function getCatalog(): Promise<CatalogTemplate[]> {
  return (await getCatalogResponse()).items;
}

/** Fitur 16: the API has a payment gateway, so "Pesan" opens the online checkout. */
export async function isOnlineOrderOn(): Promise<boolean> {
  return (await getCatalogResponse()).onlineOrder;
}

/** One template of the catalog, or null when it is not for sale (inactive or unknown). */
export async function getCatalogTemplate(slug: string): Promise<CatalogTemplate | null> {
  return (await getCatalog()).find((template) => template.slug === slug) ?? null;
}
