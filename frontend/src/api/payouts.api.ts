import type { PayoutStatus } from "../types/order";
import { api, buildQuery } from "./client";

export interface PayoutDetails {
  payoutAccountName: string | null;
  payoutUpiId: string | null;
  payoutBankName: string | null;
  payoutAccountNumber: string | null;
  payoutIfscCode: string | null;
}

export interface SettlementOrder {
  orderId: number;
  orderNumber: string;
  orderTotal: number;
  payableAmount: number;
  farmerId: number;
  farmerName: string;
  farmerPhone: string | null;
  payoutUpiId: string | null;
  payoutAccountName: string | null;
  payoutBankName: string | null;
  payoutAccountNumber: string | null;
  payoutIfscCode: string | null;
  payoutStatus: PayoutStatus;
  payoutReference: string | null;
  payoutReminderAt: string | null;
  settledAt: string | null;
}

export interface SettlementsResponse {
  orders: SettlementOrder[];
  totalCollectedOnline: number;
  pendingFarmerPayouts: number;
  totalSettled: number;
}

export const payoutsApi = {
  farmerDetails: () => api.get<PayoutDetails>("/farmer/payout-details"),
  updateFarmerDetails: (payload: PayoutDetails) =>
    api.put<PayoutDetails>("/farmer/payout-details", payload),
  adminSettlements: (status?: PayoutStatus) =>
    api.get<SettlementsResponse>(`/admin/settlements${buildQuery({ status })}`),
  adminSettlement: (orderId: number) => api.get<SettlementOrder>(`/admin/settlements/${orderId}`),
  markSettled: (orderId: number, payoutReference: string) =>
    api.post<SettlementOrder>(`/admin/settlements/${orderId}/settle`, { payoutReference }),
};
