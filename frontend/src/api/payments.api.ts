import { api } from "./client";
import type { CheckoutPayload, CheckoutResponse } from "../types/order";

export interface RazorpayOrder {
  razorpayOrderId: string;
  amount: number;
  currency: string;
  keyId: string;
  checkoutGroupId: string;
}

export interface RazorpayVerification {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
  checkoutGroupId: string;
}

export const paymentsApi = {
  createRazorpayOrder: (payload: CheckoutPayload) =>
    api.post<RazorpayOrder>("/payments/razorpay/create-order", payload),
  verifyRazorpayPayment: (payload: RazorpayVerification) =>
    api.post<CheckoutResponse>("/payments/razorpay/verify", payload),
};
