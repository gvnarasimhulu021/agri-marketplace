import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ClipboardX } from "lucide-react";
import { ordersApi } from "../../api/orders.api";
import { ApiError } from "../../api/client";
import { buttonClasses } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { PageSpinner } from "../../components/ui/Spinner";
import { Container } from "../../components/layout/Container";
import { OrderDetailView } from "../../components/order/OrderDetailView";
import { OrderStatusActions } from "../../components/order/OrderStatusActions";
import { PayoutReminderButton } from "../../components/order/PayoutReminderButton";
import { useToast } from "../../components/ui/Toast";
import { isTerminalStatus } from "../../lib/format";
import type { OrderStatus } from "../../types/api";
import type { Order } from "../../types/order";

export function FarmerOrderDetailPage() {
  const { id } = useParams();
  const orderId = Number(id);
  const queryClient = useQueryClient();
  const toast = useToast();

  const orderQuery = useQuery({
    queryKey: ["farmer", "order", orderId],
    queryFn: () => ordersApi.farmerOrder(orderId),
    enabled: Number.isFinite(orderId),
    refetchInterval: (query) => {
      const order = query.state.data as Order | undefined;
      return order && !isTerminalStatus(order.status) ? 20_000 : false;
    },
  });

  const update = useMutation({
    mutationFn: ({ status, note }: { status: OrderStatus; note?: string }) =>
      ordersApi.farmerUpdateStatus(orderId, status, note),
    onSuccess: (updated) => {
      queryClient.setQueryData(["farmer", "order", orderId], updated);
      queryClient.invalidateQueries({ queryKey: ["farmer", "orders"] });
      queryClient.invalidateQueries({ queryKey: ["farmer", "dashboard"] });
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
            notFound
              ? "It may belong to another farmer, or it was removed."
              : (orderQuery.error as Error | null)?.message
          }
          action={
            <Link to="/farmer/orders" className={buttonClasses("primary", "md")}>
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
        to="/farmer/orders"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-stone-500 transition hover:text-emerald-700"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        All orders
      </Link>

      <OrderDetailView
        order={order}
        viewer="FARMER"
        live
        actions={
          !isTerminalStatus(order.status) ||
          (order.paymentMethod === "RAZORPAY" &&
            order.paymentStatus === "PAID" &&
            order.payoutStatus === "PENDING_SETTLEMENT") ? (
            <div className="space-y-3">
              {!isTerminalStatus(order.status) && (
                <OrderStatusActions
                  order={order}
                  pending={update.isPending}
                  onUpdate={(status, note) => update.mutate({ status, note })}
                />
              )}
              <PayoutReminderButton order={order} />
            </div>
          ) : undefined
        }
      />
    </Container>
  );
}
