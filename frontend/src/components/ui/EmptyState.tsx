import type { ReactNode } from "react";
import { cn } from "../../lib/format";

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "empty-state flex flex-col items-center justify-center px-6 py-14 text-center",
        className,
      )}
    >
      {icon && <div className="mb-4 rounded-2xl bg-emerald-50 p-3 text-emerald-600">{icon}</div>}
      <h3 className="text-lg font-bold text-stone-900">{title}</h3>
      {description && <p className="mt-1 max-w-md text-sm text-stone-500">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
