"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { orderAdminApi, type OrderListFilter } from "../api/order.admin.api";

/** One page of the admin's order list; the previous page stays visible while the next loads. */
export function useAdminOrders(filter: OrderListFilter) {
  return useQuery({
    queryKey: ["admin", "orders", filter],
    queryFn: () => orderAdminApi.list(filter),
    placeholderData: keepPreviousData,
  });
}
