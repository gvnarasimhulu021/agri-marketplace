import type { LucideIcon } from "lucide-react";
import { cn } from "../../lib/format";

type Tone = "emerald" | "amber" | "sky" | "indigo" | "rose";

const tones: Record<Tone, string> = {
  emerald: "bg-emerald-50 text-emerald-700 ring-emerald-100",
  amber: "bg-amber-50 text-amber-700 ring-amber-100",
  sky: "bg-sky-50 text-sky-700 ring-sky-100",
  indigo: "bg-indigo-50 text-indigo-700 ring-indigo-100",
  rose: "bg-rose-50 text-rose-700 ring-rose-100",
};

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "emerald",
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: LucideIcon;
  tone?: Tone;
}) {
  return (
    <div className="stat-card p-3.5 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[10px] font-semibold tracking-[0.1em] text-stone-400 uppercase sm:text-[11px] sm:font-extrabold sm:tracking-[0.12em]">{label}</p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-stone-950 sm:mt-2 sm:text-3xl sm:font-black">{value}</p>
        </div>
        <span className={cn("rounded-xl p-2 ring-1 sm:rounded-2xl sm:p-3", tones[tone])}>
          <Icon className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden />
        </span>
      </div>
      {hint && <p className="mt-2 text-[11px] font-medium text-stone-500 sm:mt-3 sm:text-xs">{hint}</p>}
    </div>
  );
}
