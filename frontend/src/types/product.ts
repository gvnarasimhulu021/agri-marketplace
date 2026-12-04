import type { ProductCategory, ProductStatus, ProductUnit } from "./api";

export interface FacetOption {
  value: string;
  label: string;
  count: number;
}

export interface ProductCard {
  id: number;
  farmerId: number;
  farmerName: string;
  farmName: string | null;
  title: string;
  category: ProductCategory;
  categoryLabel: string;
  pricePerUnit: number;
  unit: ProductUnit;
  stockQuantity: number;
  harvestLocation: string;
  imageUrl: string | null;
  status: ProductStatus;
  createdAt: string;
}

export interface Product extends ProductCard {
  description: string | null;
  updatedAt: string;
}

export interface ProductRequest {
  title: string;
  description?: string;
  category: ProductCategory;
  pricePerUnit: number;
  unit: ProductUnit;
  stockQuantity: number;
  harvestLocation: string;
  imageUrl?: string;
}

export interface ProductQuery {
  q?: string;
  category?: ProductCategory | "";
  location?: string;
  minPrice?: number | "";
  maxPrice?: number | "";
  farmerId?: number;
  sort?: "newest" | "price_asc" | "price_desc" | "title";
  page?: number;
  size?: number;
}
