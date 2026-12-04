import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ClipboardX, XCircle } from "lucide-react";
import { ordersApi } from "../../api/orders.api";
import { ApiError } from "../../api/client";
import { Button, buttonClasses } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { Modal } from "../../components/ui/Modal";
import { PageSpinner } from "../../components/ui/Spinner";
import { Textarea } from "../../components/ui/Input";
import { Container } from "../../components/layout/Container";
import { OrderDetailView } from "../../components/order/OrderDetailView";
import { useToast } from "../../components/ui/Toast";
import { formatCurrency, isTerminalStatus } from "../../lib/format";
import type { Order } from "../../types/order";

export function BuyerOrderDetailPage() {
  const { id } = useParams();
  const orderId = Number(id);
  const queryClient = useQueryClient();
  const toast = useToast();
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState("");

  const orderQuery = useQuery({
    queryKey: ["order", orderId],
    queryFn: () => ordersApi.get(orderId),
    enabled: Number.isFinite(orderId),
    refetchInterval: (query) => {
      const order = query.state.data as Order | undefined;
      return order && !isTerminalStatus(order.status) ? 15_000 : false;
    },
  });

  const cancel = useMutation({
    mutationFn: () => ordersApi.cancel(orderId, reason.trim() || undefined),
    onSuccess: (updated) => {
      queryClient.setQueryData(["order", orderId], updated);
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      toast.success("Your order was cancelled and the stock was returned.");
      setCancelOpen(false);
      setReason("");
    },
    onError: (error) => {
      if (error instanceof ApiError) toast.error(error.message);
      else toast.error("Could not cancel this order.");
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
              ? "It may belong to a different account, or it was removed."
              : (orderQuery.error as Error | null)?.message
          }
          action={
            <Link to="/orders" className={buttonClasses("primary", "md")}>
              Back to my orders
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
        to="/orders"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-stone-500 transition hover:text-emerald-700"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        All orders
      </Link>

      <OrderDetailView
        order={order}
        viewer="BUYER"
        live
        actions={
          order.status === "PENDING" ? (
            <div className="space-y-2">
              <p className="rounded-lg bg-white/70 px-3 py-2 text-xs leading-relaxed text-emerald-900">
                Pay {formatCurrency(order.totalAmount)} in cash when this order arrives.
              </p>
              <Button
                variant="danger"
                fullWidth
                onClick={() => setCancelOpen(true)}
                leftIcon={<XCircle className="h-4 w-4" aria-hidden />}
              >
                Cancel this order
              </Button>
            </div>
          ) : undefined
        }
      />

      <Modal
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        title="Cancel this order?"
        description="Cancelling is only possible while the farmer has not confirmed the order. Stock will be returned."
        footer={
          <>
            <Button variant="outline" onClick={() => setCancelOpen(false)}>
              Keep order
            </Button>
            <Button variant="danger" onClick={() => cancel.mutate()} loading={cancel.isPending}>
              Cancel order
            </Button>
          </>
        }
      >
        <Textarea
          label="Reason (optional)"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          maxLength={300}
          rows={3}
          placeholder="Let the farmer know why you are cancelling."
          hint={`${reason.length}/300 characters`}
        />
      </Modal>
    </Container>
  );
}
