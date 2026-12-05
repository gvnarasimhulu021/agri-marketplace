import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  BadgeIndianRupee,
  Banknote,
  CheckCircle2,
  CreditCard,
  MapPin,
  Phone,
  ShieldCheck,
  ShoppingBasket,
  Truck,
} from "lucide-react";
import { ordersApi } from "../../api/orders.api";
import { paymentsApi } from "../../api/payments.api";
import { ApiError } from "../../api/client";
import { useAuth } from "../auth/AuthContext";
import { useCart } from "../../hooks/useCart";
import { checkoutSchema, firstError, type CheckoutValues } from "../../lib/validation";
import { Button, buttonClasses } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { PageSpinner } from "../../components/ui/Spinner";
import { Container } from "../../components/layout/Container";
import { Input, Textarea } from "../../components/ui/Input";
import { useToast } from "../../components/ui/Toast";
import { formatCurrency } from "../../lib/format";
import { DELIVERY_FEE, FREE_DELIVERY_THRESHOLD, UNIT_SHORT } from "../../lib/constants";
import type { CheckoutResponse } from "../../types/order";
import { cartQueryKey } from "../../hooks/useCart";

interface RazorpaySuccess {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayInstance {
  open: () => void;
  on: (event: "payment.failed", handler: (response: { error?: { description?: string } }) => void) => void;
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill: { name?: string; email?: string; contact?: string };
  handler: (response: RazorpaySuccess) => void;
  modal: { ondismiss: () => void };
  theme: { color: string };
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

export function CheckoutPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data: cart, isLoading } = useCart();
  const queryClient = useQueryClient();
  const toast = useToast();

