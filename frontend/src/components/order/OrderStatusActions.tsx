import { useState } from "react";
import { AlertTriangle, ArrowRight, Ban, Check } from "lucide-react";
import type { OrderStatus } from "../../types/api";
import type { Order } from "../../types/order";
import { sellerActions, type SellerAction } from "../../lib/format";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Modal";
import { Textarea } from "../ui/Input";

export function OrderStatusActions({
  order,
  onUpdate,
  pending,
  compact = false,
}: {
  order: Order;
  onUpdate: (status: OrderStatus, note?: string) => void;
  pending?: boolean;
  compact?: boolean;
}) {
  const actions = sellerActions(order.status);
  const [selected, setSelected] = useState<SellerAction | null>(null);
  const [note, setNote] = useState("");

  if (actions.length === 0) return null;

  const visible = compact ? actions.filter((action) => action.tone === "primary") : actions;

  const open = (action: SellerAction) => {
    setSelected(action);
    setNote("");
  };

  const confirm = () => {
    if (!selected) return;
    if (selected.requiresNote && !note.trim()) return;
    onUpdate(selected.status, note.trim() || undefined);
    setSelected(null);
    setNote("");
  };

  const toneClass = (tone: SellerAction["tone"]) => {
    if (tone === "danger") return "danger" as const;
    if (tone === "neutral") return "outline" as const;
    return "primary" as const;
  };

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {visible.map((action) => (
          <Button
            key={action.status}
            size={compact ? "sm" : "md"}
            variant={toneClass(action.tone)}
            onClick={() => open(action)}
            disabled={pending}
            leftIcon={
              action.status === "DELIVERED" ? (
                <Check className="h-4 w-4" aria-hidden />
              ) : action.status === "REJECTED" || action.status === "CANCELLED" ? (
                <Ban className="h-4 w-4" aria-hidden />
              ) : (
                <ArrowRight className="h-4 w-4" aria-hidden />
              )
            }
          >
            {compact ? "Advance" : action.label}
          </Button>
        ))}
      </div>

      <Modal
        open={selected !== null}
        onClose={() => setSelected(null)}
        title={selected ? `${selected.label}?` : "Update order"}
        description={
          selected
            ? `Order ${order.orderNumber} will move from ${order.status.replaceAll("_", " ").toLowerCase()} to ${selected.status.replaceAll("_", " ").toLowerCase()}.`
            : undefined
        }
        footer={
          <>
            <Button variant="outline" onClick={() => setSelected(null)}>
              Keep as is
            </Button>
            <Button
              variant={selected?.tone === "danger" ? "danger" : "primary"}
              onClick={confirm}
              disabled={pending || Boolean(selected?.requiresNote && !note.trim())}
              loading={pending}
            >
              Confirm
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {selected?.tone === "danger" && (
            <p className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-800">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              This stops the order. Reserved stock is returned to the farmer&apos;s inventory.
            </p>
          )}
          <Textarea
            label={selected?.requiresNote ? "Reason (required)" : "Note (optional)"}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={300}
            rows={3}
            placeholder="Visible to the buyer in the order history."
            hint={`${note.length}/300 characters`}
          />
        </div>
      </Modal>
    </>
  );
}
