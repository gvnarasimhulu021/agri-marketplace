import type { Cart } from "../types/cart";
import { api } from "./client";

export const cartApi = {
  get: () => api.get<Cart>("/cart"),
  add: (productId: number, quantity: number) =>
    api.post<Cart>("/cart/items", { productId, quantity }),
  update: (itemId: number, quantity: number) =>
    api.patch<Cart>(`/cart/items/${itemId}`, { quantity }),
  remove: (itemId: number) => api.delete<Cart>(`/cart/items/${itemId}`),
  clear: () => api.delete<void>("/cart"),
};
