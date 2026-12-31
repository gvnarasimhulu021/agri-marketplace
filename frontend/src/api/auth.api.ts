import type {
  AuthResponse,
  ForgotPasswordPayload,
  LoginPayload,
  MessageResponse,
  OtpSentResponse,
  RegisterPayload,
  ResetPasswordPayload,
  UserSummary,
  VerifyOtpPayload,
} from "../types/user";
import { api } from "./client";

export const authApi = {
  login: (payload: LoginPayload) => api.post<AuthResponse>("/auth/login", payload),
  register: (payload: RegisterPayload) => api.post<AuthResponse>("/auth/register", payload),
  requestOtp: (payload: RegisterPayload) => api.post<OtpSentResponse>("/auth/request-otp", payload),
  verifyOtp: (payload: VerifyOtpPayload) => api.post<AuthResponse>("/auth/verify-otp", payload),
  requestPasswordResetOtp: (payload: ForgotPasswordPayload) =>
    api.post<OtpSentResponse>("/auth/forgot-password/request-otp", payload),
  resetPassword: (payload: ResetPasswordPayload) =>
    api.post<MessageResponse>("/auth/forgot-password/reset", payload),
  me: () => api.get<UserSummary>("/auth/me"),
};
