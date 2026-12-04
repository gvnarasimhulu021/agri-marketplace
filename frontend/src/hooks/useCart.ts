import { useQuery } from "@tanstack/react-query";
import { cartApi } from "../api/cart.api";
import { useAuth } from "../features/auth/AuthContext";

export function cartQueryKey(userId: number | undefined) {
  return ["cart", userId ?? "anonymous"] as const;
}

export function useCart() {
  const { user } = useAuth();
  return useQuery({
    queryKey: cartQueryKey(user?.id),
    queryFn: cartApi.get,
    enabled: user?.role === "BUYER",
    staleTime: 15_000,
  });
}
