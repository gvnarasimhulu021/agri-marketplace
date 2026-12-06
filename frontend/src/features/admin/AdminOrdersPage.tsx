import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ClipboardList, Search } from "lucide-react";
import { adminApi } from "../../api/admin.api";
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
import { useToast } from "../../components/ui/Toast";
import type { OrderStatus } from "../../types/api";
import type { Order } from "../../types/order";

export function AdminOrdersPage() {
  const [status, setStatus] = useState<OrderStatus | "">("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const debouncedSearch = useDebounce(search, 350);
  const queryClient = useQueryClient();
  const toast = useToast();

  const ordersQuery = useQuery({
    queryKey: ["admin", "orders", { status, q: debouncedSearch, page }],
    queryFn: () =>
      adminApi.adminList({
        status: status || undefined,
        q: debouncedSearch.trim() || undefined,
        page,
        size: PAGE_SIZE,
      }),
    refetchInterval: 30_000,
  });

  const update = useMutation({
    mutationFn: ({ id, status: next, note }: { id: number; status: OrderStatus; note?: string }) =>
      adminApi.adminUpdateStatus(id, next, note),
    onSuccess: (updated) => {
      queryClient.setQueryData(["admin", "order", updated.id], updated);
      queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "dashboard"] });
      toast.success(`Order ${updated.orderNumber} is now ${updated.status.replaceAll("_", " ").toLowerCase()}.`);
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const orders = ordersQuery.data?.content ?? [];

  return (
    <div>
      <PageHeading
        eyebrow="Admin console"
        title="Order monitoring"
        description="Every order across farmers, with payment state and admin override where needed."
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
            placeholder="Order number, buyer, farmer"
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
            title="No orders match"
            description="Try a different status or clear the search."
          />
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {orders.map((order) => (
            <AdminOrderRow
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

function AdminOrderRow({
  order,
  pending,
  onUpdate,
}: {
  order: Order;
  pending: boolean;
  onUpdate: (status: OrderStatus, note?: string) => void;
}) {
  const navigate = useNavigate();
  const summary = order.items.map((item) => `${item.productTitle} × ${item.quantity}`).join(", ");
  const payoutPending = order.paymentMethod === "RAZORPAY"
    && order.paymentStatus === "PAID"
    && order.payoutStatus === "PENDING_SETTLEMENT";

  return (
    <article className="rounded-2xl border border-stone-200 bg-white p-3 shadow-sm sm:p-4">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-mono text-xs font-bold text-stone-400">{order.orderNumber}</p>
            <OrderStatusBadge status={order.status} />
            {payoutPending && (
              <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800">
                Farmer payout pending
              </span>
            )}
          </div>
          <p className="mt-1 truncate text-sm font-bold text-stone-900">
            {order.buyerName} <span className="font-normal text-stone-400">bought from</span>{" "}
            {order.farmName ?? order.farmerName}
          </p>
          <p className="mt-0.5 truncate text-xs text-stone-500">{summary}</p>
          <p className="mt-1 text-[11px] text-stone-400">
            {formatDateTime(order.placedAt)} · {order.deliveryPhone}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 xl:justify-end">
          <div className="text-right">
            <p className="text-base font-extrabold text-stone-900">{formatCurrency(order.totalAmount)}</p>
            <p className="text-[11px] text-stone-400">
              {order.paymentStatus === "PAID"
                ? order.paymentMethod === "RAZORPAY" ? "Paid online" : "Cash collected"
                : order.paymentMethod === "RAZORPAY" ? "Online payment pending" : "Cash on delivery"}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigate(`/admin/orders/${order.id}`)}
              className={buttonClasses("outline", "sm")}
            >
              Details
            </button>
            {payoutPending && (
              <button
                type="button"
                onClick={() => navigate(`/admin/orders/${order.id}`)}
                className={buttonClasses("secondary", "sm")}
              >
                Record payout
              </button>
            )}
            <OrderStatusActions order={order} onUpdate={onUpdate} pending={pending} compact />
          </div>
        </div>
      </div>
      <Link to={`/admin/orders/${order.id}`} className="sr-only">
        Open order {order.orderNumber}
      </Link>
    </article>
  );
}
