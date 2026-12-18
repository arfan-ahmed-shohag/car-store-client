import type { ProductCard, ProductVariant } from "../types/api";

export const CAR_IMAGE_FALLBACK = "/images/hero/drive-your-dream.jpg";

/** Every colour needs at least one image, and a product without active colours still renders (as sold out). */
export function displayVariants(car: ProductCard): [ProductVariant, ...ProductVariant[]] {
  const fallback = car.image ?? CAR_IMAGE_FALLBACK;
  const variants = car.variants.map((variant) => ({ ...variant, images: variant.images.length ? variant.images : [fallback] }));
  return variants.length
    ? (variants as [ProductVariant, ...ProductVariant[]])
    : [{ id: "", name: "", color: "#cccccc", colorName: "", colorSlug: "", stock: 0, inStock: false, isDefault: true, images: [fallback] }];
}
