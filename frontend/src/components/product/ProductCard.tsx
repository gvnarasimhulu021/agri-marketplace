import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { MapPin, Plus, Store } from "lucide-react";
import type { ProductCard as ProductCardType } from "../../types/product";
import { cartApi } from "../../api/cart.api";
import { useAuth } from "../../features/auth/AuthContext";
import { cartQueryKey } from "../../hooks/useCart";
import { formatCurrency } from "../../lib/format";
import { UNIT_SHORT } from "../../lib/constants";
import { useToast } from "../ui/Toast";
import { Button } from "../ui/Button";
import { StockBadge } from "./StockBadge";
import { ProductImage } from "./ProductImage";

export function ProductCard({ product }: { product: ProductCardType }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const toast = useToast();
  const navigate = useNavigate();

  const addToCart = useMutation({
    mutationFn: () => cartApi.add(product.id, 1),
    onSuccess: (cart) => {
      queryClient.setQueryData(cartQueryKey(user?.id), cart);
      toast.success(`Added ${product.title} to your cart.`);
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const outOfStock = product.stockQuantity <= 0;

  return (
    <article className="product-card group flex flex-col p-1 sm:p-1.5">
      <Link to={`/products/${product.id}`} className="product-image-wrap relative block aspect-[4/3] overflow-hidden rounded-[18px]">
        <ProductImage
          src={product.imageUrl}
          alt={product.title}
          fallbackSeed={product.title}
          className="h-full w-full transition duration-500 group-hover:scale-[1.06]"
        />
        <span className="absolute top-2.5 left-2.5 rounded-full border border-white/70 bg-white/95 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 shadow-sm backdrop-blur sm:top-3 sm:left-3 sm:px-2.5 sm:py-1 sm:text-[11px] sm:font-bold">
          {product.categoryLabel}
        </span>
        <StockBadge stock={product.stockQuantity} status={product.status} className="absolute top-3 right-3 shadow-sm" />
      </Link>

      <div className="flex flex-1 flex-col px-2.5 pt-3 pb-2 sm:px-3 sm:pt-4 sm:pb-2">
        <Link to={`/products/${product.id}`} className="min-w-0">
          <h3 className="truncate text-sm font-semibold text-stone-900 transition group-hover:text-emerald-700 sm:text-base sm:font-bold">
            {product.title}
          </h3>
        </Link>
        <p className="mt-1 flex items-center gap-1 truncate text-xs text-stone-500">
          <Store className="h-3.5 w-3.5 shrink-0" aria-hidden />
          {product.farmName ?? product.farmerName}
        </p>
        <p className="mt-1 flex items-center gap-1 truncate text-xs text-stone-500">
          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden />
          {product.harvestLocation}
        </p>

        <div className="mt-auto flex items-end justify-between gap-3 border-t border-stone-100 pt-3">
          <p className="text-stone-900">
            <span className="text-lg font-semibold tracking-tight sm:text-xl sm:font-black">{formatCurrency(product.pricePerUnit)}</span>
            <span className="text-xs font-medium text-stone-500"> / {UNIT_SHORT[product.unit]}</span>
          </p>
          {user?.role === "BUYER" ? (
            <Button
              size="sm"
              variant={outOfStock ? "outline" : "primary"}
              disabled={outOfStock || addToCart.isPending}
              loading={addToCart.isPending}
              onClick={() => addToCart.mutate()}
              leftIcon={<Plus className="h-4 w-4" aria-hidden />}
              aria-label={`Add ${product.title} to cart`}
            >
              Add
            </Button>
          ) : (
            <Button
              size="sm"
              variant="outline"
              onClick={() => navigate(user ? `/products/${product.id}` : `/login?next=/products/${product.id}`)}
            >
              View
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
