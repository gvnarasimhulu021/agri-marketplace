import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "../../lib/format";

type Variant = "primary" | "secondary" | "outline" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  primary: "btn-premium text-white focus-visible:outline-emerald-600",
  secondary: "btn-gold text-stone-950 focus-visible:outline-amber-600",
  outline:
    "border border-emerald-200 bg-white/90 text-emerald-800 hover:border-emerald-400 hover:bg-emerald-50/70 focus-visible:outline-emerald-600 disabled:text-stone-400",
  ghost:
    "text-stone-600 hover:bg-emerald-50 hover:text-emerald-700 focus-visible:outline-stone-400 disabled:text-stone-300",
  danger:
    "bg-rose-600 text-white shadow-sm hover:bg-rose-700 focus-visible:outline-rose-600 disabled:bg-rose-300",
};

const sizes: Record<Size, string> = {
  sm: "h-8 gap-1 rounded-lg px-2.5 text-[11px] sm:gap-1.5 sm:px-3 sm:text-xs",
  md: "h-9 gap-1.5 rounded-xl px-3 text-xs sm:h-10 sm:gap-2 sm:px-4 sm:text-sm",
  lg: "h-10 gap-1.5 rounded-xl px-4 text-sm sm:h-12 sm:gap-2 sm:px-6 sm:text-base",
};

export function buttonClasses(variant: Variant = "primary", size: Size = "md", fullWidth = false): string {
  return cn(
    "inline-flex items-center justify-center font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed",
    variants[variant],
    sizes[size],
    fullWidth && "w-full",
  );
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: ReactNode;
}

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  fullWidth = false,
  leftIcon,
  className,
  children,
  disabled,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(buttonClasses(variant, size, fullWidth), className)}
      disabled={disabled || loading}
      {...rest}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : leftIcon}
      {children}
    </button>
  );
}
