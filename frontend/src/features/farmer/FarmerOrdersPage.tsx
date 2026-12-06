import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ClipboardList, Search } from "lucide-react";
import { ordersApi } from "../../api/orders.api";
import { useDebounce } from "../../hooks/useDebounce";
import { ORDER_STATUS_OPTIONS, PAGE_SIZE } from "../../lib/constants";
import { formatCurrency, formatDateTime } from "../../lib/format";
import { buttonClasses } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { Input, Select } from "../../components/ui/Input";
import { Pagination } from "../../components/ui/Pagination";
import { PageSpinner } from "../../components/ui/Spinner";
import { PageHeading } from "../../components/layout/PageHeading";
import { OrderStatusBadge } from "../../components/order/OrderStatusBadge";
import { OrderStatusActions } from "../../components/order/OrderStatusActions";
import { PayoutReminderButton } from "../../components/order/PayoutReminderButton";
import { useToast } from "../../components/ui/Toast";
import type { OrderStatus } from "../../types/api";
import type { Order } from "../../types/order";

export function FarmerOrdersPage() {
  const [status, setStatus] = useState<OrderStatus | "">("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const debouncedSearch = useDebounce(search, 350);
  const queryClient = useQueryClient();
  const toast = useToast();

  const ordersQuery = useQuery({
    queryKey: ["farmer", "orders", { status, q: debouncedSearch, page }],
    queryFn: () =>
      ordersApi.farmerOrders({
        status: status || undefined,
        q: debouncedSearch.trim() || undefined,
        page,
        size: PAGE_SIZE,
      }),
    refetchInterval: 20_000,
  });

  const update = useMutation({
    mutationFn: ({ id, status: next, note }: { id: number; status: OrderStatus; note?: string }) =>
      ordersApi.farmerUpdateStatus(id, next, note),
    onSuccess: (updated) => {
      queryClient.setQueryData(["farmer", "order", updated.id], updated);
      queryClient.invalidateQueries({ queryKey: ["farmer", "orders"] });
      queryClient.invalidateQueries({ queryKey: ["farmer", "dashboard"] });
      toast.success(`Order ${updated.orderNumber} is now ${updated.status.replaceAll("_", " ").toLowerCase()}.`);
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const orders = ordersQuery.data?.content ?? [];

  return (
    <div>
      <PageHeading
        eyebrow="Farmer workspace"
        title="Orders"
        description="Confirm orders, dispatch deliveries and record cash collection."
      />

      <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white p-3 shadow-sm sm:mt-6 sm:flex-row sm:items-end sm:p-4">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" aria-hidden />
          <Input
            label="Search orders"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(0);
            }}
            placeholder="Order number, buyer or farm"
            className="pl-9"
          />
        </div>
        <div className="sm:w-56">
          <Select
            label="Status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as OrderStatus | "");
              setPage(0);
            }}
          >
            <option value="">All statuses</option>
            {ORDER_STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {ordersQuery.isLoading ? (
        <PageSpinner label="Loading orders" />
      ) : ordersQuery.isError ? (
        <p className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">
          {(ordersQuery.error as Error).message}
        </p>
      ) : orders.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            icon={<ClipboardList className="h-7 w-7" />}
            title={status || debouncedSearch ? "No orders match" : "No orders yet"}
            description={
              status || debouncedSearch
                ? "Try a different status or clear the search."
                : "Orders for your produce will appear here as soon as buyers check out."
            }
          />
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {orders.map((order) => (
            <FarmerOrderRow
              key={order.id}
              order={order}
              pending={update.isPending && update.variables?.id === order.id}
              onUpdate={(next, note) => update.mutate({ id: order.id, status: next, note })}
            />
          ))}
        </div>
      )}

      <Pagination
        page={page}
        totalPages={ordersQuery.data?.totalPages ?? 0}
        totalElements={ordersQuery.data?.totalElements}
        onChange={(next) => {
          setPage(next);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
      />
    </div>
  );
}

function FarmerOrderRow({
  order,
  pending,
  onUpdate,
}: {
  order: Order;
  pending: boolean;
  onUpdate: (status: OrderStatus, note?: string) => void;
}) {
  const summary = order.items.map((item) => `${item.productTitle} × ${item.quantity}`).join(", ");

  return (
    <article className="rounded-2xl border border-stone-200 bg-white p-3 shadow-sm sm:p-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-mono text-xs font-bold text-stone-400">{order.orderNumber}</p>
            <OrderStatusBadge status={order.status} />
            {order.payoutStatus !== "NOT_APPLICABLE" && (
              <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                order.payoutStatus === "SETTLED"
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-amber-50 text-amber-800"
              }`}>
                {order.payoutStatus === "SETTLED"
                  ? `Settled${order.payoutReference ? ` · ${order.payoutReference}` : ""}`
                  : "Pending settlement"}
              </span>
            )}
          </div>
          <p className="mt-1 text-sm font-bold text-stone-900">{order.buyerName}</p>
          <p className="mt-0.5 truncate text-xs text-stone-500">{summary}</p>
          <p className="mt-1 text-[11px] text-stone-400">
            {formatDateTime(order.placedAt)} · {order.deliveryPhone}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 lg:justify-end">
          <div className="text-right">
            <p className="text-base font-extrabold text-stone-900">{formatCurrency(order.totalAmount)}</p>
            <p className="text-[11px] text-stone-400">
              {order.paymentStatus === "PAID"
                ? order.paymentMethod === "RAZORPAY" ? "Paid online" : "Cash collected"
                : order.paymentMethod === "RAZORPAY" ? "Online payment pending" : "Cash on delivery"}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link to={`/farmer/orders/${order.id}`} className={buttonClasses("outline", "sm")}>
              Details
            </Link>
            <PayoutReminderButton order={order} />
            <OrderStatusActions order={order} onUpdate={onUpdate} pending={pending} compact />
          </div>
        </div>
      </div>
    </article>
  );
}
