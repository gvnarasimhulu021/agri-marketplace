import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  IndianRupee,
  Package,
  Plus,
  Truck,
  Wallet,
} from "lucide-react";
import { ordersApi } from "../../api/orders.api";
import { StatCard } from "../../components/ui/StatCard";
import { PageHeading } from "../../components/layout/PageHeading";
import { PageSpinner } from "../../components/ui/Spinner";
import { EmptyState } from "../../components/ui/EmptyState";
import { OrderCard } from "../../components/order/OrderCard";
import { buttonClasses } from "../../components/ui/Button";
import { useAuth } from "../auth/AuthContext";
import { formatCurrency, formatNumber } from "../../lib/format";

export function FarmerDashboardPage() {
  const { user } = useAuth();
  const dashboardQuery = useQuery({
    queryKey: ["farmer", "dashboard"],
    queryFn: ordersApi.farmerDashboard,
  });
  const ordersQuery = useQuery({
    queryKey: ["farmer", "orders", { recent: true }],
    queryFn: () => ordersApi.farmerOrders({ page: 0, size: 5 }),
    refetchInterval: 20_000,
  });

  if (dashboardQuery.isLoading) return <PageSpinner label="Loading dashboard" />;

  if (dashboardQuery.isError || !dashboardQuery.data) {
    return (
      <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700" role="alert">
        {(dashboardQuery.error as Error | null)?.message ?? "Could not load your dashboard."}
      </p>
    );
  }

  const dashboard = dashboardQuery.data;
  const firstName = user?.name.split(" ")[0] ?? "farmer";

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeading
        eyebrow={user?.farmName ?? "Farmer workspace"}
        title={`Welcome back, ${firstName}`}
        description="Your produce, pending orders and delivered revenue at a glance."
        action={
          <Link to="/farmer/products/new" className={buttonClasses("primary", "md")}>
            <Plus className="h-4 w-4" aria-hidden />
            Add product
          </Link>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-5">
        <StatCard
          label="Active products"
          value={formatNumber(dashboard.activeProducts)}
          hint={`${formatNumber(dashboard.totalProducts)} products in total`}
          icon={Package}
          tone="emerald"
        />
        <StatCard
          label="Pending orders"
          value={formatNumber(dashboard.pendingOrders)}
          hint={`${formatNumber(dashboard.totalOrders)} orders received`}
          icon={ClipboardList}
          tone="amber"
        />
        <StatCard
          label="Delivered orders"
          value={formatNumber(dashboard.deliveredOrders)}
          hint="Completed successfully"
          icon={CheckCircle2}
          tone="sky"
        />
        <StatCard
          label="Revenue delivered"
          value={formatCurrency(dashboard.revenueDelivered)}
          hint="Cash collected on delivered orders"
          icon={IndianRupee}
          tone="indigo"
        />
        <Link to="/farmer/orders" className="block transition hover:-translate-y-0.5">
          <StatCard
            label="Unsettled online payments"
            value={formatCurrency(dashboard.unsettledOnlinePaymentAmount)}
            hint={`${formatNumber(dashboard.unsettledOnlinePaymentCount)} orders awaiting admin payout`}
            icon={Wallet}
            tone="amber"
          />
        </Link>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
        <Link
          to="/farmer/products"
          className="group flex items-center justify-between rounded-2xl border border-stone-200 bg-white p-3.5 shadow-sm transition hover:border-emerald-300 sm:p-5"
        >
          <div>
            <p className="text-xs font-semibold text-stone-900 sm:text-sm sm:font-extrabold">Manage your products</p>
            <p className="mt-1 text-xs text-stone-500">Edit prices, stock and photos.</p>
          </div>
          <ArrowRight className="h-4 w-4 text-stone-300 transition group-hover:translate-x-1 group-hover:text-emerald-600 sm:h-5 sm:w-5" aria-hidden />
        </Link>
        <Link
          to="/farmer/orders"
          className="group flex items-center justify-between rounded-2xl border border-stone-200 bg-white p-3.5 shadow-sm transition hover:border-emerald-300 sm:p-5"
        >
          <div>
            <p className="text-xs font-semibold text-stone-900 sm:text-sm sm:font-extrabold">Advance deliveries</p>
            <p className="mt-1 text-xs text-stone-500">Confirm, dispatch and mark delivered.</p>
          </div>
          <Truck className="h-4 w-4 text-stone-300 transition group-hover:text-emerald-600 sm:h-5 sm:w-5" aria-hidden />
        </Link>
      </div>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold text-stone-900 sm:text-lg sm:font-extrabold">Recent orders</h2>
          <Link to="/farmer/orders" className="text-sm font-semibold text-emerald-700 hover:underline">
            View all
          </Link>
        </div>
        {ordersQuery.isLoading ? (
          <PageSpinner label="Loading recent orders" />
        ) : ordersQuery.isError ? (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">
            {(ordersQuery.error as Error).message}
          </p>
        ) : (ordersQuery.data?.content.length ?? 0) === 0 ? (
          <EmptyState
            icon={<ClipboardList className="h-7 w-7" />}
            title="No orders yet"
            description="When a buyer places an order for your produce it will appear here."
          />
        ) : (
          <div className="space-y-3">
            {ordersQuery.data?.content.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                to={`/farmer/orders/${order.id}`}
                perspective="FARMER"
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
