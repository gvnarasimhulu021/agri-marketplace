import type { PageResponse, ProductCategory, ProductStatus } from "../types/api";
import type { Product, ProductRequest } from "../types/product";
import { api, buildQuery } from "./client";

export interface FarmerProductQuery {
  q?: string;
  category?: ProductCategory | "";
  status?: ProductStatus | "";
  page?: number;
  size?: number;
}

export const farmerProductsApi = {
  list: (query: FarmerProductQuery) =>
    api.get<PageResponse<Product>>(
      `/farmer/products${buildQuery({
        q: query.q,
        category: query.category,
        status: query.status,
        page: query.page,
        size: query.size,
      })}`,
    ),
  get: (id: number) => api.get<Product>(`/farmer/products/${id}`),
  create: (payload: ProductRequest) => api.post<Product>("/farmer/products", payload),
  update: (id: number, payload: ProductRequest) =>
    api.put<Product>(`/farmer/products/${id}`, payload),
  updateStock: (id: number, stockQuantity: number) =>
    api.patch<Product>(`/farmer/products/${id}/stock`, { stockQuantity }),
  remove: (id: number) => api.delete<void>(`/farmer/products/${id}`),
  uploadImage: (id: number, file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return api.upload<{ imageUrl: string }>(`/farmer/products/${id}/image`, formData);
  },
};
