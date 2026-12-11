import { getSlugFormatError, type SlugAvailability } from "@come/shared";
import { useQuery } from "@tanstack/react-query";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { apiRequest } from "@/shared/lib/http";
import { invitationApi } from "../api/invitation.api";
import { invitationKeys } from "./keys";

export type SlugCheckState =
  | { state: "idle" }
  | { state: "checking" }
  | { state: "available" }
  | { state: "unavailable"; reason: string }
  | { state: "error" };

/**
 * Availability of a slug while the admin types (rule 4). The format is checked right
 * away in the browser; the API is asked only once typing pauses and the format is fine.
 *
 * @param initialSlug the invitation's current slug: shown as fine without asking.
 */
export function useSlugCheck(
  slug: string,
  { invitationId, initialSlug, portalToken }: { invitationId?: string; initialSlug?: string; portalToken?: string } = {},
): SlugCheckState {
  const normalized = slug.trim().toLowerCase();
  const debounced = useDebouncedValue(normalized, 400);
  const formatError = normalized === "" ? null : getSlugFormatError(normalized);
  const shouldAsk = normalized !== "" && formatError === null && normalized !== initialSlug;

  const query = useQuery({
    queryKey: portalToken ? ["portal", portalToken, "slug", debounced] : invitationKeys.slug(debounced, invitationId),
    // Fitur 15: the customer asks through the portal, which knows its own invitation.
    queryFn: ({ signal }) =>
      portalToken
        ? apiRequest<SlugAvailability>(
            `/portal/${encodeURIComponent(portalToken)}/check-slug?${new URLSearchParams({ slug: debounced })}`,
            { signal },
          )
        : invitationApi.checkSlug(debounced, invitationId, signal),
    enabled: shouldAsk && debounced === normalized,
    staleTime: 10_000,
  });

  if (normalized === "" || normalized === initialSlug) return { state: "idle" };
  if (formatError) return { state: "unavailable", reason: formatError };
  if (debounced !== normalized || query.isPending) return { state: "checking" };
  if (query.isError) return { state: "error" };
  return query.data.available
    ? { state: "available" }
    : { state: "unavailable", reason: query.data.reason ?? "Slug tidak bisa dipakai" };
}
