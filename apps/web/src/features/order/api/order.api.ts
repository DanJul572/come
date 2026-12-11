import type { CreateOrderInput, OrderCreated, PublicOrder, SimulateOrderInput } from "@come/shared";
import { apiRequest } from "@/shared/lib/http";

const base = (token: string) => `/public/orders/${encodeURIComponent(token)}`;

/** Online order endpoints (docs/features/16-pemesanan-online.md §7), called from the browser. */
export const orderApi = {
  create: (input: CreateOrderInput) => apiRequest<OrderCreated>("/public/orders", { method: "POST", body: input }),
  get: (token: string) => apiRequest<PublicOrder>(base(token)),
  /** Asks the gateway too (at most once per 10 s per order, rule 11). */
  check: (token: string) => apiRequest<PublicOrder>(`${base(token)}/check`, { method: "POST" }),
  simulate: (token: string, result: SimulateOrderInput["result"]) =>
    apiRequest<PublicOrder>(`${base(token)}/simulate`, { method: "POST", body: { result } }),
};
