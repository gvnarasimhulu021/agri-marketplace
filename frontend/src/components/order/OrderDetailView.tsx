import type { ReactNode } from "react";
import {
  Clock3,
  MapPin,
  Phone,
  Radio,
  Store,
  StickyNote,
  UserRound,
  Wallet,
} from "lucide-react";
import type { Order } from "../../types/order";
import { formatCurrency, formatDateTime, isTerminalStatus } from "../../lib/format";
import { UNIT_SHORT } from "../../lib/constants";
import { OrderStatusBadge } from "./OrderStatusBadge";
import { StatusStepper } from "./StatusStepper";
import { StatusTimeline } from "./StatusTimeline";

export function OrderDetailView({
  order,
  viewer,
  actions,
  live = false,
}: {
  order: Order;
  viewer: "BUYER" | "FARMER" | "ADMIN";
  actions?: ReactNode;
  live?: boolean;
}) {
  const counterparty = viewer === "BUYER" ? order.farmName ?? order.farmerName : order.buyerName;
  const counterpartyLabel = viewer === "BUYER" ? "Sold by" : "Buyer";
  const active = live && !isTerminalStatus(order.status);
  const paid = order.paymentStatus === "PAID";
  const online = order.paymentMethod === "RAZORPAY";
  const paymentLabel = online
    ? paid ? "Paid online" : "Online payment pending"
    : paid ? "Paid on delivery" : "Cash on delivery";
  const amountLabel = online
    ? paid ? "Paid online" : "Pay online"
    : paid ? "Paid on delivery" : "Pay on delivery";
  const payoutLabel = order.payoutStatus === "SETTLED"
    ? `Settled${order.payoutReference ? ` · ${order.payoutReference}` : ""}`
    : order.payoutStatus === "PENDING_SETTLEMENT" ? "Pending settlement" : "Not applicable";

  return (
    <div className="space-y-4 sm:space-y-6">
      <section className="rounded-3xl border border-stone-200 bg-white p-3.5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-mono text-xs font-bold tracking-wide text-stone-400">{order.orderNumber}</p>
              {active && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                  <Radio className="h-3 w-3 animate-pulse" aria-hidden />
                  Live
                </span>
              )}
            </div>
            <h1 className="mt-1 text-lg font-semibold text-stone-900 sm:text-2xl sm:font-extrabold">
              Order from {counterparty}
            </h1>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-stone-500">
              <Clock3 className="h-3.5 w-3.5" aria-hidden />
              Placed {formatDateTime(order.placedAt)} · {order.items.length} item
              {order.items.length === 1 ? "" : "s"} · {paymentLabel}
            </p>
          </div>
          <div className="flex flex-col items-end gap-1">
            <OrderStatusBadge status={order.status} />
            <p className="text-lg font-extrabold text-stone-900">{formatCurrency(order.totalAmount)}</p>
          </div>
        </div>

        <div className="mt-4 rounded-2xl border border-stone-100 bg-stone-50/60 p-2.5 sm:mt-6 sm:p-4">
          <StatusStepper status={order.status} history={order.history} />
        </div>

        {active && (
          <p className="mt-3 text-center text-[11px] text-stone-400">
            This page refreshes automatically while the order is in progress.
          </p>
        )}
      </section>

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4 sm:space-y-6">
          <section className="rounded-2xl border border-stone-200 bg-white p-3.5 shadow-sm sm:p-5">
            <h2 className="text-base font-extrabold text-stone-900">Items</h2>
            <div className="mt-4 divide-y divide-stone-100">
              {order.items.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-stone-900">{item.productTitle}</p>
                    <p className="mt-0.5 text-xs text-stone-500">
                      {formatCurrency(item.unitPrice)} / {UNIT_SHORT[item.unit]} · qty {item.quantity}
                    </p>
                  </div>
                  <p className="shrink-0 text-sm font-extrabold text-stone-900">
                    {formatCurrency(item.lineTotal)}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-stone-200 bg-white p-3.5 shadow-sm sm:p-5">
            <h2 className="text-base font-extrabold text-stone-900">Status history</h2>
            <div className="mt-4">
              <StatusTimeline history={order.history} />
            </div>
          </section>
        </div>

        <aside className="space-y-4">
          <section className="rounded-2xl border border-stone-200 bg-white p-3.5 shadow-sm sm:p-5">
            <h2 className="text-base font-extrabold text-stone-900">Delivery</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-stone-400 uppercase">
                  {viewer === "BUYER" ? (
                    <Store className="h-3.5 w-3.5" aria-hidden />
                  ) : (
                    <UserRound className="h-3.5 w-3.5" aria-hidden />
                  )}
                  {counterpartyLabel}
                </dt>
                <dd className="mt-0.5 font-semibold text-stone-800">{counterparty}</dd>
              </div>
              <div>
                <dt className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-stone-400 uppercase">
                  <MapPin className="h-3.5 w-3.5" aria-hidden />
                  Address
                </dt>
                <dd className="mt-0.5 leading-relaxed text-stone-700">{order.deliveryAddress}</dd>
              </div>
              <div>
                <dt className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-stone-400 uppercase">
                  <Phone className="h-3.5 w-3.5" aria-hidden />
                  Phone
                </dt>
                <dd className="mt-0.5 text-stone-700">
                  <a className="font-semibold hover:text-emerald-700" href={`tel:${order.deliveryPhone}`}>
                    {order.deliveryPhone}
                  </a>
                </dd>
              </div>
              {order.deliveryNotes && (
                <div>
                  <dt className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-stone-400 uppercase">
                    <StickyNote className="h-3.5 w-3.5" aria-hidden />
                    Notes
                  </dt>
                  <dd className="mt-0.5 leading-relaxed text-stone-700">{order.deliveryNotes}</dd>
                </div>
              )}
            </dl>
            <p className="mt-4 truncate rounded-lg bg-stone-50 px-2.5 py-2 font-mono text-[10px] text-stone-400">
              Group {order.checkoutGroupId}
            </p>
          </section>

          <section className="rounded-2xl border border-stone-200 bg-white p-3.5 shadow-sm sm:p-5">
            <h2 className="text-base font-extrabold text-stone-900">Payment</h2>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-stone-500">Payment method</dt>
                <dd className="font-semibold text-stone-900">{online ? "Online · Razorpay" : "Cash on delivery"}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-stone-500">Subtotal</dt>
                <dd className="font-semibold text-stone-900">{formatCurrency(order.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-stone-500">Delivery</dt>
                <dd className="font-semibold text-stone-900">
                  {order.deliveryFee === 0 ? "Free" : formatCurrency(order.deliveryFee)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-stone-100 pt-2 text-base">
                <dt className="flex items-center gap-1.5 font-bold text-stone-800">
                  <Wallet className="h-4 w-4 text-emerald-600" aria-hidden />
                  {amountLabel}
                </dt>
                <dd className="font-extrabold text-stone-900">{formatCurrency(order.totalAmount)}</dd>
              </div>
              {online && paid && (
                <div className="flex justify-between gap-3">
                  <dt className="text-stone-500">Farmer payout</dt>
                  <dd className="text-right font-semibold text-stone-900">{payoutLabel}</dd>
                </div>
              )}
            </dl>
            <p
              className={`mt-3 rounded-lg px-3 py-2 text-xs font-medium ${
                paid && (!online || order.payoutStatus === "SETTLED")
                  ? "bg-emerald-50 text-emerald-800"
                  : "bg-amber-50 text-amber-800"
              }`}
            >
              {online
                ? paid
                  ? "Online payment was received by the platform. Farmer payout is handled separately by the admin."
                  : "Complete the Razorpay payment to confirm this order."
                : paid
                  ? "Cash collected on delivery. This order does not need an online farmer settlement."
                  : "Cash on delivery. Payment is collected when your order arrives."}
            </p>
            {order.payoutReminderAt && (
              <p className="mt-2 text-[11px] text-stone-500">
                Farmer reminded admin {formatDateTime(order.payoutReminderAt)}.
              </p>
            )}
          </section>

          {actions && (
            <section className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3.5 sm:p-5">
              <h2 className="text-sm font-extrabold text-emerald-900">Manage this order</h2>
              <p className="mt-1 text-xs leading-relaxed text-emerald-800/80">
                {viewer === "BUYER"
                  ? "You can cancel while the order is still pending."
                  : viewer === "ADMIN"
                    ? "Record eligible online farmer payouts after transferring funds; order status changes are also recorded."
                  : "Only the next legal status changes are offered."}
              </p>
              <div className="mt-3">{actions}</div>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
