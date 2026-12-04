import { useEffect, useState } from "react";
import { RotateCcw, SlidersHorizontal } from "lucide-react";
import type { FacetOption } from "../../types/product";
import { SORT_OPTIONS } from "../../lib/constants";
import { Button } from "../ui/Button";
import { Input, Select } from "../ui/Input";

export interface FilterValues {
  location: string;
  minPrice: string;
  maxPrice: string;
  sort: string;
}

export function ProductFilters({
  locations,
  value,
  onApply,
  onReset,
}: {
  locations: FacetOption[];
  value: FilterValues;
  onApply: (next: FilterValues) => void;
  onReset: () => void;
}) {
  const [draft, setDraft] = useState<FilterValues>(value);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  return (
    <div className="surface-card p-3.5 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3 sm:mb-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-stone-900 sm:text-sm sm:font-extrabold">
          <span className="trust-icon h-7 w-7 rounded-lg sm:h-8 sm:w-8 sm:rounded-xl">
            <SlidersHorizontal className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden />
          </span>
          Refine your search
        </div>
        <p className="hidden text-xs font-medium text-stone-400 sm:block">Location · price · sorting</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Select
          label="Harvest location"
          value={draft.location}
          onChange={(event) => setDraft({ ...draft, location: event.target.value })}
        >
          <option value="">All locations</option>
          {locations.map((location) => (
            <option key={location.value} value={location.value}>
              {location.label} ({location.count})
            </option>
          ))}
        </Select>
        <Input
          label="Min price (₹)"
          type="number"
          min={0}
          inputMode="numeric"
          placeholder="0"
          value={draft.minPrice}
          onChange={(event) => setDraft({ ...draft, minPrice: event.target.value })}
        />
        <Input
          label="Max price (₹)"
          type="number"
          min={0}
          inputMode="numeric"
          placeholder="Any"
          value={draft.maxPrice}
          onChange={(event) => setDraft({ ...draft, maxPrice: event.target.value })}
        />
        <Select
          label="Sort by"
          value={draft.sort}
          onChange={(event) => setDraft({ ...draft, sort: event.target.value })}
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
        <div className="flex items-end gap-2">
          <Button fullWidth onClick={() => onApply(draft)}>
            Apply
          </Button>
          <Button
            variant="ghost"
            size="md"
            onClick={() => {
              setDraft({ location: "", minPrice: "", maxPrice: "", sort: "newest" });
              onReset();
            }}
            aria-label="Reset filters"
            leftIcon={<RotateCcw className="h-4 w-4" aria-hidden />}
          />
        </div>
      </div>
    </div>
  );
}
