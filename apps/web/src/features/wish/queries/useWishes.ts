import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { wishApi, type WishListParams, type WishScope } from "../api/wish.api";
import { wishKeys } from "./keys";

/** One page of wishes (from 1024 px, numbered pages). The previous page stays on screen while the next loads. */
export function useWishes(scope: WishScope, params: WishListParams, enabled = true) {
  return useQuery({
    queryKey: wishKeys.page(scope, params),
    queryFn: () => wishApi.list(scope, params),
    placeholderData: keepPreviousData,
    enabled,
  });
}

/** Wishes page after page, for the cards below 1024 px (docs/features/17-ucapan.md rule 28). */
export function useWishesInfinite(scope: WishScope, params: Omit<WishListParams, "page">, enabled = true) {
  return useInfiniteQuery({
    queryKey: wishKeys.infinite(scope, params),
    queryFn: ({ pageParam }) => wishApi.list(scope, { ...params, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page * last.pageSize < last.total ? last.page + 1 : undefined),
    placeholderData: keepPreviousData,
    enabled,
  });
}

/** "32 ucapan · 2 disembunyikan" (rule 29): every wish of the invitation, whatever the filter. */
export function useWishSummary(scope: WishScope) {
  return useQuery({ queryKey: wishKeys.summary(scope), queryFn: () => wishApi.summary(scope) });
}
