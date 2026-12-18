import type { ProductInput, ProductStatus } from "../../../../redux/fetchers/admin/adminApi";
import type { AdminProduct } from "../../../../types/api";

export const MAX_VARIANTS = 20;
export const MAX_IMAGES_PER_VARIANT = 8;

export interface VariantDraft {
  /** Local key so React keeps rows stable before the variant has a database id. */
  key: string;
  id?: string;
  colorId: string;
  name: string;
  sku: string;
  stock: number;
  isDefault: boolean;
  active: boolean;
  images: { url: string; publicId?: string | null; alt?: string | null }[];
  /** Label for a colour that is no longer active, so the select can still show it. */
  colorLabel?: string;
}

export interface ProductDraft {
  name: string;
  model: string;
  sku: string;
  status: ProductStatus;
  brandId: string;
  categoryId: string;
  bodyTypeId: string;
  fuelTypeId: string;
  transmissionId: string;
  conditionId: string;
  warrantyId: string;
  availabilityId: string;
  featureIds: string[];
  year: number;
  mileage: number;
  engineSize: string;
  shortDescription: string;
  description: string;
  tags: string;
  priceUsd: string;
  compareAtPriceUsd: string;
  priceBdt: string;
  compareAtPriceBdt: string;
  isFeatured: boolean;
  showInExplore: boolean;
  variants: VariantDraft[];
}

export const newVariant = (isDefault = false): VariantDraft => ({
  key: crypto.randomUUID(), colorId: "", name: "", sku: "", stock: 1, isDefault, active: true, images: [],
});

export function emptyDraft(): ProductDraft {
  return {
    name: "", model: "", sku: "", status: "DRAFT", brandId: "", categoryId: "", bodyTypeId: "", fuelTypeId: "", transmissionId: "",
    conditionId: "", warrantyId: "", availabilityId: "", featureIds: [], year: new Date().getFullYear(), mileage: 0, engineSize: "",
    shortDescription: "", description: "", tags: "", priceUsd: "", compareAtPriceUsd: "", priceBdt: "", compareAtPriceBdt: "",
    isFeatured: false, showInExplore: true, variants: [newVariant(true)],
  };
}

export function draftFromProduct(product: AdminProduct): ProductDraft {
  return {
    name: product.name,
    model: product.model,
    sku: product.sku,
    status: product.status,
    brandId: product.brandId,
    categoryId: product.categoryId,
    bodyTypeId: product.bodyTypeId ?? "",
    fuelTypeId: product.fuelTypeId ?? "",
    transmissionId: product.transmissionId ?? "",
    conditionId: product.conditionId ?? "",
    warrantyId: product.warrantyId ?? "",
    availabilityId: product.availabilityId ?? "",
    featureIds: product.featureIds,
    year: product.year,
    mileage: product.mileage ?? 0,
    engineSize: product.engineSize ?? "",
    shortDescription: product.description,
    description: product.longDescription,
    tags: product.tags.join(", "),
    priceUsd: String(product.priceUsd),
    compareAtPriceUsd: product.compareAtPriceUsd === null ? "" : String(product.compareAtPriceUsd),
    priceBdt: String(product.priceBdt),
    compareAtPriceBdt: product.compareAtPriceBdt === null ? "" : String(product.compareAtPriceBdt),
    isFeatured: product.isFeatured,
    showInExplore: product.showInExplore,
    variants: product.variants.map((variant) => ({
      key: variant.id,
      id: variant.id,
      colorId: variant.colorId,
      name: variant.name,
      sku: variant.sku ?? "",
      stock: variant.stock,
      isDefault: variant.isDefault,
      active: variant.active,
      images: variant.images,
      colorLabel: variant.colorName,
    })),
  };
}

const optionalId = (value: string) => value || null;
const optionalPrice = (value: string) => (value.trim() === "" ? null : Number(value));

