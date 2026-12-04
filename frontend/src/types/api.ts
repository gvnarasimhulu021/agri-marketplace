export type Role = "ADMIN" | "FARMER" | "BUYER";
export type AccountStatus = "PENDING" | "ACTIVE" | "BLOCKED";

export type ProductCategory =
  | "VEGETABLES"
  | "FRUITS"
  | "GRAINS"
  | "SEEDS"
  | "PULSES"
  | "DAIRY"
  | "OTHER";

export type ProductUnit = "KG" | "QUINTAL" | "DOZEN" | "PIECE" | "LITRE" | "BUNCH";

export type ProductStatus = "ACTIVE" | "OUT_OF_STOCK" | "BLOCKED";

export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "CANCELLED"
  | "REJECTED";

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

export interface ApiFieldErrors {
  [field: string]: string;
}
