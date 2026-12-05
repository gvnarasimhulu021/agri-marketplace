import { useCallback, useEffect, useRef, useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  BadgeIndianRupee,
  ClipboardList,
  LayoutDashboard,
  Leaf,
  Search,
  ShieldCheck,
  ShoppingBasket,
  Sparkles,
  Sprout,
  Truck,
  Wallet,
  Wheat,
  X,
} from "lucide-react";
import { productsApi } from "../../api/products.api";
import { useAuth } from "../auth/AuthContext";
import { CategoryPills } from "../../components/product/CategoryPills";
import { ProductFilters, type FilterValues } from "../../components/product/ProductFilters";
import { ProductGrid } from "../../components/product/ProductGrid";
import { Container } from "../../components/layout/Container";
import { Button } from "../../components/ui/Button";
import { Pagination } from "../../components/ui/Pagination";
import { useDebounce } from "../../hooks/useDebounce";
import { PAGE_SIZE } from "../../lib/constants";
import { cn, formatNumber } from "../../lib/format";
import type { ProductCategory } from "../../types/api";

const showcaseCategories: { icon: typeof Sprout; label: string; note: string; value: ProductCategory }[] = [
  { icon: Sprout, label: "Vegetables", note: "Picked this morning", value: "VEGETABLES" },
  { icon: Leaf, label: "Fruits", note: "Sweet & seasonal", value: "FRUITS" },
  { icon: Wheat, label: "Grains", note: "Farm-milled", value: "GRAINS" },
  { icon: ShoppingBasket, label: "Dairy", note: "Fresh daily", value: "DAIRY" },
];

const trustItems = [
  { icon: ShieldCheck, title: "Verified farms", text: "Every farmer is reviewed before listing." },
  { icon: Truck, title: "Farm-fresh delivery", text: "Produce travels direct from the farm." },
  { icon: Wallet, title: "Cash on delivery", text: "Pay the farmer in cash when your order arrives." },
  { icon: BadgeIndianRupee, title: "Free over ₹500", text: "Flat ₹49 delivery below the threshold." },
];

