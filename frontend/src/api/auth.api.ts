import type { AuthResponse, LoginPayload, RegisterPayload, UserSummary } from "../types/user";
import { api } from "./client";

export const authApi = {
  login: (payload: LoginPayload) => api.post<AuthResponse>("/auth/login", payload),
  register: (payload: RegisterPayload) => api.post<AuthResponse>("/auth/register", payload),
  me: () => api.get<UserSummary>("/auth/me"),
};
