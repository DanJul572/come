import type { AdminOrderPage, OrderStatus } from "@come/shared";
import { apiRequest } from "@/shared/lib/http";

export interface OrderListFilter {
  status?: OrderStatus | undefined;
  q?: string | undefined;
  page?: number | undefined;
  pageSize?: number | undefined;
}

/** GET /api/admin/orders (docs/features/16-pemesanan-online.md rule 21). View only. */
export const orderAdminApi = {
  list: (filter: OrderListFilter = {}) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(filter)) {
      if (value !== undefined && value !== "") params.set(key, String(value));
    }
    const query = params.size > 0 ? `?${params}` : "";
    return apiRequest<AdminOrderPage>(`/admin/orders${query}`);
  },
};
