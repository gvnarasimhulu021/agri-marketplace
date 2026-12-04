import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ImagePlus, PackageX, Save, UploadCloud } from "lucide-react";
import { farmerProductsApi } from "../../api/farmerProducts.api";
import { ApiError } from "../../api/client";
import { CATEGORY_OPTIONS, UNIT_OPTIONS } from "../../lib/constants";
import { firstError, productFormSchema, type ProductFormValues } from "../../lib/validation";
import { Button, buttonClasses } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { Input, Select, Textarea } from "../../components/ui/Input";
import { PageSpinner } from "../../components/ui/Spinner";
import { PageHeading } from "../../components/layout/PageHeading";
import { ProductImage } from "../../components/product/ProductImage";
import { useToast } from "../../components/ui/Toast";
import type { ProductRequest } from "../../types/product";

const EMPTY: ProductFormValues = {
  title: "",
  description: "",
  category: "VEGETABLES",
  pricePerUnit: "",
  unit: "KG",
  stockQuantity: "",
  harvestLocation: "",
  imageUrl: "",
};

const ACCEPTED = ["image/png", "image/jpeg", "image/webp"];

export function FarmerProductFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const productId = Number(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const toast = useToast();

  const [values, setValues] = useState<ProductFormValues>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  const productQuery = useQuery({
    queryKey: ["farmer", "product", productId],
    queryFn: () => farmerProductsApi.get(productId),
    enabled: isEdit && Number.isFinite(productId),
  });

  useEffect(() => {
    const product = productQuery.data;
    if (!product) return;
    setValues({
      title: product.title,
      description: product.description ?? "",
      category: product.category,
      pricePerUnit: String(product.pricePerUnit),
      unit: product.unit,
      stockQuantity: String(product.stockQuantity),
      harvestLocation: product.harvestLocation,
      imageUrl: product.imageUrl ?? "",
    });
  }, [productQuery.data]);

  const save = useMutation({
    mutationFn: async (payload: ProductRequest) => {
      let saved = isEdit
        ? await farmerProductsApi.update(productId, payload)
        : await farmerProductsApi.create(payload);

      if (file) {
        const uploaded = await farmerProductsApi.uploadImage(saved.id, file);
        saved = await farmerProductsApi.update(saved.id, { ...payload, imageUrl: uploaded.imageUrl });
      }
      return saved;
    },
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: ["farmer", "products"] });
      queryClient.invalidateQueries({ queryKey: ["farmer", "dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["product", saved.id] });
      toast.success(isEdit ? "Product updated." : "Product listed in the catalog.");
      navigate("/farmer/products");
    },
    onError: (error) => {
      if (error instanceof ApiError) {
        if (error.errors) setErrors(error.errors);
        setFormError(error.message);
      } else {
        setFormError("Could not save this product.");
      }
    },
  });

  const set = <K extends keyof ProductFormValues>(key: K, value: ProductFormValues[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
  };

  const onFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    setFileError(null);
    const selected = event.target.files?.[0] ?? null;
    if (!selected) {
      setFile(null);
      return;
    }
    if (!ACCEPTED.includes(selected.type)) {
      setFileError("Choose a PNG, JPEG or WebP image.");
      setFile(null);
      event.target.value = "";
      return;
    }
    if (selected.size > 2 * 1024 * 1024) {
      setFileError("Images must be 2 MB or smaller.");
      setFile(null);
      event.target.value = "";
      return;
    }
    setFile(selected);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    const parsed = productFormSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(firstError(parsed.error));
      return;
    }
    setErrors({});
    const payload: ProductRequest = {
      title: parsed.data.title,
      description: parsed.data.description || undefined,
      category: parsed.data.category,
      pricePerUnit: Number(parsed.data.pricePerUnit),
      unit: parsed.data.unit,
      stockQuantity: Number(parsed.data.stockQuantity),
      harvestLocation: parsed.data.harvestLocation,
      imageUrl: parsed.data.imageUrl || undefined,
    };
    save.mutate(payload);
  };

  if (isEdit && productQuery.isLoading) return <PageSpinner label="Loading product" />;

  if (isEdit && (productQuery.isError || !productQuery.data)) {
    return (
      <EmptyState
        icon={<PackageX className="h-7 w-7" />}
        title="Product not found"
        description="It may have been removed, or it belongs to another farmer."
        action={
          <Link to="/farmer/products" className={buttonClasses("primary", "md")}>
            Back to products
          </Link>
        }
      />
    );
  }

  return (
    <div>
      <Link
        to="/farmer/products"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-stone-500 transition hover:text-emerald-700"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Back to products
      </Link>

      <PageHeading
        eyebrow="Farmer workspace"
        title={isEdit ? "Edit product" : "List a new product"}
        description="Buyers see this information in the catalog, so keep the harvest location and unit accurate."
      />

      <form className="mt-4 grid gap-4 sm:mt-6 sm:gap-6 lg:grid-cols-[minmax(0,1fr)_340px]" onSubmit={submit} noValidate>
        <div className="space-y-4 sm:space-y-5">
          <section className="rounded-2xl border border-stone-200 bg-white p-3.5 shadow-sm sm:p-5">
            <h2 className="text-base font-extrabold text-stone-900">Product details</h2>
            <div className="mt-3 space-y-3 sm:mt-4 sm:space-y-4">
              <Input
                label="Product title"
                required
                value={values.title}
                error={errors.title}
                onChange={(event) => set("title", event.target.value)}
                placeholder="Organic Tomatoes"
                maxLength={140}
              />
              <Textarea
                label="Description"
                value={values.description ?? ""}
                error={errors.description}
                onChange={(event) => set("description", event.target.value)}
                placeholder="How was it grown? What makes it special?"
                rows={4}
                maxLength={2000}
                hint={`${values.description?.length ?? 0}/2000 characters`}
              />
              <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
                <Select
                  label="Category"
                  required
                  value={values.category}
                  error={errors.category}
                  onChange={(event) => set("category", event.target.value as ProductFormValues["category"])}
                >
                  {CATEGORY_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
                <Input
                  label="Harvest location"
                  required
                  value={values.harvestLocation}
                  error={errors.harvestLocation}
                  onChange={(event) => set("harvestLocation", event.target.value)}
                  placeholder="Nashik, Maharashtra"
                  maxLength={120}
                />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-stone-200 bg-white p-3.5 shadow-sm sm:p-5">
            <h2 className="text-base font-extrabold text-stone-900">Price and stock</h2>
            <div className="mt-3 grid gap-3 sm:mt-4 sm:grid-cols-3 sm:gap-4">
              <Input
                label="Price (₹)"
                required
                type="number"
                min={0}
                step="0.01"
                inputMode="decimal"
                value={values.pricePerUnit}
                error={errors.pricePerUnit}
                onChange={(event) => set("pricePerUnit", event.target.value)}
                placeholder="32.50"
              />
              <Select
                label="Sold by"
                required
                value={values.unit}
                error={errors.unit}
                onChange={(event) => set("unit", event.target.value as ProductFormValues["unit"])}
              >
                {UNIT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
              <Input
                label="Stock quantity"
                required
                type="number"
                min={0}
                step={1}
                inputMode="numeric"
                value={values.stockQuantity}
                error={errors.stockQuantity}
                onChange={(event) => set("stockQuantity", event.target.value)}
                placeholder="120"
                hint="Set to 0 to mark it out of stock."
              />
            </div>
          </section>
        </div>

        <aside className="space-y-4">
          <section className="rounded-2xl border border-stone-200 bg-white p-3.5 shadow-sm sm:p-5">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-stone-900">
              <ImagePlus className="h-4 w-4 text-emerald-600" aria-hidden />
              Product image
            </h2>
            <div className="mt-3 aspect-[4/3] overflow-hidden rounded-xl border border-stone-200 bg-stone-100">
              <ProductImage src={values.imageUrl || null} alt={values.title || "Product preview"} fallbackSeed={values.title} />
            </div>

            <label className="mt-4 block text-sm font-semibold text-stone-700" htmlFor="product-image-file">
              Upload an image
            </label>
            <label
              htmlFor="product-image-file"
              className="mt-1 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-stone-300 bg-stone-50 px-3 py-4 text-center text-xs font-semibold text-stone-500 transition hover:border-emerald-300 hover:text-emerald-700"
            >
              <UploadCloud className="h-5 w-5" aria-hidden />
              {file ? file.name : "PNG, JPEG or WebP · max 2 MB"}
            </label>
            <input
              id="product-image-file"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={onFileChange}
              className="sr-only"
            />
            {fileError && (
              <p className="mt-1 text-xs font-medium text-rose-600" role="alert">
                {fileError}
              </p>
            )}
            <p className="mt-2 text-[11px] leading-relaxed text-stone-400">
              The image is saved after the product, in a second request. Leave empty to keep the generated
              placeholder.
            </p>

            <div className="mt-4">
              <Input
                label="Or paste an image URL"
                value={values.imageUrl ?? ""}
                error={errors.imageUrl}
                onChange={(event) => set("imageUrl", event.target.value)}
                placeholder="https://…"
                maxLength={500}
              />
            </div>
          </section>

          <section className="rounded-2xl border border-stone-200 bg-white p-3.5 shadow-sm sm:p-5">
            {formError && (
              <p className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700" role="alert">
                {formError}
              </p>
            )}
            <Button type="submit" fullWidth size="lg" loading={save.isPending} leftIcon={<Save className="h-4 w-4" aria-hidden />}>
              {isEdit ? "Save changes" : "List product"}
            </Button>
            <Link to="/farmer/products" className={buttonClasses("outline", "md", true) + " mt-2"}>
              Cancel
            </Link>
          </section>
        </aside>
      </form>
    </div>
  );
}