export function CatalogPage() {
  const { user } = useAuth();
  const role = user?.role as "BUYER" | "FARMER" | "ADMIN" | undefined;

  if (role === "FARMER") return <Navigate to="/farmer" replace />;
  if (role === "ADMIN") return <Navigate to="/admin" replace />;
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get("q") ?? "";
  const category = (searchParams.get("category") ?? "") as ProductCategory | "";
  const location = searchParams.get("location") ?? "";
  const minPrice = searchParams.get("minPrice") ?? "";
  const maxPrice = searchParams.get("maxPrice") ?? "";
  const sort = searchParams.get("sort") ?? "newest";
  const page = Number(searchParams.get("page") ?? "0");

  const [search, setSearch] = useState(q);
  const debouncedSearch = useDebounce(search, 400);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const preserveSearchFocusRef = useRef(false);

  const updateParams = useCallback(
    (updates: Record<string, string | undefined>, resetPage = true) => {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current);
          for (const [key, value] of Object.entries(updates)) {
            if (value) next.set(key, value);
            else next.delete(key);
          }
          if (resetPage) next.delete("page");
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const isSearchActive = Boolean(q || search.trim());
  const isCompactBrowse = Boolean(user || isSearchActive || category || location || minPrice || maxPrice || sort !== "newest");
  const searchPending = isSearchActive && search.trim() !== q;
  const scrollToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);
  const previousQueryRef = useRef(q);
  const previousCompactModeRef = useRef(isCompactBrowse);

  useEffect(() => {
    if (previousQueryRef.current !== q) {
      previousQueryRef.current = q;
      return;
    }

    const nextQuery = debouncedSearch.trim();
    if (nextQuery !== search.trim() || nextQuery === q) return;
    preserveSearchFocusRef.current = document.activeElement === searchInputRef.current;
    updateParams({ q: nextQuery || undefined });
    scrollToTop();
  }, [debouncedSearch, q, search, updateParams, scrollToTop]);

  useEffect(() => {
    setSearch(q);
  }, [q]);

  useEffect(() => {
    if (!previousCompactModeRef.current && isCompactBrowse && preserveSearchFocusRef.current) {
      searchInputRef.current?.focus({ preventScroll: true });
    }
    previousCompactModeRef.current = isCompactBrowse;
    preserveSearchFocusRef.current = false;
  }, [isCompactBrowse]);

  const farmerId = user?.role === "FARMER" ? user.id : undefined;
  const productsQuery = useQuery({
    queryKey: ["products", { q, category, location, minPrice, maxPrice, farmerId, sort, page }],
    queryFn: () =>
      productsApi.search({
        q: q || undefined,
        category: category || undefined,
        location: location || undefined,
        minPrice: minPrice ? Number(minPrice) : undefined,
        maxPrice: maxPrice ? Number(maxPrice) : undefined,
        farmerId,
        sort: sort as "newest" | "price_asc" | "price_desc" | "title",
        page,
        size: PAGE_SIZE,
      }),
  });

  const categoriesQuery = useQuery({ queryKey: ["products", "categories"], queryFn: productsApi.categories });
  const locationsQuery = useQuery({ queryKey: ["products", "locations"], queryFn: productsApi.locations });
  const categoryCounts = new Map((categoriesQuery.data ?? []).map((option) => [option.value, option.count]));

  const filters: FilterValues = { location, minPrice, maxPrice, sort };
  const activeChips: { key: string; label: string; clear: Record<string, undefined> }[] = [];
  if (q) activeChips.push({ key: "q", label: `“${q}”`, clear: { q: undefined } });
  if (category) {
    const found = categoriesQuery.data?.find((option) => option.value === category);
    activeChips.push({ key: "category", label: found?.label ?? category, clear: { category: undefined } });
  }
  if (location) activeChips.push({ key: "location", label: location, clear: { location: undefined } });
  if (minPrice) activeChips.push({ key: "minPrice", label: `Min ₹${minPrice}`, clear: { minPrice: undefined } });
  if (maxPrice) activeChips.push({ key: "maxPrice", label: `Max ₹${maxPrice}`, clear: { maxPrice: undefined } });
  if (sort !== "newest") {
    const sortLabel =
      sort === "price_asc"
        ? "Price: low to high"
        : sort === "price_desc"
          ? "Price: high to low"
          : "Name A–Z";
    activeChips.push({ key: "sort", label: `Sort: ${sortLabel}`, clear: { sort: undefined } });
  }

  const resetAll = () => {
    setSearch("");
    setSearchParams(new URLSearchParams(), { replace: true });
    scrollToTop();
  };

  const selectCategory = useCallback(
    (value: string | undefined) => {
      updateParams({ category: value || undefined });
      scrollToTop();
    },
    [updateParams, scrollToTop],
  );

  const activeCategoryLabel = category
    ? categoriesQuery.data?.find((option) => option.value === category)?.label ?? category
    : "";
  const firstName = user?.name.split(" ")[0];
  const searchForm = (
    <form
      className={cn(
        "hero-search flex items-center gap-1.5 p-1.5 sm:gap-2 sm:p-2",
        isCompactBrowse ? "compact-search w-full max-w-4xl rounded-xl" : "mt-6 max-w-xl rounded-2xl sm:mt-8",
      )}
      onSubmit={(event) => {
        event.preventDefault();
        preserveSearchFocusRef.current = document.activeElement === searchInputRef.current;
        updateParams({ q: search.trim() || undefined });
        scrollToTop();
      }}
      role="search"
    >
      <label htmlFor="catalog-search" className="sr-only">
        Search produce
      </label>
      <div className="flex min-w-0 flex-1 items-center gap-2 px-2">
        <Search className="h-4 w-4 shrink-0 text-emerald-700 sm:h-5 sm:w-5" aria-hidden />
        <input
          ref={searchInputRef}
          id="catalog-search"
          value={search}
          onChange={(event) => {
            const nextSearch = event.target.value;
            if (!isCompactBrowse && nextSearch.trim()) {
              preserveSearchFocusRef.current = document.activeElement === searchInputRef.current;
              scrollToTop();
            }
            setSearch(nextSearch);
          }}
          placeholder="Search tomatoes, mangoes, rice…"
          className="min-w-0 flex-1 bg-transparent py-1.5 text-xs font-medium text-stone-900 placeholder:text-stone-400 focus:outline-none sm:py-2 sm:text-sm"
        />
      </div>
      <Button type="submit" size={isCompactBrowse ? "md" : "lg"} className="shrink-0">
        Search
      </Button>
    </form>
  );

  return (
    <div>
      <section className={cn("hero-panel", isCompactBrowse && "hidden")}>
        <Container className="relative grid gap-5 py-6 sm:gap-12 sm:py-14 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:py-20">
          <div className="max-w-2xl">
            <p className="hero-eyebrow">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" aria-hidden />
              {user ? "Welcome back" : "Direct from Indian farms"}
            </p>

            {user ? (
              <>
                <h1 className="mt-4 text-2xl leading-tight font-semibold tracking-tight sm:mt-5 sm:text-4xl sm:font-black sm:leading-[1.08] lg:text-5xl">
                  Hi {firstName},
                  <br />
                  <span className="hero-accent">what&apos;s fresh today?</span>
                </h1>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-emerald-50/85 sm:mt-4 sm:text-base">
                  {role === "BUYER"
                    ? "Pick today's harvest from verified local farms. Pay cash when it arrives."
                    : role === "FARMER"
                      ? "Browse the market, or jump back to your farm dashboard."
                      : "Browse the marketplace, or jump back to the admin dashboard."}
                </p>
              </>
            ) : (
              <>
                <h1 className="mt-4 text-3xl leading-tight font-semibold tracking-tight sm:mt-5 sm:text-5xl sm:font-black sm:leading-[1.04] lg:text-6xl">
                  Farm-fresh produce,
                  <br />
                  <span className="hero-accent">delivered to your door.</span>
                </h1>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-emerald-50/85 sm:mt-5 sm:text-lg">
                  Seasonal vegetables, fruits, grains and dairy from verified local farmers, delivered
                  fresh to your door. Pay cash when your order arrives.
                </p>
              </>
            )}

            {!isCompactBrowse && searchForm}

            <div className="mt-4 hidden flex-wrap items-center gap-2.5 text-xs font-semibold text-emerald-50/90 sm:mt-7 sm:flex">
              {user ? (
                <>
                  {role === "BUYER" ? (
                    <>
                      <Link to="/orders" className="hero-metric transition hover:bg-white/15">
                        <ClipboardList className="h-4 w-4 text-emerald-300" aria-hidden />
                        My orders
                      </Link>
                      <Link to="/cart" className="hero-metric transition hover:bg-white/15">
                        <ShoppingBasket className="h-4 w-4 text-emerald-300" aria-hidden />
                        Cart
                      </Link>
                    </>
                  ) : (
                    <Link
                      to={role === "ADMIN" ? "/admin" : "/farmer"}
                      className="hero-metric transition hover:bg-white/15"
                    >
                      <LayoutDashboard className="h-4 w-4 text-emerald-300" aria-hidden />
                      Open dashboard
                    </Link>
                  )}
                  <span className="hero-metric">
                    <Truck className="h-4 w-4 text-emerald-300" aria-hidden />
                    Free over ₹500
                  </span>
                  <span className="hero-metric">
                    <Wallet className="h-4 w-4 text-amber-300" aria-hidden />
                    Cash on delivery
                  </span>
                </>
              ) : (
                <>
                  <span className="hero-metric">
                    <Sprout className="h-4 w-4 text-emerald-300" aria-hidden />
                    {formatNumber(productsQuery.data?.totalElements ?? 0)} products today
                  </span>
                  <span className="hero-metric">
                    <Truck className="h-4 w-4 text-emerald-300" aria-hidden />
                    Free delivery above ₹500
                  </span>
                  <span className="hero-metric">
                    <Wallet className="h-4 w-4 text-amber-300" aria-hidden />
                    Cash on delivery
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="hero-showcase relative hidden p-6 lg:block">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold tracking-[0.2em] text-emerald-100/70 uppercase">
                  Today&apos;s harvest
                </p>
                <p className="mt-1 text-lg font-extrabold">From farm to your kitchen</p>
              </div>
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/20 bg-white/10">
                <Leaf className="h-5 w-5 text-amber-300" aria-hidden />
              </span>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              {showcaseCategories.map((item) => {
                const active = category === item.value;
                const count = categoryCounts.get(item.value);
                return (
                  <button
                    key={item.label}
                    type="button"
                    aria-pressed={active}
                    onClick={() => selectCategory(active ? undefined : item.value)}
                    className={cn(
                      "showcase-tile p-4 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300",
                      active && "ring-2 ring-amber-300",
                    )}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/10">
                        <item.icon className="h-4 w-4 text-amber-200" aria-hidden />
                      </span>
                      {count != null && (
                        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-emerald-50">
                          {count}
                        </span>
                      )}
                    </span>
                    <p className="mt-3 text-sm font-bold text-white">{item.label}</p>
                    <p className="mt-0.5 text-[11px] text-emerald-100/70">{item.note}</p>
                  </button>
                );
              })}
            </div>

            <div className="mt-3 flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 p-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-300 text-stone-950">
                <Truck className="h-4 w-4" aria-hidden />
              </span>
              <div>
                <p className="text-xs font-bold text-white">Pay on delivery</p>
                <p className="text-[11px] text-emerald-100/70">Pay cash when your order arrives.</p>
              </div>
            </div>

            <div className="float-badge absolute -top-5 -left-6 flex items-center gap-2 rounded-2xl px-4 py-3 text-xs font-bold">
              <ShieldCheck className="h-4 w-4" aria-hidden />
              Verified farms
            </div>
            <div className="float-badge gold absolute -right-5 -bottom-6 flex items-center gap-2 rounded-2xl px-4 py-3 text-xs font-bold">
              <BadgeIndianRupee className="h-4 w-4" aria-hidden />
              Free over ₹500
            </div>
          </div>
        </Container>
      </section>

      {isCompactBrowse && (
      <Container className={isSearchActive ? "py-2 sm:py-3" : "py-3 sm:py-4"}>
          {searchForm}
        {!isSearchActive && (
            <div className="mt-3 sm:mt-4">
              <CategoryPills
                options={categoriesQuery.data ?? []}
                value={category}
                onChange={selectCategory}
              />
            </div>
          )}
        </Container>
      )}

      {!isCompactBrowse && (
        <Container className="relative z-10 -mt-6">
          <div className="surface-card hidden gap-3 p-4 md:grid md:grid-cols-2 lg:grid-cols-4">
            {trustItems.map((item) => (
              <div key={item.title} className="trust-card flex items-start gap-3">
                <span className="trust-icon shrink-0">
                  <item.icon className="h-4 w-4" aria-hidden />
                </span>
                <div>
                  <p className="text-sm font-extrabold text-stone-900">{item.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-stone-500">{item.text}</p>
                </div>
              </div>
            ))}
          </div>
        </Container>
      )}

      <Container className={isCompactBrowse ? "pt-0 pb-5 sm:pb-9" : "py-5 sm:py-9"}>
        {!isCompactBrowse && (
          <>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="section-eyebrow">Shop the harvest</p>
                <h2 className="mt-1 text-xl font-semibold tracking-tight text-stone-950 sm:text-2xl sm:font-black">
                  Browse by category
                </h2>
              </div>
              <p className="hidden max-w-md text-sm text-stone-500 sm:block">
                Hand-picked listings from farms across India, updated through the day.
              </p>
            </div>

            <div className="mt-4">
              <CategoryPills
                options={categoriesQuery.data ?? []}
                value={category}
                onChange={selectCategory}
              />
            </div>

            <div className="mt-5 hidden md:block">
              <ProductFilters
                locations={locationsQuery.data ?? []}
                value={filters}
                onApply={(next) => {
                  updateParams({
                    location: next.location || undefined,
                    minPrice: next.minPrice || undefined,
                    maxPrice: next.maxPrice || undefined,
                    sort: next.sort === "newest" ? undefined : next.sort || undefined,
                  });
                  scrollToTop();
                }}
                onReset={resetAll}
              />
            </div>
          </>
        )}

        <div
          className={cn(
            "flex flex-wrap items-center justify-between gap-3",
            isCompactBrowse ? "mb-3" : "mt-8",
          )}
        >
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="line-clamp-1 text-xl font-black tracking-tight text-stone-950">
              {isSearchActive
                ? `Results for “${q || search.trim()}”`
                : activeCategoryLabel || "Fresh picks"}
            </h2>
            {activeChips.filter((chip) => !(isSearchActive && chip.key === "q")).map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={() => {
                  if (chip.key === "q") setSearch("");
                  updateParams(chip.clear);
                  scrollToTop();
                }}
                className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
              >
                {chip.label}
                <X className="h-3 w-3" aria-hidden />
                <span className="sr-only">Remove filter</span>
              </button>
            ))}
          </div>
          <p className="rounded-full bg-white px-3 py-1.5 text-xs font-bold text-stone-500 shadow-sm ring-1 ring-stone-200/70">
            {searchPending
              ? "Searching…"
              : productsQuery.isLoading
                ? "Loading…"
                : `${formatNumber(productsQuery.data?.totalElements ?? 0)} results`}
          </p>
        </div>

        {productsQuery.isError && (
          <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700" role="alert">
            {(productsQuery.error as Error).message}
          </p>
        )}

        <div className={cn("mt-5", isCompactBrowse && "mt-0")}>
          <ProductGrid
            products={productsQuery.data?.content ?? []}
            loading={productsQuery.isLoading || searchPending}
            emptyTitle="No produce matches your filters"
            emptyDescription="Try clearing the search or widening the price range."
          />
        </div>

        <Pagination
          page={page}
          totalPages={productsQuery.data?.totalPages ?? 0}
          totalElements={productsQuery.data?.totalElements}
          onChange={(next) => {
            updateParams({ page: next ? String(next) : undefined }, false);
            scrollToTop();
          }}
        />
      </Container>
    </div>
  );
}
