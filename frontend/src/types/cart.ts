import type { ProductStatus, ProductUnit } from "./api";

export interface CartItem {
  id: number;
  productId: number;
  title: string;
  imageUrl: string | null;
  pricePerUnit: number;
  unit: ProductUnit;
  quantity: number;
  lineTotal: number;
  availableStock: number;
  productStatus: ProductStatus;
  farmerId: number;
  farmerName: string;
}

export interface Cart {
  items: CartItem[];
  distinctItems: number;
  itemCount: number;
  subtotal: number;
}
