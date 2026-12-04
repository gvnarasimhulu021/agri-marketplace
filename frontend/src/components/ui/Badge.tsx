import type { ReactNode } from "react";
import { cn } from "../../lib/format";

export type BadgeTone = "emerald" | "amber" | "blue" | "indigo" | "rose" | "stone" | "sky";

const tones: Record<BadgeTone, string> = {
  emerald: "border-emerald-200 bg-emerald-50 text-emerald-800",
  amber: "border-amber-200 bg-amber-50 text-amber-800",
  blue: "border-blue-200 bg-blue-50 text-blue-800",
  indigo: "border-indigo-200 bg-indigo-50 text-indigo-800",
  rose: "border-rose-200 bg-rose-50 text-rose-800",
  stone: "border-stone-200 bg-stone-100 text-stone-700",
  sky: "border-sky-200 bg-sky-50 text-sky-800",
};

export function Badge({
  tone = "stone",
  children,
  className,
}: {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap sm:px-2.5 sm:text-xs sm:font-semibold",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
