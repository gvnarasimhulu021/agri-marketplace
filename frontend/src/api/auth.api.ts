import type {
  AuthResponse,
  LoginPayload,
  OtpSentResponse,
  RegisterPayload,
  UserSummary,
  VerifyOtpPayload,
} from "../types/user";
import { api } from "./client";

export const authApi = {
  login: (payload: LoginPayload) => api.post<AuthResponse>("/auth/login", payload),
  register: (payload: RegisterPayload) => api.post<AuthResponse>("/auth/register", payload),
  requestOtp: (payload: RegisterPayload) => api.post<OtpSentResponse>("/auth/request-otp", payload),
  verifyOtp: (payload: VerifyOtpPayload) => api.post<AuthResponse>("/auth/verify-otp", payload),
  me: () => api.get<UserSummary>("/auth/me"),
};
