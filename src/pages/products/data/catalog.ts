import type { Currency } from "../../../types/api";
import type { ProductQuery, ProductSort } from "../../../redux/fetchers/products/productApi";

/** Slider bounds per currency. The API caps prices far above these, so they only shape the UI. */
export const catalogRanges: Record<Currency, { min: number; max: number; step: number; prefix: string }> = {
  USD: { min: 0, max: 300000, step: 500, prefix: "$" },
  BDT: { min: 0, max: 40000000, step: 50000, prefix: "৳" },
};

export const CATALOG_PAGE_SIZE = 12;

/** Every filter holds catalog option slugs (models hold the model name), exactly as the API expects. */
export interface CatalogFilters {
  minPrice: string;
  maxPrice: string;
  brand: string[];
  model: string[];
  bodyType: string[];
  fuelType: string[];
  category: string[];
  warranty: string[];
  color: string[];
  condition: string;
  availability: "" | "in-stock" | "out-of-stock";
}

export type MultiFilter = "brand" | "model" | "bodyType" | "fuelType" | "category" | "warranty" | "color";
const MULTI_FILTERS: MultiFilter[] = ["brand", "model", "bodyType", "fuelType", "category", "warranty", "color"];

export const createCatalogFilters = (): CatalogFilters => ({
  minPrice: "", maxPrice: "", brand: [], model: [], bodyType: [], fuelType: [],
  category: [], warranty: [], color: [], condition: "", availability: "",
});

export const catalogFilterLabels: Record<keyof CatalogFilters, string> = {
  minPrice: "Min price", maxPrice: "Max price", brand: "Brand", model: "Model",
  bodyType: "Body type", fuelType: "Fuel type", category: "Category", warranty: "Warranty",
  color: "Color", condition: "Condition", availability: "Availability",
};

export const catalogSortOptions: { value: ProductSort; label: string }[] = [
  { value: "newest", label: "Newest arrivals" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "year-desc", label: "Year: newest first" },
  { value: "mileage-asc", label: "Mileage: lowest first" },
  { value: "rating-desc", label: "Highest rated" },
  { value: "name-asc", label: "Name: A to Z" },
];

const isSort = (value: string | null): value is ProductSort => catalogSortOptions.some((option) => option.value === value);
const isPrice = (value: string | null) => value !== null && /^\d{1,12}$/.test(value);

/** The URL is the source of truth, so filtered views can be shared and the back button works. */
export function filtersFromParams(params: URLSearchParams): CatalogFilters {
  const filters = createCatalogFilters();
  for (const field of MULTI_FILTERS) {
    filters[field] = params.getAll(field).flatMap((value) => value.split(",")).map((value) => value.trim()).filter(Boolean).slice(0, 20);
  }
  filters.minPrice = isPrice(params.get("minPrice")) ? params.get("minPrice")! : "";
  filters.maxPrice = isPrice(params.get("maxPrice")) ? params.get("maxPrice")! : "";
  filters.condition = params.get("condition") ?? "";
  const availability = params.get("availability");
  filters.availability = availability === "in-stock" || availability === "out-of-stock" ? availability : "";
  return filters;
}

export function readCatalogParams(params: URLSearchParams) {
  const page = Number(params.get("page"));
  const sort = params.get("sort");
  return {
    filters: filtersFromParams(params),
    search: (params.get("search") ?? "").slice(0, 100),
    sort: isSort(sort) ? sort : "newest",
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

export function writeCatalogParams(state: { filters: CatalogFilters; search: string; sort: ProductSort; page: number }): URLSearchParams {
  const params = new URLSearchParams();
  if (state.search) params.set("search", state.search);
  for (const field of MULTI_FILTERS) state.filters[field].forEach((value) => params.append(field, value));
  if (state.filters.minPrice) params.set("minPrice", state.filters.minPrice);
  if (state.filters.maxPrice) params.set("maxPrice", state.filters.maxPrice);
  if (state.filters.condition) params.set("condition", state.filters.condition);
  if (state.filters.availability) params.set("availability", state.filters.availability);
  if (state.sort !== "newest") params.set("sort", state.sort);
  if (state.page > 1) params.set("page", String(state.page));
  return params;
}

export function toProductQuery(state: ReturnType<typeof readCatalogParams>, currency: Currency): ProductQuery {
  const { filters } = state;
  return {
    page: state.page,
    limit: CATALOG_PAGE_SIZE,
    search: state.search || undefined,
    brand: filters.brand, model: filters.model, bodyType: filters.bodyType, fuelType: filters.fuelType,
    category: filters.category, warranty: filters.warranty, color: filters.color,
    condition: filters.condition ? [filters.condition] : undefined,
    availability: filters.availability || undefined,
    currency,
    minPrice: filters.minPrice ? Number(filters.minPrice) : undefined,
    maxPrice: filters.maxPrice ? Number(filters.maxPrice) : undefined,
    sort: state.sort,
  };
}