/** Checks the draft and returns the first problem in plain words, or null when it can be saved. */
export function validateDraft(draft: ProductDraft): string | null {
  if (!draft.name.trim() || !draft.model.trim()) return "Enter a product name and model.";
  if (!draft.brandId || !draft.categoryId) return "Choose a brand and a category.";
  if (!draft.shortDescription.trim() || !draft.description.trim()) return "Add a short and a full description.";
  for (const [label, value, compare] of [["USD", draft.priceUsd, draft.compareAtPriceUsd], ["BDT", draft.priceBdt, draft.compareAtPriceBdt]] as const) {
    const price = Number(value);
    if (!value.trim() || !Number.isFinite(price) || price < 1) return `Enter a valid ${label} price.`;
    if (compare.trim() && !(Number(compare) > price)) return `The ${label} compare-at price must be higher than the price.`;
  }
  if (!draft.variants.length) return "Add at least one colour.";
  const colors = new Set<string>();
  for (const [index, variant] of draft.variants.entries()) {
    if (!variant.colorId) return `Choose a colour for colour ${index + 1}.`;
    if (colors.has(variant.colorId)) return "Each colour can only be added once.";
    colors.add(variant.colorId);
    if (!variant.images.length) return `Add at least one image for colour ${index + 1}.`;
    if (!Number.isInteger(variant.stock) || variant.stock < 0) return `Stock for colour ${index + 1} must be 0 or more.`;
  }
  return null;
}

export function draftToInput(draft: ProductDraft): ProductInput {
  const hasDefault = draft.variants.some((variant) => variant.isDefault && variant.active);
  return {
    name: draft.name.trim(),
    model: draft.model.trim(),
    ...(draft.sku.trim() ? { sku: draft.sku.trim() } : {}),
    status: draft.status,
    brandId: draft.brandId,
    categoryId: draft.categoryId,
    bodyTypeId: optionalId(draft.bodyTypeId),
    fuelTypeId: optionalId(draft.fuelTypeId),
    transmissionId: optionalId(draft.transmissionId),
    conditionId: optionalId(draft.conditionId),
    warrantyId: optionalId(draft.warrantyId),
    availabilityId: optionalId(draft.availabilityId),
    featureIds: draft.featureIds,
    year: draft.year,
    mileage: draft.mileage,
    ...(draft.engineSize.trim() ? { engineSize: draft.engineSize.trim() } : {}),
    shortDescription: draft.shortDescription.trim(),
    description: draft.description.trim(),
    tags: [...new Set(draft.tags.split(",").map((tag) => tag.trim().toLowerCase()).filter(Boolean))].slice(0, 20),
    priceUsd: Number(draft.priceUsd),
    compareAtPriceUsd: optionalPrice(draft.compareAtPriceUsd),
    priceBdt: Number(draft.priceBdt),
    compareAtPriceBdt: optionalPrice(draft.compareAtPriceBdt),
    isFeatured: draft.isFeatured,
    showInExplore: draft.showInExplore,
    variants: draft.variants.map((variant, index) => ({
      ...(variant.id ? { id: variant.id } : {}),
      colorId: variant.colorId,
      ...(variant.name.trim() ? { name: variant.name.trim() } : {}),
      ...(variant.sku.trim() ? { sku: variant.sku.trim() } : {}),
      stock: variant.stock,
      // Exactly one default: the chosen one, or the first active colour.
      isDefault: hasDefault ? variant.isDefault && variant.active : index === draft.variants.findIndex((item) => item.active),
      active: variant.active,
      images: variant.images.map((image) => ({
        url: image.url,
        ...(image.publicId ? { publicId: image.publicId } : {}),
        ...(image.alt ? { alt: image.alt } : {}),
      })),
    })),
  };
}

export type PriceField = "priceUsd" | "compareAtPriceUsd" | "priceBdt" | "compareAtPriceBdt";

const COUNTERPART: Record<PriceField, PriceField> = {
  priceUsd: "priceBdt",
  compareAtPriceUsd: "compareAtPriceBdt",
  priceBdt: "priceUsd",
  compareAtPriceBdt: "compareAtPriceUsd",
};

/**
 * The other currency's field and value for a price the admin just typed, at `rate` taka per dollar.
 * Dollars keep cents; taka are rounded to whole taka. An empty or invalid input clears the other field.
 */
export function convertedPrice(field: PriceField, value: string, rate: number): { field: PriceField; value: string } {
  const target = COUNTERPART[field];
  const amount = Number(value);
  if (!value.trim() || !Number.isFinite(amount) || amount <= 0 || !(rate > 0)) return { field: target, value: "" };
  const toBdt = field === "priceUsd" || field === "compareAtPriceUsd";
  return { field: target, value: toBdt ? String(Math.round(amount * rate)) : (Math.round((amount / rate) * 100) / 100).toFixed(2) };
}
