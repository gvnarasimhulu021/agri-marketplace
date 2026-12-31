import type { MessageResponse } from "../types/user";
import { api } from "./client";

export const usersApi = {
  deleteMyAccount: () => api.delete<MessageResponse>("/users/me"),
};
