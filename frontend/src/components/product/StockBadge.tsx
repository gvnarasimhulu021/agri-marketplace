import type { ProductStatus } from "../../types/api";
import { cn } from "../../lib/format";

export function StockBadge({
  stock,
  status,
  className,
}: {
  stock: number;
  status?: ProductStatus;
  className?: string;
}) {
  if (status === "BLOCKED") {
    return (
      <span className={cn("rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-700", className)}>
        Blocked
      </span>
    );
  }
  if (stock <= 0) {
    return (
      <span className={cn("rounded-full bg-stone-200 px-2 py-0.5 text-[11px] font-bold text-stone-600", className)}>
        Out of stock
      </span>
    );
  }
  if (stock <= 5) {
    return (
      <span className={cn("rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800", className)}>
        Only {stock} left
      </span>
    );
  }
  return (
    <span className={cn("rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-700", className)}>
      In stock
    </span>
  );
}
