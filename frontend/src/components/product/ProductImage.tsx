import { useState } from "react";
import { Sprout } from "lucide-react";
import { cn } from "../../lib/format";
import { API_BASE_URL } from "../../api/client";

export function ProductImage({
  src,
  alt,
  className,
  fallbackSeed,
}: {
  src: string | null;
  alt: string;
  className?: string;
  fallbackSeed?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={cn(
          "product-image-fallback flex items-center justify-center text-emerald-800",
          className,
        )}
        role="img"
        aria-label={alt}
      >
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-white/70 bg-white/55 px-4 py-3 backdrop-blur-sm">
          <Sprout className="h-9 w-9 opacity-80" aria-hidden />
          <span className="max-w-[80%] truncate text-xs font-bold opacity-80">
            {fallbackSeed ?? alt}
          </span>
        </div>
      </div>
    );
  }

  return (
    <img
      src={src.startsWith("/") ? `${API_BASE_URL}${src}` : src}
      alt={alt}
      className={cn("h-full w-full object-cover", className)}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}
