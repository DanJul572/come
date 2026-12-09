import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { rsvpApi, type RsvpListParams, type RsvpScope } from "../api/rsvp.api";
import { rsvpKeys } from "./keys";

/** One page of RSVPs (desktop, numbered pages). The previous page stays on screen while the next loads. */
export function useRsvps(scope: RsvpScope, params: RsvpListParams, enabled = true) {
  return useQuery({
    queryKey: rsvpKeys.page(scope, params),
    queryFn: () => rsvpApi.list(scope, params),
    placeholderData: keepPreviousData,
    enabled,
  });
}

/** RSVPs page after page, for "Muat lebih banyak" below 1024 px (docs/features/09-rsvp.md rule 17). */
export function useRsvpsInfinite(scope: RsvpScope, params: Omit<RsvpListParams, "page">, enabled = true) {
  return useInfiniteQuery({
    queryKey: rsvpKeys.infinite(scope, params),
    queryFn: ({ pageParam }) => rsvpApi.list(scope, { ...params, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page * last.pageSize < last.total ? last.page + 1 : undefined),
    placeholderData: keepPreviousData,
    enabled,
  });
}

/** The recap cards: every RSVP of the invitation, whatever the filter. */
export function useRsvpSummary(scope: RsvpScope) {
  return useQuery({ queryKey: rsvpKeys.summary(scope), queryFn: () => rsvpApi.summary(scope) });
}
