import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { guestApi, type GuestListParams, type GuestScope } from "../api/guest.api";
import { guestKeys } from "./keys";

/**
 * The newest guest, for the WhatsApp message preview (docs/features/10-whatsapp.md §8).
 * undefined while loading, null when there are no guests.
 */
export function useLatestGuest(scope: GuestScope) {
  const query = useQuery({
    queryKey: guestKeys.page(scope, { page: 1, pageSize: 1 }),
    queryFn: () => guestApi.list(scope, { page: 1, pageSize: 1 }),
  });
  return query.isPending ? undefined : (query.data?.items[0] ?? null);
}

/** One page of guests (desktop, numbered pages). The previous page stays on screen while the next loads. */
export function useGuests(scope: GuestScope, params: GuestListParams, enabled = true) {
  return useQuery({
    queryKey: guestKeys.page(scope, params),
    queryFn: () => guestApi.list(scope, params),
    placeholderData: keepPreviousData,
    // Coming back from WhatsApp must not reorder the list (docs/features/10-whatsapp.md rule 19).
    refetchOnWindowFocus: false,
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
    // Coming back from WhatsApp must not reorder the list (docs/features/10-whatsapp.md rule 19).
    refetchOnWindowFocus: false,
    enabled,
  });
}
