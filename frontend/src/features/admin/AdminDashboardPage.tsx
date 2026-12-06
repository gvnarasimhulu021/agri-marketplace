import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  IndianRupee,
  Package,
  Sprout,
  Users,
  Wallet,
} from "lucide-react";
import { adminApi } from "../../api/admin.api";
import { StatCard } from "../../components/ui/StatCard";
import { PageHeading } from "../../components/layout/PageHeading";
import { PageSpinner } from "../../components/ui/Spinner";
import { Badge } from "../../components/ui/Badge";
import { EmptyState } from "../../components/ui/EmptyState";
import { OrderCard } from "../../components/order/OrderCard";
import { ORDER_STATUS_OPTIONS } from "../../lib/constants";
import { formatCurrency, formatNumber, initials } from "../../lib/format";
import { buttonClasses } from "../../components/ui/Button";
import type { AccountStatus } from "../../types/api";

const statusTone: Record<AccountStatus, "emerald" | "amber" | "rose"> = {
  ACTIVE: "emerald",
  PENDING: "amber",
  BLOCKED: "rose",
};

export function AdminDashboardPage() {
  const dashboardQuery = useQuery({
    queryKey: ["admin", "dashboard"],
    queryFn: adminApi.dashboard,
    refetchInterval: 30_000,
  });

  if (dashboardQuery.isLoading) return <PageSpinner label="Loading admin dashboard" />;

  if (dashboardQuery.isError || !dashboardQuery.data) {
    return (
      <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700" role="alert">
        {(dashboardQuery.error as Error | null)?.message ?? "Could not load the dashboard."}
      </p>
    );
  }

  const dashboard = dashboardQuery.data;
  const maxStatus = Math.max(
    1,
    ...ORDER_STATUS_OPTIONS.map((option) => dashboard.ordersByStatus[option.value] ?? 0),
  );

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeading
        eyebrow="Admin console"
        title="Marketplace overview"
        description="Live counters across users, produce and marketplace orders."
        action={
          <Link to="/admin/orders" className={buttonClasses("primary", "md")}>
            Monitor orders
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-5">
        <StatCard
          label="Total users"
          value={formatNumber(dashboard.totalUsers)}
          hint={`${formatNumber(dashboard.totalFarmers)} farmers · ${formatNumber(dashboard.totalBuyers)} buyers`}
          icon={Users}
          tone="emerald"
        />
        <StatCard
          label="Products"
          value={formatNumber(dashboard.totalProducts)}
          hint={`${formatNumber(dashboard.activeProducts)} active · ${formatNumber(dashboard.blockedProducts)} blocked`}
          icon={Package}
          tone="sky"
        />
        <StatCard
          label="Orders"
          value={formatNumber(dashboard.totalOrders)}
          hint={`${formatNumber(dashboard.codOrders)} COD · ${formatNumber(dashboard.onlineOrders)} online`}
          icon={ClipboardList}
          tone="amber"
        />
        <Link to="/admin/settlements" className="block transition hover:-translate-y-0.5">
          <StatCard
            label="Pending farmer payouts"
            value={formatCurrency(dashboard.pendingFarmerPayouts)}
            hint="Record UTRs in settlements"
            icon={Wallet}
            tone="amber"
          />
        </Link>
        <StatCard
          label="Delivered revenue"
          value={formatCurrency(dashboard.revenueDelivered)}
          hint={`${formatNumber(dashboard.ordersByStatus.DELIVERED ?? 0)} delivered orders`}
          icon={IndianRupee}
          tone="indigo"
        />
      </div>

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section className="rounded-2xl border border-stone-200 bg-white p-3.5 shadow-sm sm:p-5">
          <h2 className="text-sm font-semibold text-stone-900 sm:text-base sm:font-extrabold">Orders by status</h2>
          <p className="mt-1 text-xs text-stone-500">All-time distribution across the marketplace.</p>
          <div className="mt-4 space-y-3">
            {ORDER_STATUS_OPTIONS.map((option) => {
              const count = dashboard.ordersByStatus[option.value] ?? 0;
              return (
                <div key={option.value}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-stone-600">{option.label}</span>
                    <span className="font-bold text-stone-900">{formatNumber(count)}</span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-stone-100">
                    <div
                      className="progress-fill h-full"
                      style={{ width: `${Math.max(3, Math.round((count / maxStatus) * 100))}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-stone-100 pt-4 text-xs">
            <div>
              <p className="text-stone-400">Out of stock</p>
              <p className="font-bold text-stone-800">{formatNumber(dashboard.outOfStockProducts)} products</p>
            </div>
            <div>
              <p className="text-stone-400">Pending approvals</p>
              <p className="font-bold text-stone-800">{formatNumber(dashboard.recentUsers.filter((user) => user.status === "PENDING").length)} recent</p>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-stone-200 bg-white p-3.5 shadow-sm sm:p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-stone-900 sm:text-base sm:font-extrabold">Recent users</h2>
            <Link to="/admin/users" className="text-sm font-semibold text-emerald-700 hover:underline">
              Manage
            </Link>
          </div>
          {dashboard.recentUsers.length === 0 ? (
            <p className="mt-4 text-sm text-stone-500">No users yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-stone-100">
              {dashboard.recentUsers.map((user) => (
                <li key={user.id} className="flex items-center gap-3 py-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-stone-100 text-[11px] font-semibold text-stone-600 sm:h-9 sm:w-9 sm:text-xs sm:font-bold">
                    {initials(user.name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-stone-900 sm:text-sm sm:font-bold">{user.name}</p>
                    <p className="truncate text-xs text-stone-500">{user.email}</p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <Badge tone={user.role === "ADMIN" ? "indigo" : user.role === "FARMER" ? "emerald" : "sky"}>
                      {user.role}
                    </Badge>
                    <Badge tone={statusTone[user.status]}>{user.status}</Badge>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-stone-900">Recent orders</h2>
          <Link to="/admin/orders" className="text-sm font-semibold text-emerald-700 hover:underline">
            View all
          </Link>
        </div>
        {dashboard.recentOrders.length === 0 ? (
          <EmptyState
            icon={<ClipboardList className="h-7 w-7" />}
            title="No orders yet"
            description="Buyer checkouts will appear here for monitoring."
          />
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {dashboard.recentOrders.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                to={`/admin/orders/${order.id}`}
                perspective="ADMIN"
              />
            ))}
          </div>
        )}
      </section>

      <section className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
        <Link
          to="/admin/users"
          className="group rounded-2xl border border-stone-200 bg-white p-3.5 shadow-sm transition hover:border-emerald-300 sm:p-5"
        >
          <Users className="h-4 w-4 text-emerald-600 sm:h-5 sm:w-5" aria-hidden />
          <p className="mt-2 text-xs font-semibold text-stone-900 sm:text-sm sm:font-extrabold">Approve &amp; block users</p>
          <p className="mt-1 text-xs text-stone-500">Keep the marketplace trustworthy.</p>
        </Link>
        <Link
          to="/admin/products"
          className="group rounded-2xl border border-stone-200 bg-white p-3.5 shadow-sm transition hover:border-emerald-300 sm:p-5"
        >
          <Sprout className="h-4 w-4 text-emerald-600 sm:h-5 sm:w-5" aria-hidden />
          <p className="mt-2 text-xs font-semibold text-stone-900 sm:text-sm sm:font-extrabold">Moderate products</p>
          <p className="mt-1 text-xs text-stone-500">Block or restore listings instantly.</p>
        </Link>
        <Link
          to="/admin/orders"
          className="group rounded-2xl border border-stone-200 bg-white p-3.5 shadow-sm transition hover:border-emerald-300 sm:p-5"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-600 sm:h-5 sm:w-5" aria-hidden />
          <p className="mt-2 text-xs font-semibold text-stone-900 sm:text-sm sm:font-extrabold">Override order status</p>
          <p className="mt-1 text-xs text-stone-500">Step in when a delivery stalls.</p>
        </Link>
      </section>
    </div>
  );
}
