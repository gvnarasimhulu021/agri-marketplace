import type { AccountStatus, PageResponse, ProductCategory, ProductStatus, Role } from "../types/api";
import type { Dashboard } from "../types/admin";
import type { Order } from "../types/order";
import type { Product } from "../types/product";
import { api, buildQuery } from "./client";

export interface AdminUserQuery {
  role?: Role | "";
  status?: AccountStatus | "";
  q?: string;
  page?: number;
  size?: number;
}

export interface AdminProductQuery {
  q?: string;
  category?: ProductCategory | "";
  farmerId?: number;
  status?: ProductStatus | "";
  page?: number;
  size?: number;
}

export const adminApi = {
  dashboard: () => api.get<Dashboard>("/admin/dashboard"),
  users: (query: AdminUserQuery) =>
    api.get<PageResponse<import("../types/admin").AdminUser>>(
      `/admin/users${buildQuery({
        role: query.role,
        status: query.status,
        q: query.q,
        page: query.page,
        size: query.size,
      })}`,
    ),
  user: (id: number) => api.get<import("../types/admin").AdminUser>(`/admin/users/${id}`),
  updateUserStatus: (id: number, status: AccountStatus, reason?: string) =>
    api.patch<import("../types/admin").AdminUser>(`/admin/users/${id}/status`, { status, reason }),
  blockUser: (id: number) => api.delete<void>(`/admin/users/${id}`),
  products: (query: AdminProductQuery) =>
    api.get<PageResponse<Product>>(
      `/admin/products${buildQuery({
        q: query.q,
        category: query.category,
        farmerId: query.farmerId,
        status: query.status,
        page: query.page,
        size: query.size,
      })}`,
    ),
  updateProductStatus: (id: number, status: "ACTIVE" | "BLOCKED") =>
    api.patch<Product>(`/admin/products/${id}/status`, { status }),

  adminList: (query: {
    status?: string;
    farmerId?: number;
    buyerId?: number;
    q?: string;
    from?: string;
    to?: string;
    page?: number;
    size?: number;
  }) =>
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
