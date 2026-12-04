import { Loader2 } from "lucide-react";
import { cn } from "../../lib/format";

export function Spinner({ className, label = "Loading" }: { className?: string; label?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-stone-500", className)} role="status">
      <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
      <span className="sr-only">{label}</span>
    </span>
  );
}

export function PageSpinner({ label = "Loading" }: { label?: string }) {
  return (
    <div className="flex min-h-[30vh] items-center justify-center sm:min-h-[40vh]">
      <Spinner className="text-base" label={label} />
    </div>
  );
}
