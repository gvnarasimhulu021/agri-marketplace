import { Check } from "lucide-react";
import type { OrderStatus } from "../../types/api";
import type { OrderHistoryEntry } from "../../types/order";
import { formatDateTime } from "../../lib/format";
import { cn } from "../../lib/format";

const STEPS: { status: Exclude<OrderStatus, "CANCELLED" | "REJECTED">; label: string }[] = [
  { status: "PENDING", label: "Placed" },
  { status: "CONFIRMED", label: "Confirmed" },
  { status: "OUT_FOR_DELIVERY", label: "Out for delivery" },
  { status: "DELIVERED", label: "Delivered" },
];

export function StatusStepper({
  status,
  history,
}: {
  status: OrderStatus;
  history: OrderHistoryEntry[];
}) {
  if (status === "CANCELLED" || status === "REJECTED") {
    const entry = [...history].reverse().find((item) => item.toStatus === status);
    return (
      <div
        className={cn(
          "rounded-2xl border p-4",
          status === "CANCELLED" ? "border-stone-200 bg-stone-50" : "border-rose-200 bg-rose-50",
        )}
        role="status"
      >
        <p className={cn("text-sm font-bold", status === "CANCELLED" ? "text-stone-700" : "text-rose-800")}>
          Order {status === "CANCELLED" ? "cancelled" : "rejected"}
        </p>
        <p className="mt-1 text-sm text-stone-600">
          {entry?.note ?? "No reason was recorded."}
          {entry?.changedByName && <span className="text-stone-400"> · {entry.changedByName}</span>}
        </p>
        {entry && <p className="mt-1 text-xs text-stone-400">{formatDateTime(entry.createdAt)}</p>}
      </div>
    );
  }

  const currentIndex = STEPS.findIndex((step) => step.status === status);

  return (
    <ol className="grid grid-cols-4 gap-1" aria-label="Order progress">
      {STEPS.map((step, index) => {
        const completed = index < currentIndex;
        const current = index === currentIndex;
        const reached = completed || current;
        const entry = history.find((item) => item.toStatus === step.status);
        return (
          <li key={step.status} className="relative flex flex-col items-center text-center">
            {index > 0 && (
              <span
                className={cn(
                  "absolute top-4 right-1/2 h-0.5 w-full",
                  reached ? "bg-emerald-500" : "bg-stone-200",
                )}
                aria-hidden
              />
            )}
            <span
              className={cn(
                "relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-bold",
                completed && "border-emerald-600 bg-emerald-600 text-white",
                current && "border-emerald-600 bg-white text-emerald-700 ring-4 ring-emerald-100",
                !reached && "border-stone-200 bg-white text-stone-400",
              )}
            >
              {completed ? <Check className="h-4 w-4" aria-hidden /> : index + 1}
            </span>
            <span
              className={cn(
                "mt-2 text-[11px] font-semibold sm:text-xs",
                reached ? "text-stone-900" : "text-stone-400",
              )}
            >
              {step.label}
            </span>
            {entry && (
              <span className="mt-0.5 hidden text-[10px] leading-tight text-stone-400 sm:block">
                {formatDateTime(entry.createdAt)}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
