import type { ReactNode } from "react";
import { cn } from "../../lib/format";

export function PageHeading({
  eyebrow,
  title,
  description,
  action,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-3 sm:gap-4", className)}>
      <div>
        {eyebrow && <p className="section-eyebrow">{eyebrow}</p>}
        <h1 className="mt-1.5 text-xl font-semibold tracking-tight text-stone-950 sm:text-3xl sm:font-black">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-stone-500 sm:text-sm">{description}</p>}
      </div>
      {action && <div className="flex flex-wrap gap-2">{action}</div>}
    </div>
  );
}
