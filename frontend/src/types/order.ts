import type { OrderStatus, ProductUnit } from "./api";

export type PaymentStatus = "PENDING" | "PAID";
export type PayoutStatus = "NOT_APPLICABLE" | "PENDING_SETTLEMENT" | "SETTLED";

export interface OrderItem {
  id: number;
  productId: number;
  productTitle: string;
  unitPrice: number;
  unit: ProductUnit;
  quantity: number;
  lineTotal: number;
}

export interface OrderHistoryEntry {
  id: number;
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  changedByName: string | null;
  note: string | null;
  createdAt: string;
}

export interface Order {
  id: number;
  orderNumber: string;
  checkoutGroupId: string;
  status: OrderStatus;
  paymentMethod: string;
  paymentStatus: PaymentStatus;
  payoutStatus: PayoutStatus;
  payoutReference: string | null;
  payoutReminderAt: string | null;
  buyerId: number;
  buyerName: string;
  farmerId: number;
  farmerName: string;
  farmName: string | null;
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
  deliveryAddress: string;
  deliveryPhone: string;
  deliveryNotes: string | null;
  placedAt: string;
  deliveredAt: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
  history: OrderHistoryEntry[];
}

export interface CheckoutPayload {
  deliveryAddress: string;
  deliveryPhone: string;
  deliveryNotes?: string;
}

export interface CheckoutResponse {
  orders: Order[];
  checkoutGroupId: string;
}

export interface FarmerDashboard {
  activeProducts: number;
  totalProducts: number;
  totalOrders: number;
  pendingOrders: number;
  deliveredOrders: number;
  revenueDelivered: number;
  unsettledOnlinePaymentCount: number;
  unsettledOnlinePaymentAmount: number;
}
