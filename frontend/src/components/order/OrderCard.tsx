import { Link } from "react-router-dom";
import { ArrowRight, Store, User } from "lucide-react";
import type { Order } from "../../types/order";
import { formatCurrency, formatDate } from "../../lib/format";
import { OrderStatusBadge } from "./OrderStatusBadge";

export function OrderCard({
  order,
  to,
  perspective,
}: {
  order: Order;
  to: string;
  perspective: "BUYER" | "FARMER" | "ADMIN";
}) {
  const summary = order.items
    .slice(0, 2)
    .map((item) => `${item.productTitle} × ${item.quantity}`)
    .join(", ");
  const extra = order.items.length > 2 ? ` +${order.items.length - 2} more` : "";
  const counterparty = perspective === "BUYER" ? order.farmName ?? order.farmerName : order.buyerName;

  return (
    <Link
      to={to}
      className="block rounded-2xl border border-stone-200 bg-white p-4 shadow-sm transition hover:border-emerald-200 hover:shadow-md sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-xs font-semibold text-stone-400">{order.orderNumber}</p>
          <p className="mt-1 flex items-center gap-1.5 text-sm font-bold text-stone-900">
            {perspective === "BUYER" ? (
              <Store className="h-4 w-4 text-emerald-600" aria-hidden />
            ) : (
              <User className="h-4 w-4 text-emerald-600" aria-hidden />
            )}
            {counterparty}
          </p>
        </div>
        <OrderStatusBadge status={order.status} />
      </div>

      <p className="mt-3 line-clamp-1 text-sm text-stone-600">
        {summary}
        {extra}
      </p>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-3">
        <p className="text-xs text-stone-400">
          {formatDate(order.placedAt)} · {order.items.length} item{order.items.length === 1 ? "" : "s"} ·{" "}
          {order.paymentStatus === "PAID" ? "Paid on delivery" : "Cash on delivery"}
        </p>
        <p className="flex items-center gap-1 text-sm font-extrabold text-stone-900">
          {formatCurrency(order.totalAmount)}
          <ArrowRight className="h-4 w-4 text-stone-400" aria-hidden />
        </p>
      </div>
    </Link>
  );
}
