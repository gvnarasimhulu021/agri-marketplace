import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Banknote, CheckCircle2, CircleDollarSign, Wallet } from "lucide-react";
import { payoutsApi } from "../../api/payouts.api";
import type { PayoutStatus } from "../../types/order";
import { formatCurrency, formatDateTime } from "../../lib/format";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { Input, Select } from "../../components/ui/Input";
import { Modal } from "../../components/ui/Modal";
import { PageHeading } from "../../components/layout/PageHeading";
import { PageSpinner } from "../../components/ui/Spinner";
import { StatCard } from "../../components/ui/StatCard";
import { useToast } from "../../components/ui/Toast";
import type { SettlementOrder } from "../../api/payouts.api";

export function AdminSettlementsPage() {
  const [status, setStatus] = useState<PayoutStatus | "">("");
  const [selected, setSelected] = useState<SettlementOrder | null>(null);
  const [reference, setReference] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const toast = useToast();
  const settlementsQuery = useQuery({
    queryKey: ["admin", "settlements", status],
    queryFn: () => payoutsApi.adminSettlements(status || undefined),
    refetchInterval: 30_000,
  });

  const closeModal = () => {
    setSelected(null);
    setReference("");
    setFormError(null);
  };

  const settle = useMutation({
    mutationFn: () => {
      if (!selected) throw new Error("Choose a payout to settle.");
      return payoutsApi.markSettled(selected.orderId, reference.trim());
    },
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "settlements"] });
      toast.success(`Settlement recorded for ${updated.orderNumber}.`);
      closeModal();
    },
    onError: (error: Error) => setFormError(error.message),
  });

  const settlements = settlementsQuery.data;

  return (
    <div>
      <PageHeading
        eyebrow="Admin console"
        title="Settlements"
        description="Review online collections and record farmer payouts with their UTR or transaction reference."
      />
      {settlementsQuery.isLoading ? (
        <PageSpinner label="Loading settlements" />
      ) : settlementsQuery.isError ? (
        <p className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">
          {(settlementsQuery.error as Error).message}
        </p>
      ) : (
        <>
          <div className="mt-5 grid gap-3 sm:mt-6 sm:grid-cols-3">
            <StatCard
              label="Online collected"
              value={formatCurrency(settlements?.totalCollectedOnline ?? 0)}
              icon={CircleDollarSign}
              tone="sky"
            />
            <StatCard
              label="Pending payouts"
              value={formatCurrency(settlements?.pendingFarmerPayouts ?? 0)}
              icon={Wallet}
              tone="amber"
            />
            <StatCard
              label="Settled to farmers"
              value={formatCurrency(settlements?.totalSettled ?? 0)}
              icon={CheckCircle2}
              tone="emerald"
            />
          </div>

          <div className="mt-5 max-w-xs">
            <Select label="Payout status" value={status} onChange={(event) => setStatus(event.target.value as PayoutStatus | "")}>
              <option value="">All online paid orders</option>
              <option value="PENDING_SETTLEMENT">Pending settlement</option>
              <option value="SETTLED">Settled</option>
            </Select>
          </div>

          {!settlements?.orders.length ? (
            <div className="mt-5">
              <EmptyState
                icon={<Banknote className="h-7 w-7" />}
                title="No settlements found"
                description="Verified online payments awaiting or recording farmer payouts will appear here."
              />
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {settlements.orders.map((order) => (
                <article key={order.orderId} className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-mono text-xs font-bold text-stone-500">{order.orderNumber}</p>
                        <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                          order.payoutStatus === "SETTLED"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-800"
                        }`}>
                          {order.payoutStatus === "SETTLED" ? "Settled" : "Pending settlement"}
                        </span>
                      </div>
                      <p className="mt-2 text-sm font-bold text-stone-900">{order.farmerName}</p>
                      <p className="text-xs text-stone-500">{order.farmerPhone || "No phone on file"}</p>
                      <div className="mt-3 grid gap-1 text-xs text-stone-600 sm:grid-cols-2">
                        <p><span className="font-semibold">UPI:</span> {order.payoutUpiId || "Not provided"}</p>
                        <p><span className="font-semibold">Account holder:</span> {order.payoutAccountName || "Not provided"}</p>
                        <p><span className="font-semibold">Bank:</span> {order.payoutBankName || "Not provided"}</p>
                        <p><span className="font-semibold">Account:</span> {order.payoutAccountNumber || "Not provided"}</p>
                        <p><span className="font-semibold">IFSC:</span> {order.payoutIfscCode || "Not provided"}</p>
                        {order.payoutReference && (
                          <p><span className="font-semibold">UTR:</span> {order.payoutReference}</p>
                        )}
                      </div>
                      {order.settledAt && (
                        <p className="mt-2 text-[11px] text-stone-400">Settled {formatDateTime(order.settledAt)}</p>
                      )}
                      {order.payoutReminderAt && (
                        <p className="mt-1 text-[11px] font-semibold text-amber-700">
                          Farmer requested payout {formatDateTime(order.payoutReminderAt)}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center justify-between gap-4 border-t border-stone-100 pt-3 lg:flex-col lg:items-end lg:border-0 lg:pt-0">
                      <div className="text-right">
                        <p className="text-lg font-black text-stone-900">{formatCurrency(order.payableAmount)}</p>
                        <p className="text-[11px] text-stone-500">Payable · total {formatCurrency(order.orderTotal)}</p>
                      </div>
                      {order.payoutStatus === "PENDING_SETTLEMENT" && (
                        <Button size="sm" onClick={() => setSelected(order)}>Mark settled</Button>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      <Modal
        open={selected !== null}
        onClose={closeModal}
        title="Record farmer payout"
        description={selected ? `Enter the UTR or transaction reference for ${selected.orderNumber}.` : undefined}
        footer={
          <>
            <Button variant="outline" onClick={closeModal}>Cancel</Button>
            <Button loading={settle.isPending} onClick={() => {
              if (!reference.trim()) {
                setFormError("Enter the UTR or transaction reference.");
                return;
              }
              setFormError(null);
              settle.mutate();
            }}>
              Confirm settlement
            </Button>
          </>
        }
      >
        <Input
          label="UTR / transaction reference"
          value={reference}
          onChange={(event) => setReference(event.target.value)}
          required
          maxLength={100}
          autoFocus
        />
        {formError && <p className="mt-3 text-sm text-rose-700" role="alert">{formError}</p>}
      </Modal>
    </div>
  );
}
