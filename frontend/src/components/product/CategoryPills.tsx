import type { FacetOption } from "../../types/product";
import { cn } from "../../lib/format";

export function CategoryPills({
  options,
  value,
  onChange,
}: {
  options: FacetOption[];
  value: string;
  onChange: (value: string) => void;
}) {
  const total = options.reduce((sum, option) => sum + option.count, 0);
  const all = [{ value: "", label: "All produce", count: total }, ...options];

  return (
    <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 sm:gap-2" role="group" aria-label="Filter by category">
      {all.map((option) => {
        const active = value === option.value;
        return (
          <button
            key={option.value || "all"}
            type="button"
            onClick={() => onChange(option.value)}
            aria-pressed={active}
            className={cn("category-chip flex shrink-0 items-center gap-1.5 px-3 py-2 text-xs font-medium sm:gap-2 sm:px-4 sm:py-2.5 sm:text-sm sm:font-semibold", active && "active")}
          >
            {option.label}
            <span className="chip-count">
              {option.count}
            </span>
          </button>
        );
      })}
    </div>
  );
}
