import type { PageResponse } from "../types/api";
import type { FacetOption, Product, ProductCard, ProductQuery } from "../types/product";
import { api, buildQuery } from "./client";

export interface PublicProductQuery extends ProductQuery {
  farmerId?: number;
}

export const productsApi = {
  search: (query: PublicProductQuery) =>
    api.get<PageResponse<ProductCard>>(
      `/products${buildQuery({
        q: query.q,
        category: query.category,
        location: query.location,
        minPrice: query.minPrice,
        maxPrice: query.maxPrice,
        farmerId: query.farmerId,
        sort: query.sort,
        page: query.page,
        size: query.size,
      })}`,
    ),
  get: (id: number) => api.get<Product>(`/products/${id}`),
  categories: () => api.get<FacetOption[]>("/products/categories"),
  locations: () => api.get<FacetOption[]>("/products/locations"),
};
