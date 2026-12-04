import type { OrderStatus, ProductCategory, ProductStatus, ProductUnit } from "../types/api";

export const CATEGORY_OPTIONS: { value: ProductCategory; label: string }[] = [
  { value: "VEGETABLES", label: "Vegetables" },
  { value: "FRUITS", label: "Fruits" },
  { value: "GRAINS", label: "Grains" },
  { value: "SEEDS", label: "Seeds" },
  { value: "PULSES", label: "Pulses" },
  { value: "DAIRY", label: "Dairy" },
  { value: "OTHER", label: "Other" },
];

export const UNIT_OPTIONS: { value: ProductUnit; label: string }[] = [
  { value: "KG", label: "per kg" },
  { value: "QUINTAL", label: "per quintal" },
  { value: "DOZEN", label: "per dozen" },
  { value: "PIECE", label: "per piece" },
  { value: "LITRE", label: "per litre" },
  { value: "BUNCH", label: "per bunch" },
];

export const UNIT_SHORT: Record<ProductUnit, string> = {
  KG: "kg",
  QUINTAL: "quintal",
  DOZEN: "dozen",
  PIECE: "piece",
  LITRE: "litre",
  BUNCH: "bunch",
};

export const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "title", label: "Name A–Z" },
] as const;

export const ORDER_STATUS_OPTIONS: { value: OrderStatus; label: string }[] = [
  { value: "PENDING", label: "Pending" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "OUT_FOR_DELIVERY", label: "Out for delivery" },
  { value: "DELIVERED", label: "Delivered" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "REJECTED", label: "Rejected" },
];

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  REJECTED: "Rejected",
};

export const PRODUCT_STATUS_LABEL: Record<ProductStatus, string> = {
  ACTIVE: "Active",
  OUT_OF_STOCK: "Out of stock",
  BLOCKED: "Blocked",
};

export const PAGE_SIZE = 12;
export const DELIVERY_FEE = 49;
export const FREE_DELIVERY_THRESHOLD = 500;

export function categoryLabel(category: ProductCategory): string {
  return CATEGORY_OPTIONS.find((option) => option.value === category)?.label ?? category;
}
