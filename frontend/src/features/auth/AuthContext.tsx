import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AUTH_EVENT, clearSession, getStoredUser, getToken, storeSession, storeUser } from "../../api/client";
import { authApi } from "../../api/auth.api";
import type {
  AuthResponse,
  LoginPayload,
  RegisterPayload,
  UserSummary,
  VerifyOtpPayload,
} from "../../types/user";
import { useToast } from "../../components/ui/Toast";

interface AuthContextValue {
  user: UserSummary | null;
  initialising: boolean;
  login: (payload: LoginPayload) => Promise<UserSummary>;
  register: (payload: RegisterPayload) => Promise<AuthResponse>;
  verifyOtp: (payload: VerifyOtpPayload) => Promise<AuthResponse>;
  logout: () => void;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserSummary | null>(() => getStoredUser());
  const [initialising, setInitialising] = useState<boolean>(() => Boolean(getToken()));
  const queryClient = useQueryClient();
  const toast = useToast();

  useEffect(() => {
    let cancelled = false;
    if (!getToken()) {
      setInitialising(false);
      return;
    }
    authApi
      .me()
      .then((current) => {
        if (cancelled) return;
        setUser(current);
        storeUser(current);
      })
      .catch(() => {
        if (cancelled) return;
        setUser(null);
        clearSession();
      })
      .finally(() => {
        if (!cancelled) setInitialising(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const onAuthEvent = (event: Event) => {
      const detail = (event as CustomEvent<{ reason?: string }>).detail;
      setUser(null);
      queryClient.clear();
      if (detail?.reason === "ACCOUNT_BLOCKED") {
        toast.error("Your account has been blocked. Please contact the administrator.");
      } else if (detail?.reason === "ACCOUNT_PENDING") {
        toast.error("Your account is awaiting administrator approval.");
      } else {
        toast.error("Your session expired. Please sign in again.");
      }
    };
    window.addEventListener(AUTH_EVENT, onAuthEvent);
    return () => window.removeEventListener(AUTH_EVENT, onAuthEvent);
  }, [queryClient, toast]);

  const login = useCallback(async (payload: LoginPayload) => {
    const response = await authApi.login(payload);
    if (!response.token) {
      throw new Error("This account is not active yet.");
    }
    storeSession(response.token, response.user);
    setUser(response.user);
    return response.user;
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    const response = await authApi.register(payload);
    if (response.token) {
      storeSession(response.token, response.user);
      setUser(response.user);
    }
    return response;
  }, []);

  const verifyOtp = useCallback(async (payload: VerifyOtpPayload) => {
    const response = await authApi.verifyOtp(payload);
    if (response.token) {
      storeSession(response.token, response.user);
      setUser(response.user);
    }
    return response;
  }, []);

  const logout = useCallback(() => {
    clearSession();
    setUser(null);
    queryClient.clear();
  }, [queryClient]);

  const refresh = useCallback(async () => {
    const current = await authApi.me();
    setUser(current);
    storeUser(current);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, initialising, login, register, verifyOtp, logout, refresh }),
    [user, initialising, login, register, verifyOtp, logout, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}

export function homeForRole(role: UserSummary["role"]): string {
  if (role === "ADMIN") return "/admin";
  if (role === "FARMER") return "/farmer";
  return "/";
}

const roleOnlySections: { prefix: string; roles: UserSummary["role"][] }[] = [
  { prefix: "/cart", roles: ["BUYER"] },
  { prefix: "/checkout", roles: ["BUYER"] },
  { prefix: "/orders", roles: ["BUYER"] },
  { prefix: "/farmer", roles: ["FARMER"] },
  { prefix: "/admin", roles: ["ADMIN"] },
  { prefix: "/account", roles: ["BUYER", "FARMER"] },
];

/**
 * True when the signed-in user's role is allowed to open the path.
 * Public catalog, product, auth and error pages are open to every role.
 */
export function canAccessPath(path: string, role: UserSummary["role"]): boolean {
  if (!path.startsWith("/")) return false;
  const clean = path.split("?")[0].split("#")[0];
  return !roleOnlySections.some(
    (section) => clean === section.prefix || clean.startsWith(`${section.prefix}/`),
  ) || roleOnlySections.some(
    (section) =>
      (clean === section.prefix || clean.startsWith(`${section.prefix}/`)) &&
      section.roles.includes(role),
  );
}

/** Returns `next` only when it is safe for the user's role, otherwise null. */
export function safeNextForRole(next: string | null, role: UserSummary["role"]): string | null {
  return next && canAccessPath(next, role) ? next : null;
}
