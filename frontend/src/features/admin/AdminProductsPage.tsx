import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Package, Search, ShieldBan, ShieldCheck } from "lucide-react";
import { adminApi } from "../../api/admin.api";
import { CATEGORY_OPTIONS, PAGE_SIZE, UNIT_SHORT } from "../../lib/constants";
import { formatCurrency } from "../../lib/format";
import { useDebounce } from "../../hooks/useDebounce";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { Input, Select } from "../../components/ui/Input";
import { Modal } from "../../components/ui/Modal";
import { Pagination } from "../../components/ui/Pagination";
import { PageSpinner } from "../../components/ui/Spinner";
import { PageHeading } from "../../components/layout/PageHeading";
import { ProductImage } from "../../components/product/ProductImage";
import { StockBadge } from "../../components/product/StockBadge";
import { useToast } from "../../components/ui/Toast";
import type { ProductCategory, ProductStatus } from "../../types/api";
import type { Product } from "../../types/product";

interface ModerationTarget {
  product: Product;
  status: "ACTIVE" | "BLOCKED";
}

export function AdminProductsPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<ProductCategory | "">("");
  const [status, setStatus] = useState<ProductStatus | "">("");
  const [page, setPage] = useState(0);
  const [target, setTarget] = useState<ModerationTarget | null>(null);
  const debouncedSearch = useDebounce(search, 350);
  const queryClient = useQueryClient();
  const toast = useToast();

  const productsQuery = useQuery({
    queryKey: ["admin", "products", { q: debouncedSearch, category, status, page }],
    queryFn: () =>
      adminApi.products({
        q: debouncedSearch.trim() || undefined,
        category: category || undefined,
        status: status || undefined,
        page,
        size: PAGE_SIZE,
      }),
  });

  const moderate = useMutation({
    mutationFn: ({ product, status: next }: ModerationTarget) =>
      adminApi.updateProductStatus(product.id, next),
    onSuccess: (updated, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["product", updated.id] });
      toast.success(
        `${updated.title} ${variables.status === "BLOCKED" ? "blocked" : "restored"}.`,
      );
      setTarget(null);
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const products = productsQuery.data?.content ?? [];

  return (
    <div>
      <PageHeading
        eyebrow="Admin console"
        title="Product moderation"
        description="Block misleading listings or restore produce once a farmer fixes the issue."
      />

      <div className="mt-5 grid gap-3 rounded-2xl border border-stone-200 bg-white p-3 shadow-sm sm:mt-6 sm:grid-cols-2 sm:p-4 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" aria-hidden />
          <Input
            label="Search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(0);
            }}
            placeholder="Product or farmer"
            className="pl-9"
          />
        </div>
        <Select
          label="Category"
          value={category}
          onChange={(event) => {
            setCategory(event.target.value as ProductCategory | "");
            setPage(0);
          }}
        >
          <option value="">All categories</option>
          {CATEGORY_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
        <Select
          label="Status"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value as ProductStatus | "");
            setPage(0);
          }}
        >
          <option value="">All statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="OUT_OF_STOCK">Out of stock</option>
          <option value="BLOCKED">Blocked</option>
        </Select>
        <div className="flex items-end">
          <Button
            variant="outline"
            fullWidth
            onClick={() => {
              setSearch("");
              setCategory("");
              setStatus("");
              setPage(0);
            }}
          >
            Clear filters
          </Button>
        </div>
      </div>

      {productsQuery.isLoading ? (
        <PageSpinner label="Loading products" />
      ) : productsQuery.isError ? (
        <p className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">
          {(productsQuery.error as Error).message}
        </p>
      ) : products.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            icon={<Package className="h-7 w-7" />}
            title="No products match"
            description="Try a different category, status or search term."
          />
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {products.map((product) => (
            <article
              key={product.id}
              className="flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white p-3 shadow-sm sm:gap-4 sm:p-4 lg:flex-row lg:items-center"
            >
              <div className="h-16 w-full shrink-0 overflow-hidden rounded-xl bg-stone-100 sm:h-20 lg:h-16 lg:w-20">
                <ProductImage src={product.imageUrl} alt={product.title} fallbackSeed={product.title} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-bold text-stone-900">{product.title}</p>
                  <StockBadge stock={product.stockQuantity} status={product.status} />
                </div>
                <p className="mt-0.5 text-xs text-stone-500">
                  {product.categoryLabel} · {product.farmName ?? product.farmerName} · {product.harvestLocation}
                </p>
                <p className="mt-1 text-sm font-semibold text-stone-700">
                  {formatCurrency(product.pricePerUnit)}{" "}
                  <span className="text-xs font-normal text-stone-500">/ {UNIT_SHORT[product.unit]}</span>
                  <span className="ml-3 text-xs font-normal text-stone-500">
                    {product.stockQuantity} in stock
                  </span>
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {product.status === "BLOCKED" ? (
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => setTarget({ product, status: "ACTIVE" })}
                    leftIcon={<ShieldCheck className="h-3.5 w-3.5" aria-hidden />}
                  >
                    Restore
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => setTarget({ product, status: "BLOCKED" })}
                    leftIcon={<ShieldBan className="h-3.5 w-3.5" aria-hidden />}
                  >
                    Block
                  </Button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      <Pagination
        page={page}
        totalPages={productsQuery.data?.totalPages ?? 0}
        totalElements={productsQuery.data?.totalElements}
        onChange={(next) => {
          setPage(next);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
      />

      <Modal
        open={target !== null}
        onClose={() => setTarget(null)}
        title={
          target
            ? target.status === "BLOCKED"
              ? `Block ${target.product.title}?`
              : `Restore ${target.product.title}?`
            : "Moderate product"
        }
        description={
          target?.status === "BLOCKED"
            ? "The product disappears from the public catalog immediately. Existing orders keep their snapshot."
            : "The product becomes visible again if the farmer's account is active and stock is available."
        }
        footer={
          <>
            <Button variant="outline" onClick={() => setTarget(null)}>
              Cancel
            </Button>
            <Button
              variant={target?.status === "BLOCKED" ? "danger" : "primary"}
              loading={moderate.isPending}
              onClick={() => target && moderate.mutate(target)}
            >
              {target?.status === "BLOCKED" ? "Block product" : "Restore product"}
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-stone-600">
          This is an admin-only moderation action. The farmer cannot override it from their dashboard;
          they can contact you after correcting the listing.
        </p>
      </Modal>
    </div>
  );
}
