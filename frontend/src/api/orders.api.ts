import type { PageResponse } from "../types/api";
import type { CheckoutPayload, CheckoutResponse, FarmerDashboard, Order } from "../types/order";
import { api, buildQuery } from "./client";

export interface OrderListQuery {
  status?: string;
  q?: string;
  from?: string;
  to?: string;
  page?: number;
  size?: number;
}

export const ordersApi = {
  checkout: (payload: CheckoutPayload) => api.post<CheckoutResponse>("/orders/checkout", payload),
  list: (query: OrderListQuery) =>
    api.get<PageResponse<Order>>(
      `/orders${buildQuery({ status: query.status, q: query.q, page: query.page, size: query.size })}`,
    ),
  get: (id: number) => api.get<Order>(`/orders/${id}`),
  cancel: (id: number, reason?: string) => api.patch<Order>(`/orders/${id}/cancel`, { reason }),

  farmerDashboard: () => api.get<FarmerDashboard>("/farmer/dashboard"),
  farmerOrders: (query: OrderListQuery) =>
    api.get<PageResponse<Order>>(
      `/farmer/orders${buildQuery({
        status: query.status,
        q: query.q,
        from: query.from,
        to: query.to,
        page: query.page,
        size: query.size,
      })}`,
    ),
  farmerOrder: (id: number) => api.get<Order>(`/farmer/orders/${id}`),
  farmerUpdateStatus: (id: number, status: string, note?: string) =>
    api.patch<Order>(`/farmer/orders/${id}/status`, { status, note }),
  farmerRemindAdminOfPayout: (id: number) =>
    api.post<Order>(`/farmer/orders/${id}/payout-reminder`),

  adminList: (query: OrderListQuery & { farmerId?: number; buyerId?: number }) =>
    api.get<PageResponse<Order>>(
      `/admin/orders${buildQuery({
        status: query.status,
        farmerId: query.farmerId,
        buyerId: query.buyerId,
        q: query.q,
        from: query.from,
        to: query.to,
        page: query.page,
        size: query.size,
      })}`,
    ),
  adminGet: (id: number) => api.get<Order>(`/admin/orders/${id}`),
  adminUpdateStatus: (id: number, status: string, note?: string) =>
    api.patch<Order>(`/admin/orders/${id}/status`, { status, note }),
};
