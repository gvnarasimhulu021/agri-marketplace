import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ClipboardX } from "lucide-react";
import { adminApi } from "../../api/admin.api";
import { ApiError } from "../../api/client";
import { buttonClasses } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { PageSpinner } from "../../components/ui/Spinner";
import { Container } from "../../components/layout/Container";
import { OrderDetailView } from "../../components/order/OrderDetailView";
import { OrderStatusActions } from "../../components/order/OrderStatusActions";
import { useToast } from "../../components/ui/Toast";
import { isTerminalStatus } from "../../lib/format";
import type { OrderStatus } from "../../types/api";
import type { Order } from "../../types/order";

export function AdminOrderDetailPage() {
  const { id } = useParams();
  const orderId = Number(id);
  const queryClient = useQueryClient();
  const toast = useToast();

  const orderQuery = useQuery({
    queryKey: ["admin", "order", orderId],
    queryFn: () => adminApi.adminGet(orderId),
    enabled: Number.isFinite(orderId),
    refetchInterval: (query) => {
      const order = query.state.data as Order | undefined;
      return order && !isTerminalStatus(order.status) ? 20_000 : false;
    },
  });

  const update = useMutation({
    mutationFn: ({ status, note }: { status: OrderStatus; note?: string }) =>
      adminApi.adminUpdateStatus(orderId, status, note),
    onSuccess: (updated) => {
      queryClient.setQueryData(["admin", "order", orderId], updated);
      queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "dashboard"] });
      toast.success(`Order ${updated.orderNumber} is now ${updated.status.replaceAll("_", " ").toLowerCase()}.`);
    },
    onError: (error) => {
      if (error instanceof ApiError) toast.error(error.message);
      else toast.error("Could not update this order.");
    },
  });

  if (orderQuery.isLoading) return <PageSpinner label="Loading order" />;

  if (orderQuery.isError || !orderQuery.data) {
    const notFound = orderQuery.error instanceof ApiError && orderQuery.error.status === 404;
    return (
      <Container className="py-16">
        <EmptyState
          icon={<ClipboardX className="h-7 w-7" />}
          title={notFound ? "Order not found" : "Could not load this order"}
          description={
            notFound ? "The order may have been removed." : (orderQuery.error as Error | null)?.message
          }
          action={
            <Link to="/admin/orders" className={buttonClasses("primary", "md")}>
              Back to orders
            </Link>
          }
        />
      </Container>
    );
  }

  const order = orderQuery.data;

  return (
    <Container className="py-8">
      <Link
        to="/admin/orders"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-stone-500 transition hover:text-emerald-700"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        All orders
      </Link>

      <OrderDetailView
        order={order}
        viewer="ADMIN"
        live
        actions={
          !isTerminalStatus(order.status) ? (
            <div className="space-y-3">
              <p className="rounded-lg bg-white/70 px-3 py-2 text-[11px] leading-relaxed text-emerald-900">
                You are acting as an administrator. Every change is recorded in the order history with
                your name.
              </p>
              <OrderStatusActions
                order={order}
                pending={update.isPending}
                onUpdate={(status, note) => update.mutate({ status, note })}
              />
            </div>
          ) : undefined
        }
      />
    </Container>
  );
}
