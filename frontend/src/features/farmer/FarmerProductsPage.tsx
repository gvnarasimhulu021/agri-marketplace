import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Package, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { farmerProductsApi } from "../../api/farmerProducts.api";
import { CATEGORY_OPTIONS, PAGE_SIZE, PRODUCT_STATUS_LABEL, UNIT_SHORT } from "../../lib/constants";
import { formatCurrency } from "../../lib/format";
import { useDebounce } from "../../hooks/useDebounce";
import { Button, buttonClasses } from "../../components/ui/Button";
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

export function FarmerProductsPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<ProductCategory | "">("");
  const [status, setStatus] = useState<ProductStatus | "">("");
  const [page, setPage] = useState(0);
  const [toDelete, setToDelete] = useState<Product | null>(null);
  const debouncedSearch = useDebounce(search, 350);
  const queryClient = useQueryClient();
  const toast = useToast();

  const productsQuery = useQuery({
    queryKey: ["farmer", "products", { q: debouncedSearch, category, status, page }],
    queryFn: () =>
      farmerProductsApi.list({
        q: debouncedSearch.trim() || undefined,
        category: category || undefined,
        status: status || undefined,
        page,
        size: PAGE_SIZE,
      }),
  });

  const remove = useMutation({
    mutationFn: (id: number) => farmerProductsApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["farmer", "products"] });
      queryClient.invalidateQueries({ queryKey: ["farmer", "dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      toast.success("Product removed.");
      setToDelete(null);
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const products = productsQuery.data?.content ?? [];

  return (
    <div>
      <PageHeading
        eyebrow="Farmer workspace"
        title="Your products"
        description="Add produce, keep stock accurate and update prices before the next harvest."
        action={
          <Link to="/farmer/products/new" className={buttonClasses("primary", "md")}>
            <Plus className="h-4 w-4" aria-hidden />
            Add product
          </Link>
        }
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
            placeholder="Tomatoes, rice…"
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
          {(["ACTIVE", "OUT_OF_STOCK", "BLOCKED"] as ProductStatus[]).map((value) => (
            <option key={value} value={value}>
              {PRODUCT_STATUS_LABEL[value]}
            </option>
          ))}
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
            title={search || category || status ? "No products match" : "No products yet"}
            description={
              search || category || status
                ? "Try clearing the filters."
                : "List your first product so buyers can find your farm."
            }
            action={
              !search && !category && !status ? (
                <Link to="/farmer/products/new" className={buttonClasses("primary", "md")}>
                  Add your first product
                </Link>
              ) : undefined
            }
          />
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {products.map((product) => (
            <article
              key={product.id}
              className="flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white p-3 shadow-sm sm:gap-4 sm:p-4 sm:flex-row sm:items-center"
            >
              <div className="h-16 w-full shrink-0 overflow-hidden rounded-xl bg-stone-100 sm:h-16 sm:w-20">
                <ProductImage src={product.imageUrl} alt={product.title} fallbackSeed={product.title} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-bold text-stone-900">{product.title}</p>
                  <StockBadge stock={product.stockQuantity} status={product.status} />
                </div>
                <p className="mt-0.5 text-xs text-stone-500">
                  {product.categoryLabel} · {product.harvestLocation}
                </p>
                <p className="mt-1 text-sm font-semibold text-stone-700">
                  {formatCurrency(product.pricePerUnit)}{" "}
                  <span className="text-xs font-normal text-stone-500">/ {UNIT_SHORT[product.unit]}</span>
                  <span className="ml-3 text-xs font-normal text-stone-500">
                    {product.stockQuantity} in stock
                  </span>
                </p>
              </div>
              <div className="flex shrink-0 gap-2">
                <Link to={`/farmer/products/${product.id}/edit`} className={buttonClasses("outline", "sm")}>
                  <Pencil className="h-3.5 w-3.5" aria-hidden />
                  Edit
                </Link>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setToDelete(product)}
                  leftIcon={<Trash2 className="h-3.5 w-3.5" aria-hidden />}
                  className="text-rose-600 hover:bg-rose-50"
                >
                  Delete
                </Button>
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
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        title="Delete this product?"
        description={
          toDelete
            ? `${toDelete.title} will be removed from the catalog. Past orders keep their snapshot.`
            : undefined
        }
        footer={
          <>
            <Button variant="outline" onClick={() => setToDelete(null)}>
              Keep product
            </Button>
            <Button
              variant="danger"
              loading={remove.isPending}
              onClick={() => toDelete && remove.mutate(toDelete.id)}
            >
              Delete product
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-stone-600">
          If this product has ever been ordered, it is archived instead of being erased so buyer order
          history stays accurate. It disappears from your active listing either way.
        </p>
      </Modal>
    </div>
  );
}
