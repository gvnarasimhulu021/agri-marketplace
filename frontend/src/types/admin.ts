import type { AccountStatus, OrderStatus, ProductCategory, ProductStatus, Role } from "./api";
import type { Order } from "./order";
import type { UserSummary } from "./user";

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  status: AccountStatus;
  farmName: string | null;
  farmAddress: string | null;
  city: string | null;
  state: string | null;
  createdAt: string;
  productCount: number | null;
  orderCount: number | null;
}

export interface AdminProduct {
  id: number;
  farmerId: number;
  farmerName: string;
  farmName: string | null;
  title: string;
  description: string | null;
  category: ProductCategory;
  categoryLabel: string;
  pricePerUnit: number;
  unit: string;
  stockQuantity: number;
  harvestLocation: string;
  imageUrl: string | null;
  status: ProductStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Dashboard {
  totalUsers: number;
  totalFarmers: number;
  totalBuyers: number;
  totalAdmins: number;
  totalProducts: number;
  activeProducts: number;
  blockedProducts: number;
  outOfStockProducts: number;
  totalOrders: number;
  codOrders: number;
  onlineOrders: number;
  pendingFarmerPayouts: number;
  ordersByStatus: Record<OrderStatus, number>;
  revenueDelivered: number;
  recentOrders: Order[];
  recentUsers: UserSummary[];
}
