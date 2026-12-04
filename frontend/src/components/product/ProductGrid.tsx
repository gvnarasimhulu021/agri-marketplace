import { PackageSearch } from "lucide-react";
import type { ProductCard as ProductCardType } from "../../types/product";
import { EmptyState } from "../ui/EmptyState";
import { ProductCard } from "./ProductCard";

export function ProductGrid({
  products,
  loading,
  skeletonCount = 8,
  emptyTitle = "No produce found",
  emptyDescription = "Try a different search, category or location.",
}: {
  products: ProductCardType[];
  loading?: boolean;
  skeletonCount?: number;
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: skeletonCount }).map((_, index) => (
          <div key={index} className="product-card overflow-hidden p-1.5">
            <div className="aspect-[4/3] animate-pulse rounded-[18px] bg-stone-200" />
            <div className="space-y-2.5 p-3 sm:space-y-3 sm:p-4">
              <div className="h-4 w-3/4 animate-pulse rounded bg-stone-200" />
              <div className="h-3 w-1/2 animate-pulse rounded bg-stone-100" />
              <div className="h-3 w-2/3 animate-pulse rounded bg-stone-100" />
              <div className="flex justify-between pt-2">
                <div className="h-5 w-20 animate-pulse rounded bg-stone-200" />
                <div className="h-8 w-16 animate-pulse rounded-lg bg-stone-100" />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <EmptyState
        icon={<PackageSearch className="h-7 w-7" />}
        title={emptyTitle}
        description={emptyDescription}
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
