import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, ArrowRight, Minus, Plus, ShoppingBasket, Trash2 } from "lucide-react";
import { cartApi } from "../../api/cart.api";
import { useAuth } from "../auth/AuthContext";
import { useCart, cartQueryKey } from "../../hooks/useCart";
import { Button, buttonClasses } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { PageSpinner } from "../../components/ui/Spinner";
import { Container } from "../../components/layout/Container";
import { ProductImage } from "../../components/product/ProductImage";
import { useToast } from "../../components/ui/Toast";
import { formatCurrency } from "../../lib/format";
import { DELIVERY_FEE, FREE_DELIVERY_THRESHOLD, UNIT_SHORT } from "../../lib/constants";
import type { Cart as CartType } from "../../types/cart";

export function CartPage() {
  const { user } = useAuth();
  const { data: cart, isLoading, isError, error } = useCart();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const toast = useToast();

  const applyCart = (next: CartType) => queryClient.setQueryData(cartQueryKey(user?.id), next);

  const update = useMutation({
    mutationFn: ({ itemId, quantity }: { itemId: number; quantity: number }) =>
      cartApi.update(itemId, quantity),
    onSuccess: applyCart,
    onError: (mutationError: Error) => toast.error(mutationError.message),
  });

  const remove = useMutation({
    mutationFn: (itemId: number) => cartApi.remove(itemId),
    onSuccess: (next) => {
      applyCart(next);
      toast.info("Item removed from your cart.");
    },
    onError: (mutationError: Error) => toast.error(mutationError.message),
  });

  const clear = useMutation({
    mutationFn: cartApi.clear,
    onSuccess: () => {
      queryClient.setQueryData(cartQueryKey(user?.id), {
        items: [],
        distinctItems: 0,
        itemCount: 0,
        subtotal: 0,
      } satisfies CartType);
      toast.info("Cart cleared.");
    },
    onError: (mutationError: Error) => toast.error(mutationError.message),
  });

  if (isLoading) return <PageSpinner label="Loading your cart" />;

  if (isError) {
    return (
      <Container className="py-10 sm:py-16">
        <EmptyState
          icon={<ShoppingBasket className="h-7 w-7" />}
          title="Could not load your cart"
          description={(error as Error).message}
          action={<Link to="/" className={buttonClasses("primary", "md")}>Browse produce</Link>}
        />
      </Container>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <Container className="py-10 sm:py-16">
        <EmptyState
          icon={<ShoppingBasket className="h-7 w-7" />}
          title="Your cart is empty"
          description="Add some farm-fresh produce and it will show up here."
          action={
            <Link to="/" className={buttonClasses("primary", "md")}>
              Start shopping
            </Link>
          }
        />
      </Container>
    );
  }

  const groups = new Map<number, { farmerName: string; subtotal: number }>();
  for (const item of cart.items) {
    const group = groups.get(item.farmerId) ?? { farmerName: item.farmerName, subtotal: 0 };
    group.subtotal += item.lineTotal;
    groups.set(item.farmerId, group);
  }
  const deliveryTotal = [...groups.values()].reduce(
    (sum, group) => sum + (group.subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE),
    0,
  );
  const orderCount = groups.size;

  return (
    <Container className="py-6 sm:py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold tracking-widest text-emerald-600 uppercase">Your basket</p>
          <h1 className="mt-1 text-xl font-semibold text-stone-900 sm:text-3xl sm:font-extrabold">Shopping cart</h1>
          <p className="mt-1 text-sm text-stone-500">
            {cart.itemCount} item{cart.itemCount === 1 ? "" : "s"} across {orderCount} farmer
            {orderCount === 1 ? "" : "s"}
          </p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => clear.mutate()}
          loading={clear.isPending}
          leftIcon={<Trash2 className="h-4 w-4" aria-hidden />}
        >
          Clear cart
        </Button>
      </div>

      <div className="mt-5 grid gap-4 sm:mt-6 sm:gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-3">
          {cart.items.map((item) => {
            const unavailable = item.productStatus !== "ACTIVE";
            const overStock = item.quantity > item.availableStock;
            const pending = update.isPending && update.variables?.itemId === item.id;
            return (
              <div
                key={item.id}
                className="surface-card flex flex-col gap-3 p-3.5 sm:gap-4 sm:p-4 sm:flex-row sm:items-center"
              >
                <Link to={`/products/${item.productId}`} className="h-20 w-full shrink-0 overflow-hidden rounded-xl sm:h-24 sm:w-24">
                  <ProductImage src={item.imageUrl} alt={item.title} fallbackSeed={item.title} />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link to={`/products/${item.productId}`} className="font-bold text-stone-900 hover:text-emerald-700">
                    {item.title}
                  </Link>
                  <p className="text-xs text-stone-500">Sold by {item.farmerName}</p>
                  <p className="mt-1 text-sm text-stone-600">
                    {formatCurrency(item.pricePerUnit)} / {UNIT_SHORT[item.unit]}
                  </p>
                  {(unavailable || overStock) && (
                    <p className="mt-2 flex items-center gap-1.5 rounded-lg bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-800">
                      <AlertTriangle className="h-3.5 w-3.5" aria-hidden />
                      {unavailable
                        ? "No longer available — please remove it."
                        : `Only ${item.availableStock} left. Reduce the quantity.`}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
                  <div className="flex items-center rounded-xl border border-stone-300 bg-white">
                    <button
                      type="button"
                      className="p-2 text-stone-600 hover:bg-stone-100 disabled:text-stone-300"
                      disabled={pending || item.quantity <= 1}
                      onClick={() => update.mutate({ itemId: item.id, quantity: item.quantity - 1 })}
                      aria-label={`Decrease ${item.title} quantity`}
                    >
                      <Minus className="h-4 w-4" aria-hidden />
                    </button>
                    <span className="min-w-8 text-center text-sm font-bold" aria-live="polite">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      className="p-2 text-stone-600 hover:bg-stone-100 disabled:text-stone-300"
                      disabled={pending || item.quantity >= item.availableStock}
                      onClick={() => update.mutate({ itemId: item.id, quantity: item.quantity + 1 })}
                      aria-label={`Increase ${item.title} quantity`}
                    >
                      <Plus className="h-4 w-4" aria-hidden />
                    </button>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-extrabold text-stone-900">{formatCurrency(item.lineTotal)}</p>
                    <button
                      type="button"
                      onClick={() => remove.mutate(item.id)}
                      disabled={remove.isPending && remove.variables === item.id}
                      className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-stone-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden />
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <aside className="surface-card h-fit p-3.5 sm:p-5 lg:sticky lg:top-24">
          <h2 className="text-base font-semibold tracking-tight text-stone-950 sm:text-lg sm:font-black">Order summary</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-stone-500">Subtotal</dt>
              <dd className="font-bold text-stone-900">{formatCurrency(cart.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-stone-500">Delivery (estimated)</dt>
              <dd className="font-bold text-stone-900">
                {deliveryTotal === 0 ? "Free" : formatCurrency(deliveryTotal)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-stone-100 pt-2 text-base">
              <dt className="font-bold text-stone-800">Estimated total</dt>
              <dd className="font-extrabold text-stone-900">{formatCurrency(cart.subtotal + deliveryTotal)}</dd>
            </div>
          </dl>

          <div className="mt-4 rounded-xl bg-emerald-50 px-3 py-2 text-xs leading-relaxed text-emerald-800">
            Each farmer is a separate order. Delivery is ₹{DELIVERY_FEE}, waived when a farmer&apos;s
            subtotal reaches {formatCurrency(FREE_DELIVERY_THRESHOLD)}.
          </div>

          <button
            type="button"
            className={`${buttonClasses("primary", "lg", true)} mt-4`}
            onClick={() => navigate("/checkout")}
          >
            Proceed to checkout
            <ArrowRight className="h-4 w-4" aria-hidden />
          </button>
          <Link to="/" className="mt-2 block text-center text-sm font-semibold text-stone-500 hover:text-emerald-700">
            Continue shopping
          </Link>
        </aside>
      </div>
    </Container>
  );
}
