import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  BadgeIndianRupee,
  MapPin,
  Minus,
  PackageX,
  Plus,
  ShieldCheck,
  ShoppingBasket,
  Store,
  Truck,
  UserRound,
} from "lucide-react";
import { productsApi } from "../../api/products.api";
import { cartApi } from "../../api/cart.api";
import { ApiError } from "../../api/client";
import { useAuth } from "../auth/AuthContext";
import { cartQueryKey } from "../../hooks/useCart";
import { Button, buttonClasses } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { PageSpinner } from "../../components/ui/Spinner";
import { Container } from "../../components/layout/Container";
import { ProductImage } from "../../components/product/ProductImage";
import { StockBadge } from "../../components/product/StockBadge";
import { useToast } from "../../components/ui/Toast";
import { formatCurrency, initials } from "../../lib/format";
import { UNIT_SHORT } from "../../lib/constants";

export function ProductDetailPage() {
  const { id } = useParams();
  const productId = Number(id);
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [quantity, setQuantity] = useState(1);

  const productQuery = useQuery({
    queryKey: ["product", productId],
    queryFn: () => productsApi.get(productId),
    enabled: Number.isFinite(productId),
  });

  const addToCart = useMutation({
    mutationFn: () => cartApi.add(productId, quantity),
    onSuccess: (cart) => {
      queryClient.setQueryData(cartQueryKey(user?.id), cart);
      toast.success(`${quantity} × ${productQuery.data?.title ?? "item"} added to cart.`);
    },
    onError: (error: Error) => toast.error(error.message),
  });

  if (productQuery.isLoading) return <PageSpinner label="Loading product" />;

  if (productQuery.isError || !productQuery.data) {
    const notFound = productQuery.error instanceof ApiError && productQuery.error.status === 404;
    return (
      <Container className="py-16">
        <EmptyState
          icon={<PackageX className="h-7 w-7" />}
          title={notFound ? "This product is no longer available" : "Could not load this product"}
          description={
            notFound
              ? "It may be out of stock, blocked, or removed by the farmer."
              : (productQuery.error as Error | null)?.message
          }
          action={
            <Link to="/" className={buttonClasses("primary", "md")}>
              Browse the catalog
            </Link>
          }
        />
      </Container>
    );
  }

  const product = productQuery.data;
  const outOfStock = product.stockQuantity <= 0;
  const maxQuantity = Math.max(1, Math.min(product.stockQuantity, 99));

  return (
    <Container className="py-6 sm:py-8">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-stone-500 transition hover:text-emerald-700"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Back
      </button>

      <div className="grid gap-5 sm:gap-8 lg:grid-cols-[1.05fr_0.95fr]">
        <div>
          <div className="surface-card overflow-hidden p-1 sm:p-1.5">
            <div className="aspect-[4/3] overflow-hidden rounded-[22px]">
              <ProductImage src={product.imageUrl} alt={product.title} fallbackSeed={product.title} />
            </div>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-3">
            {[
              { icon: Truck, title: "Cash on delivery", text: "Pay when it arrives" },
              { icon: ShieldCheck, title: "Farm verified", text: "Listed by a real farm" },
              { icon: BadgeIndianRupee, title: "Free above ₹500", text: "₹49 below that" },
            ].map((item) => (
              <div key={item.title} className="surface-card p-2 sm:p-3 text-center">
                <span className="trust-icon mx-auto h-7 w-7 sm:h-8 sm:w-8">
                  <item.icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden />
                </span>
                <p className="mt-2 text-xs font-bold text-stone-800">{item.title}</p>
                <p className="mt-0.5 text-[10px] text-stone-500">{item.text}</p>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
              {product.categoryLabel}
            </span>
            <StockBadge stock={product.stockQuantity} status={product.status} />
          </div>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-stone-950 sm:text-4xl sm:font-black">{product.title}</h1>
          <p className="mt-2 flex items-center gap-1.5 text-sm text-stone-500">
            <MapPin className="h-4 w-4 text-emerald-600" aria-hidden />
            {product.harvestLocation}
          </p>

          <div className="mt-5 flex items-end gap-2">
            <p className="text-3xl font-semibold tracking-tight text-stone-950 sm:text-4xl sm:font-black">{formatCurrency(product.pricePerUnit)}</p>
            <p className="pb-1 text-sm font-medium text-stone-500">per {UNIT_SHORT[product.unit]}</p>
          </div>

          <div className="surface-card mt-5 p-3.5 sm:mt-6 sm:p-5">
            <p className="text-sm leading-relaxed font-medium text-stone-700">{product.description || "No description provided."}</p>

            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-stone-100 pt-4 text-sm">
              <div>
                <p className="text-xs font-semibold text-stone-400 uppercase">Available</p>
                <p className="mt-0.5 font-bold text-stone-800">
                  {outOfStock ? "Out of stock" : `${product.stockQuantity} ${UNIT_SHORT[product.unit]}${product.stockQuantity === 1 ? "" : "s"}`}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-stone-400 uppercase">Unit</p>
                <p className="mt-0.5 font-bold text-stone-800">per {UNIT_SHORT[product.unit]}</p>
              </div>
            </div>
          </div>

          <div className="surface-card mt-4 p-3 sm:mt-5 sm:p-4">
            <div className="flex items-center gap-3">
              <span className="avatar-chip h-9 w-9 text-xs sm:h-11 sm:w-11 sm:text-sm">
                {initials(product.farmerName)}
              </span>
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-stone-900 sm:text-sm sm:font-bold">
                  <UserRound className="h-3.5 w-3.5 text-emerald-600 sm:h-4 sm:w-4" aria-hidden />
                  {product.farmerName}
                </p>
                <p className="flex items-center gap-1 truncate text-xs text-stone-500">
                  <Store className="h-3.5 w-3.5" aria-hidden />
                  {product.farmName ?? "Independent farmer"}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5">
            {!user ? (
              <Link to={`/login?next=/products/${product.id}`} className={buttonClasses("primary", "lg", true)}>
                <ShoppingBasket className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden />
                Sign in to add to cart
              </Link>
            ) : user.role !== "BUYER" ? (
              <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
                Only buyer accounts can place orders. You are signed in as a {user.role.toLowerCase()}.
              </p>
            ) : (
              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="field-control flex h-12 items-center justify-between px-2 sm:w-36">
                  <button
                    type="button"
                    className="rounded-lg p-2 text-stone-600 hover:bg-stone-100 disabled:text-stone-300"
                    onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                    disabled={quantity <= 1 || outOfStock}
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-4 w-4" aria-hidden />
                  </button>
                  <span className="text-sm font-bold text-stone-900" aria-live="polite">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    className="rounded-lg p-2 text-stone-600 hover:bg-stone-100 disabled:text-stone-300"
                    onClick={() => setQuantity((value) => Math.min(maxQuantity, value + 1))}
                    disabled={quantity >= maxQuantity || outOfStock}
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-4 w-4" aria-hidden />
                  </button>
                </div>
                <Button
                  size="lg"
                  fullWidth
                  disabled={outOfStock}
                  loading={addToCart.isPending}
                  onClick={() => addToCart.mutate()}
                  leftIcon={<ShoppingBasket className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden />}
                >
                  {outOfStock ? "Out of stock" : "Add to cart"}
                </Button>
              </div>
            )}
            <p className="mt-3 text-center text-xs text-stone-400">
              Pay cash on delivery · Delivery fee applied per farmer at checkout
            </p>
          </div>
        </div>
      </div>
    </Container>
  );
}
