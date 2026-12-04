import type { OrderHistoryEntry } from "../../types/order";
import { ORDER_STATUS_LABEL } from "../../lib/constants";
import { cn, formatDateTime } from "../../lib/format";

export function StatusTimeline({ history }: { history: OrderHistoryEntry[] }) {
  const entries = [...history].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );

  if (entries.length === 0) {
    return <p className="text-sm text-stone-500">No status history yet.</p>;
  }

  return (
    <ol className="relative space-y-5 border-l border-stone-200 pl-5">
      {entries.map((entry, index) => {
        const last = index === entries.length - 1;
        const negative = entry.toStatus === "CANCELLED" || entry.toStatus === "REJECTED";
        return (
          <li key={entry.id} className="relative">
            <span
              className={cn(
                "absolute top-1 -left-[27px] h-3 w-3 rounded-full border-2 bg-white",
                negative
                  ? "border-rose-500"
                  : last
                    ? "border-emerald-600 bg-emerald-600"
                    : "border-emerald-400",
              )}
              aria-hidden
            />
            <p className="text-sm font-bold text-stone-900">
              {entry.fromStatus
                ? `${ORDER_STATUS_LABEL[entry.fromStatus]} → ${ORDER_STATUS_LABEL[entry.toStatus]}`
                : ORDER_STATUS_LABEL[entry.toStatus]}
            </p>
            {entry.note && <p className="mt-0.5 text-sm text-stone-600">{entry.note}</p>}
            <p className="mt-0.5 text-xs text-stone-400">
              {formatDateTime(entry.createdAt)}
              {entry.changedByName && <span> · by {entry.changedByName}</span>}
            </p>
          </li>
        );
      })}
    </ol>
  );
}
