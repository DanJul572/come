import type { ApiSuccessBody, PublicInvitationResult, PublicInvitationView } from "@come/shared";
import { cache } from "react";
import { getServerEnv } from "@/shared/lib/server-env";

/**
 * Server-side calls to the public API (docs/features/07-tampilan-undangan.md §9). Used by
 * server components only: the browser never calls these endpoints.
 *
 * Wrapped in React's cache(): generateMetadata and the page ask for the same data during
 * one request, and only one API call is made. Nothing is cached BETWEEN requests (rule 3).
 *
 * @returns the data, or null when the API answers 404.
 */
async function getPublic<T>(path: string): Promise<T | null> {
  const { apiInternalUrl } = getServerEnv();
  const response = await fetch(`${apiInternalUrl}/api/public${path}`, { cache: "no-store" });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`GET /api/public${path} failed with HTTP ${response.status}`);
  return ((await response.json()) as ApiSuccessBody<T>).data;
}

/** /<slug>?g=<code> */
export const getPublicInvitation = cache((slug: string, guestCode: string | null) => {
  const query = guestCode ? `?${new URLSearchParams({ g: guestCode })}` : "";
  return getPublic<PublicInvitationResult>(`/invitations/${encodeURIComponent(slug)}${query}`);
});

/** /preview/<token> */
export const getPreviewInvitation = cache((token: string) =>
  getPublic<PublicInvitationResult>(`/preview/${encodeURIComponent(token)}`),
);

/** /demo/<template> */
export const getDemoInvitation = cache((templateSlug: string) =>
  getPublic<PublicInvitationView>(`/demo/${encodeURIComponent(templateSlug)}`),
);
