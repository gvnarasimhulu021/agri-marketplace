import type { AccountStatus, Role } from "./api";

export interface UserSummary {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  status: AccountStatus;
  farmName: string | null;
  city: string | null;
  state: string | null;
}

export interface AuthResponse {
  /** Null when a farmer registration needs administrator approval. */
  token: string | null;
  tokenType: string;
  expiresIn: number;
  user: UserSummary;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  phone?: string;
  role: "FARMER" | "BUYER";
  farmName?: string;
  farmAddress?: string;
  city?: string;
  state?: string;
}

export interface OtpSentResponse {
  email: string;
  expiresInSeconds: number;
  resendAfterSeconds: number;
}

export interface VerifyOtpPayload {
  email: string;
  otp: string;
  registration?: RegisterPayload;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ResetPasswordPayload {
  email: string;
  otp: string;
  newPassword: string;
}

export interface MessageResponse {
  message: string;
}
