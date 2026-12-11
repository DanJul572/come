"use client";

import {
  ORDER_CHECK_INTERVAL_MS,
  type CreateOrderInput,
  type PublicOrder,
  type SimulateOrderInput,
} from "@come/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { orderApi } from "../api/order.api";

export const orderKeys = {
  order: (token: string) => ["order", token] as const,
};

/**
 * The order page's data. While waiting for payment it asks the gateway every 10 seconds
 * (rule 11) and whenever the tab gets focus back, e.g. after paying in a banking app.
 */
export function useOrder(token: string) {
  return useQuery({
    queryKey: orderKeys.order(token),
    queryFn: () => orderApi.check(token),
    refetchInterval: (query) => (query.state.data?.status === "PENDING" ? ORDER_CHECK_INTERVAL_MS : false),
    refetchOnWindowFocus: true,
    retry: (count, error) => count < 2 && !("status" in error && error.status === 404),
  });
}

export function useCreateOrder() {
  return useMutation({ mutationFn: (input: CreateOrderInput) => orderApi.create(input) });
}

/** "Simulasikan …" with the mock gateway (rule 12). */
export function useSimulateOrder(token: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (result: SimulateOrderInput["result"]) => orderApi.simulate(token, result),
    onSuccess: (order: PublicOrder) => queryClient.setQueryData(orderKeys.order(token), order),
  });
}
