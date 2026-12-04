import type { OrderStatus } from "../../types/api";
import { ORDER_STATUS_LABEL } from "../../lib/constants";
import { Badge, type BadgeTone } from "../ui/Badge";

const TONES: Record<OrderStatus, BadgeTone> = {
  PENDING: "amber",
  CONFIRMED: "blue",
  OUT_FOR_DELIVERY: "indigo",
  DELIVERED: "emerald",
  CANCELLED: "stone",
  REJECTED: "rose",
};

export function OrderStatusBadge({ status, className }: { status: OrderStatus; className?: string }) {
  return (
    <Badge tone={TONES[status]} className={className}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
      {ORDER_STATUS_LABEL[status]}
    </Badge>
  );
}
