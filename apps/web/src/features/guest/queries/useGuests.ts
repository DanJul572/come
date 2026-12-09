import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { guestApi, type GuestListParams, type GuestScope } from "../api/guest.api";
import { guestKeys } from "./keys";

/** One page of guests (desktop, numbered pages). The previous page stays on screen while the next loads. */
export function useGuests(scope: GuestScope, params: GuestListParams, enabled = true) {
  return useQuery({
    queryKey: guestKeys.page(scope, params),
    queryFn: () => guestApi.list(scope, params),
    placeholderData: keepPreviousData,
    enabled,
  });
}

/** Guests page after page, for "Muat lebih banyak" on phones (docs/features/08-tamu.md §8). */
export function useGuestsInfinite(scope: GuestScope, params: Omit<GuestListParams, "page">, enabled = true) {
  return useInfiniteQuery({
    queryKey: guestKeys.infinite(scope, params),
    queryFn: ({ pageParam }) => guestApi.list(scope, { ...params, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page * last.pageSize < last.total ? last.page + 1 : undefined),
    placeholderData: keepPreviousData,
    enabled,
  });
}
