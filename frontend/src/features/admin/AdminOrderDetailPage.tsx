import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ClipboardX, Wallet } from "lucide-react";
import { adminApi } from "../../api/admin.api";
import { payoutsApi } from "../../api/payouts.api";
import { ApiError } from "../../api/client";
import { Button, buttonClasses } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { Input } from "../../components/ui/Input";
import { Modal } from "../../components/ui/Modal";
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
  const [settlementOpen, setSettlementOpen] = useState(false);
  const [payoutReference, setPayoutReference] = useState("");
  const [settlementError, setSettlementError] = useState<string | null>(null);

  const orderQuery = useQuery({
    queryKey: ["admin", "order", orderId],
    queryFn: () => adminApi.adminGet(orderId),
    enabled: Number.isFinite(orderId),
    refetchInterval: (query) => {
      const order = query.state.data as Order | undefined;
      return order && !isTerminalStatus(order.status) ? 20_000 : false;
    },
  });
  const settlementDetailsQuery = useQuery({
    queryKey: ["admin", "settlement-order", orderId],
    queryFn: () => payoutsApi.adminSettlement(orderId),
    enabled: orderQuery.data?.paymentMethod === "RAZORPAY"
      && orderQuery.data.paymentStatus === "PAID"
      && orderQuery.data.payoutStatus === "PENDING_SETTLEMENT",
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

  const closeSettlement = () => {
    setSettlementOpen(false);
    setPayoutReference("");
    setSettlementError(null);
  };

  const settle = useMutation({
    mutationFn: () => {
      if (!payoutReference.trim()) throw new Error("Enter the UTR or transaction reference.");
      return payoutsApi.markSettled(orderId, payoutReference.trim());
    },
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "order", orderId] });
      queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "settlements"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "settlement-order", orderId] });
      queryClient.invalidateQueries({ queryKey: ["admin", "dashboard"] });
      toast.success(`Settlement recorded for ${updated.orderNumber}.`);
      closeSettlement();
    },
    onError: (error: Error) => setSettlementError(error.message),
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
  const payoutPending = order.paymentMethod === "RAZORPAY"
    && order.paymentStatus === "PAID"
    && order.payoutStatus === "PENDING_SETTLEMENT";
  const orderInProgress = !isTerminalStatus(order.status);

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
          payoutPending || orderInProgress ? (
            <div className="space-y-3">
              {payoutPending && (
                <div className="rounded-xl border border-amber-200 bg-white/80 p-3">
                  <p className="text-sm font-bold text-stone-900">Farmer payout is pending</p>
                  <p className="mt-1 text-xs leading-relaxed text-stone-600">
                    Transfer the payable amount using the farmer&apos;s saved UPI or bank details, then record the UTR here.
                  </p>
                  {settlementDetailsQuery.isLoading ? (
                    <p className="mt-3 text-xs text-stone-500">Loading farmer payout details...</p>
                  ) : settlementDetailsQuery.isError ? (
                    <p className="mt-3 text-xs text-rose-700" role="alert">
                      Could not load payout details: {(settlementDetailsQuery.error as Error).message}
                    </p>
                  ) : settlementDetailsQuery.data ? (
                    <div className="mt-3 grid gap-1 rounded-lg bg-stone-50 p-2.5 text-xs text-stone-700 sm:grid-cols-2">
                      <p><span className="font-semibold">Payable:</span> ₹{settlementDetailsQuery.data.payableAmount.toFixed(2)}</p>
                      <p><span className="font-semibold">UPI:</span> {settlementDetailsQuery.data.payoutUpiId || "Not provided"}</p>
                      <p><span className="font-semibold">Account holder:</span> {settlementDetailsQuery.data.payoutAccountName || "Not provided"}</p>
                      <p><span className="font-semibold">Bank:</span> {settlementDetailsQuery.data.payoutBankName || "Not provided"}</p>
                      <p><span className="font-semibold">Account:</span> {settlementDetailsQuery.data.payoutAccountNumber || "Not provided"}</p>
                      <p><span className="font-semibold">IFSC:</span> {settlementDetailsQuery.data.payoutIfscCode || "Not provided"}</p>
                    </div>
                  ) : null}
                  <Button
                    className="mt-3"
                    size="sm"
                    leftIcon={<Wallet className="h-3.5 w-3.5" aria-hidden />}
                    onClick={() => setSettlementOpen(true)}
                  >
                    Record payout
                  </Button>
                </div>
              )}
              {orderInProgress && (
                <div className="space-y-3">
                  <p className="rounded-lg bg-white/70 px-3 py-2 text-[11px] leading-relaxed text-emerald-900">
                    You are acting as an administrator. Every order status change is recorded in its history.
                  </p>
                  <OrderStatusActions
                    order={order}
                    pending={update.isPending}
                    onUpdate={(status, note) => update.mutate({ status, note })}
                  />
                </div>
              )}
            </div>
          ) : undefined
        }
      />

      <Modal
        open={settlementOpen}
        onClose={closeSettlement}
        title="Record farmer payout"
        description="Enter the UTR or transaction reference after transferring the funds to the farmer."
        footer={
          <>
            <Button variant="outline" onClick={closeSettlement}>Cancel</Button>
            <Button
              loading={settle.isPending}
              onClick={() => {
                if (!payoutReference.trim()) {
                  setSettlementError("Enter the UTR or transaction reference.");
                  return;
                }
                setSettlementError(null);
                settle.mutate();
              }}
            >
              Confirm settlement
            </Button>
          </>
        }
      >
        <Input
          label="UTR / transaction reference"
          value={payoutReference}
          onChange={(event) => setPayoutReference(event.target.value)}
          required
          maxLength={100}
          autoFocus
        />
        {settlementError && <p className="mt-3 text-sm text-rose-700" role="alert">{settlementError}</p>}
      </Modal>
    </Container>
  );
}