  const [values, setValues] = useState<CheckoutValues>({
    deliveryAddress: "",
    deliveryPhone: user?.phone ?? "",
    deliveryNotes: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [result, setResult] = useState<CheckoutResponse | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<"COD" | "RAZORPAY">("COD");
  const [onlinePending, setOnlinePending] = useState(false);

  const invalidateAfterOrder = () => {
    queryClient.invalidateQueries({ queryKey: cartQueryKey(user?.id) });
    queryClient.invalidateQueries({ queryKey: ["orders"] });
    queryClient.invalidateQueries({ queryKey: ["products"] });
  };

  const placeOrder = useMutation({
    mutationFn: ordersApi.checkout,
    onSuccess: (response) => {
      invalidateAfterOrder();
      setFormError(null);
      setResult(response);
      toast.success(
        response.orders.length === 1
          ? "Order placed! Pay cash when it arrives."
          : `${response.orders.length} orders placed — one per farmer.`,
      );
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    onError: (error) => {
      if (error instanceof ApiError) {
        if (error.errors) setErrors(error.errors);
        setFormError(error.message);
      } else {
        setFormError("Could not place your order.");
      }
      invalidateAfterOrder();
    },
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (paymentMethod !== "COD") return;
    setFormError(null);
    const parsed = checkoutSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(firstError(parsed.error));
      return;
    }
    setErrors({});
    placeOrder.mutate({
      deliveryAddress: parsed.data.deliveryAddress,
      deliveryPhone: parsed.data.deliveryPhone,
      deliveryNotes: parsed.data.deliveryNotes || undefined,
    });
  };

  const startOnlinePayment = async () => {
    setFormError(null);
    const parsed = checkoutSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(firstError(parsed.error));
      return;
    }
    setErrors({});
    setOnlinePending(true);
    try {
      const paymentOrder = await paymentsApi.createRazorpayOrder({
        deliveryAddress: parsed.data.deliveryAddress,
        deliveryPhone: parsed.data.deliveryPhone,
        deliveryNotes: parsed.data.deliveryNotes || undefined,
      });
      if (!window.Razorpay) {
        throw new Error("Razorpay Checkout did not load. Refresh the page and try again.");
      }

      const checkout = new window.Razorpay({
        key: import.meta.env.VITE_RAZORPAY_KEY_ID || "rzp_test_U8EdIaQ8oTj8Ec",
        amount: paymentOrder.amount,
        currency: paymentOrder.currency,
        name: "AgriMarket",
        description: "Farm-fresh produce",
        order_id: paymentOrder.razorpayOrderId,
        prefill: {
          name: user?.name,
          email: user?.email,
          contact: parsed.data.deliveryPhone,
        },
        theme: { color: "#047857" },
        handler: async (response) => {
          try {
            await paymentsApi.verifyRazorpayPayment({
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
              checkoutGroupId: paymentOrder.checkoutGroupId,
            });
            invalidateAfterOrder();
            toast.success("Payment verified and your order is confirmed.");
            navigate("/orders");
          } catch (error) {
            setFormError(
              error instanceof Error
                ? `${error.message} Your payment may have been received; contact support with the payment reference.`
                : "Payment verification failed. Contact support with your payment reference.",
            );
            setOnlinePending(false);
          }
        },
        modal: { ondismiss: () => setOnlinePending(false) },
      });
      checkout.on("payment.failed", (response) => {
        setFormError(response.error?.description || "Payment failed. Please try again or choose COD.");
        setOnlinePending(false);
      });
      checkout.open();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Could not start online payment.");
      setOnlinePending(false);
    }
  };

  if (isLoading) return <PageSpinner label="Preparing checkout" />;

  if (result) {
    return (
      <Container className="py-8 sm:py-12">
        <div className="surface-card mx-auto max-w-2xl p-4 text-center sm:p-10">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 sm:h-16 sm:w-16 sm:rounded-3xl">
            <CheckCircle2 className="h-6 w-6 sm:h-8 sm:w-8" aria-hidden />
          </span>
          <h1 className="mt-4 text-xl font-semibold text-stone-900 sm:mt-5 sm:text-3xl sm:font-extrabold">Order placed!</h1>
          <p className="mt-2 text-sm text-stone-600">
            {result.orders[0]?.paymentMethod === "RAZORPAY"
              ? "Your online payment is confirmed. Each farmer will prepare your produce."
              : "Keep the exact total ready in cash when your order arrives."}
          </p>
          <p className="mt-2 font-mono text-xs text-stone-400">Group {result.checkoutGroupId.slice(0, 8)}</p>

          <div className="mt-4 space-y-2 text-left sm:mt-6">
            {result.orders.map((order) => (
              <Link
                key={order.id}
                to={`/orders/${order.id}`}
                className="flex items-center justify-between gap-3 rounded-2xl border border-stone-200 px-3 py-2.5 transition hover:border-emerald-300 hover:bg-emerald-50/40 sm:px-4 sm:py-3"
              >
                <div>
                  <p className="text-sm font-bold text-stone-900">{order.farmName ?? order.farmerName}</p>
                  <p className="text-xs text-stone-500">
                    {order.orderNumber} · {order.items.length} item{order.items.length === 1 ? "" : "s"}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-extrabold text-stone-900">{formatCurrency(order.totalAmount)}</p>
                  <p className="text-[11px] text-stone-400">
                    {order.paymentMethod === "RAZORPAY" ? "Paid online" : "Cash on delivery"}
                  </p>
                </div>
              </Link>
            ))}
          </div>

          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Link to="/orders" className={buttonClasses("primary", "md")}>
              View my orders
            </Link>
            <Link to="/" className={buttonClasses("outline", "md")}>
              Keep shopping
            </Link>
          </div>
        </div>
      </Container>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <Container className="py-10 sm:py-16">
        <EmptyState
          icon={<ShoppingBasket className="h-7 w-7" />}
          title="Nothing to check out"
          description="Your cart is empty. Add some produce first."
          action={<Link to="/" className={buttonClasses("primary", "md")}>Browse produce</Link>}
        />
      </Container>
    );
  }

  const groups = new Map<number, { farmerName: string; items: typeof cart.items; subtotal: number }>();
  for (const item of cart.items) {
    const group = groups.get(item.farmerId) ?? {
      farmerName: item.farmerName,
      items: [],
      subtotal: 0,
    };
    group.items.push(item);
    group.subtotal += item.lineTotal;
    groups.set(item.farmerId, group);
  }
  const groupList = [...groups.values()];
  const deliveryTotal = groupList.reduce(
    (sum, group) => sum + (group.subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE),
    0,
  );
  const grandTotal = cart.subtotal + deliveryTotal;

  return (
    <Container className="py-6 sm:py-8">
      <p className="text-xs font-bold tracking-widest text-emerald-600 uppercase">Final step</p>
      <h1 className="mt-1 text-xl font-semibold text-stone-900 sm:text-3xl sm:font-extrabold">Checkout</h1>
      <p className="mt-1 text-sm text-stone-500">
        {cart.itemCount} item{cart.itemCount === 1 ? "" : "s"} · {groupList.length} farmer
        {groupList.length === 1 ? "" : "s"} · {formatCurrency(grandTotal)} total
      </p>

      <form className="mt-4 grid gap-4 sm:mt-6 sm:gap-6 lg:grid-cols-[1fr_380px]" onSubmit={submit} noValidate>
        <div className="space-y-4 sm:space-y-5">
          <section className="surface-card p-3.5 sm:p-5">
            <h2 className="text-base font-semibold tracking-tight text-stone-950 sm:text-lg sm:font-black">
              Choose payment method
            </h2>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setPaymentMethod("RAZORPAY")}
                aria-pressed={paymentMethod === "RAZORPAY"}
                className={`rounded-xl border p-3 text-left transition ${
                  paymentMethod === "RAZORPAY"
                    ? "border-emerald-500 bg-emerald-50 ring-1 ring-emerald-500"
                    : "border-stone-200 hover:border-emerald-300"
                }`}
              >
                <span className="flex items-center gap-2 text-sm font-bold text-stone-900">
                  <CreditCard className="h-4 w-4 text-emerald-700" aria-hidden />
                  Pay online
                </span>
                <span className="mt-1 block text-xs text-stone-500">Razorpay · UPI, Card, NetBanking</span>
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod("COD")}
                aria-pressed={paymentMethod === "COD"}
                className={`rounded-xl border p-3 text-left transition ${
                  paymentMethod === "COD"
                    ? "border-amber-400 bg-amber-50 ring-1 ring-amber-400"
                    : "border-stone-200 hover:border-amber-300"
                }`}
              >
                <span className="flex items-center gap-2 text-sm font-bold text-stone-900">
                  <Banknote className="h-4 w-4 text-amber-700" aria-hidden />
                  Cash on delivery
                </span>
                <span className="mt-1 block text-xs text-stone-500">Pay the farmer when it arrives</span>
              </button>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-stone-500">
              Each farmer delivers their own items. A multi-farmer cart is split into separate orders.
            </p>
          </section>

          <section className="surface-card p-3.5 sm:p-5">
            <h2 className="flex items-center gap-2 text-base font-semibold tracking-tight text-stone-950 sm:text-lg sm:font-black">
              <MapPin className="h-4 w-4 text-emerald-600 sm:h-5 sm:w-5" aria-hidden />
              Delivery details
            </h2>
            <div className="mt-3 space-y-3 sm:mt-4 sm:space-y-4">
              <Textarea
                label="Delivery address"
                required
                value={values.deliveryAddress}
                error={errors.deliveryAddress}
                onChange={(event) => setValues({ ...values, deliveryAddress: event.target.value })}
                placeholder="House / flat, street, area, city, PIN code"
                hint="Include the PIN code so the farmer can deliver accurately."
                rows={3}
              />
              <Input
                label="Mobile number"
                type="tel"
                required
                value={values.deliveryPhone}
                error={errors.deliveryPhone}
                onChange={(event) => setValues({ ...values, deliveryPhone: event.target.value })}
                placeholder="9876543210"
                hint="The farmer or delivery partner will call this number."
              />
              <Textarea
                label="Delivery notes (optional)"
                value={values.deliveryNotes}
                error={errors.deliveryNotes}
                onChange={(event) => setValues({ ...values, deliveryNotes: event.target.value })}
                placeholder="Landmark, preferred time, gate code…"
                rows={2}
              />
            </div>
          </section>

          <section className="surface-card p-3.5 sm:p-5">
            <h2 className="flex items-center gap-2 text-base font-semibold tracking-tight text-stone-950 sm:text-lg sm:font-black">
              <Truck className="h-4 w-4 text-emerald-600 sm:h-5 sm:w-5" aria-hidden />
              Items in this checkout
            </h2>
            <div className="mt-3 space-y-3 sm:mt-4 sm:space-y-4">
              {groupList.map((group, index) => (
                <div key={group.farmerName + index} className="rounded-xl border border-stone-100 bg-stone-50/60 p-2.5 sm:p-3">
                  <p className="flex items-center justify-between text-sm font-bold text-stone-900">
                    {group.farmerName}
                    <span>{formatCurrency(group.subtotal)}</span>
                  </p>
                  <ul className="mt-2 space-y-1">
                    {group.items.map((item) => (
                      <li key={item.id} className="flex justify-between gap-2 text-xs text-stone-600">
                        <span className="truncate">
                          {item.title} × {item.quantity} {UNIT_SHORT[item.unit]}
                        </span>
                        <span className="shrink-0">{formatCurrency(item.lineTotal)}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-right text-[11px] text-stone-500">
                    Delivery:{" "}
                    <span className="font-semibold text-stone-700">
                      {group.subtotal >= FREE_DELIVERY_THRESHOLD ? "Free" : formatCurrency(DELIVERY_FEE)}
                    </span>
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>

        <aside className="surface-card h-fit p-3.5 sm:p-5 lg:sticky lg:top-24">
          <h2 className="text-base font-semibold tracking-tight text-stone-950 sm:text-lg sm:font-black">Bill summary</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-stone-500">Items subtotal</dt>
              <dd className="font-bold text-stone-900">{formatCurrency(cart.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-stone-500">Delivery</dt>
              <dd className="font-bold text-stone-900">
                {deliveryTotal === 0 ? "Free" : formatCurrency(deliveryTotal)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-stone-100 pt-2 text-base">
              <dt className="font-bold text-stone-800">Total payable</dt>
              <dd className="font-extrabold text-stone-900">{formatCurrency(grandTotal)}</dd>
            </div>
          </dl>

          {formError && (
            <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700" role="alert">
              {formError}
            </p>
          )}

          {paymentMethod === "COD" ? (
            <Button type="submit" fullWidth size="lg" loading={placeOrder.isPending} className="mt-4">
              Place COD order
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Button>
          ) : (
            <Button
              type="button"
              fullWidth
              size="lg"
              loading={onlinePending}
              disabled={onlinePending}
              onClick={startOnlinePayment}
              className="mt-4"
            >
              Pay {formatCurrency(grandTotal)} online
              <CreditCard className="h-4 w-4" aria-hidden />
            </Button>
          )}
          <Link to="/cart" className="mt-2 block text-center text-sm font-semibold text-stone-500 hover:text-emerald-700">
            Back to cart
          </Link>
          <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-stone-400">
            <Phone className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
            By placing the order you agree to be contacted on the number above for delivery.
          </p>
          <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-relaxed text-stone-400">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
            {paymentMethod === "COD"
              ? "No advance payment required. Pay only when your produce arrives."
              : "Your payment is securely processed through Razorpay."}
          </p>
          <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-relaxed text-stone-400">
            <BadgeIndianRupee className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
            Free delivery above ₹{FREE_DELIVERY_THRESHOLD}, otherwise ₹{DELIVERY_FEE} per farmer.
          </p>
        </aside>
      </form>
    </Container>
  );
}
