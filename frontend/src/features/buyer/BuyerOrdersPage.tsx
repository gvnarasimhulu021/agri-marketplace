import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ClipboardList, Search } from "lucide-react";
import { ordersApi } from "../../api/orders.api";
import { OrderCard } from "../../components/order/OrderCard";
import { EmptyState } from "../../components/ui/EmptyState";
import { Input } from "../../components/ui/Input";
import { Pagination } from "../../components/ui/Pagination";
import { Select } from "../../components/ui/Input";
import { PageSpinner } from "../../components/ui/Spinner";
import { Container } from "../../components/layout/Container";
import { PageHeading } from "../../components/layout/PageHeading";
import { useDebounce } from "../../hooks/useDebounce";
import { ORDER_STATUS_OPTIONS, PAGE_SIZE } from "../../lib/constants";
import { buttonClasses } from "../../components/ui/Button";
import type { OrderStatus } from "../../types/api";

export function BuyerOrdersPage() {
  const [status, setStatus] = useState<OrderStatus | "">("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const debouncedSearch = useDebounce(search, 350);

  const ordersQuery = useQuery({
    queryKey: ["orders", { status, q: debouncedSearch, page }],
    queryFn: () =>
      ordersApi.list({
        status: status || undefined,
        q: debouncedSearch.trim() || undefined,
        page,
        size: PAGE_SIZE,
      }),
    refetchInterval: 20_000,
  });

  const orders = ordersQuery.data?.content ?? [];

  return (
    <Container className="py-8">
      <PageHeading
        eyebrow="Your account"
        title="My orders"
        description="Track every delivery and re-check the status as farmers update it."
        action={
          <Link to="/" className={buttonClasses("outline", "md")}>
            Continue shopping
          </Link>
        }
      />

      <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:flex-row sm:items-end">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" aria-hidden />
          <Input
            label="Search orders"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(0);
            }}
            placeholder="Order number, farmer or buyer"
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
        <PageSpinner label="Loading your orders" />
      ) : ordersQuery.isError ? (
        <p className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700" role="alert">
          {(ordersQuery.error as Error).message}
        </p>
      ) : orders.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            icon={<ClipboardList className="h-7 w-7" />}
            title={status || debouncedSearch ? "No orders match these filters" : "No orders yet"}
            description={
              status || debouncedSearch
                ? "Try a different status or clear the search."
                : "Once you check out, your orders and their live status will appear here."
            }
            action={
              !status && !debouncedSearch ? (
                <Link to="/" className={buttonClasses("primary", "md")}>
                  Browse produce
                </Link>
              ) : undefined
            }
          />
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {orders.map((order) => (
            <OrderCard key={order.id} order={order} to={`/orders/${order.id}`} perspective="BUYER" />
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
    </Container>
  );
}
