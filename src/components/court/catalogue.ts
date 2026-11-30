import type { Product, ProductVariant } from "@/types/product";
import { hasProductVariants } from "@/lib/product-editor";

// Display helpers for the Night Court store pages. Product data stays as the
// admin saved it; these only decide how it reads on the page.

/** "Aerovate AR No. 3000 Nylon Shuttlecocks · 6 pcs" → "AR No. 3000 Nylon Shuttlecocks". */
export const shortName = (name: string) => name.replace(/^Aerovate\s+/i, "").split(" · ")[0];

/** "… · 6 pcs" → "6 pcs". */
export const packOf = (name: string) => name.split(" · ").slice(1).join(" · ");

/** Speed variants are labelled "Speed 77 · medium". */
export const speedOf = (variant?: ProductVariant) => variant?.label.match(/\b7\d\b/)?.[0] ?? null;
export const hintOf = (variant?: ProductVariant) => variant?.label.split("·")[1]?.trim() ?? null;

export type PickerKind = "speed" | "colour" | "option" | "none";

export function pickerKind(product: Product): PickerKind {
  if (!hasProductVariants(product) || product.variants.length < 1) return "none";
  if (product.variants.length > 1 && product.variants.every((variant) => speedOf(variant))) return "speed";
  if (product.variants.some((variant) => variant.color)) return "colour";
  return product.variants.length > 1 ? "option" : "none";
}

/** One short line under a product name: its speeds, colours or pack. */
export function variantSummary(product: Product) {
  const kind = pickerKind(product);
  if (kind === "speed") return `Speeds ${product.variants.map((variant) => speedOf(variant)).join(" · ")}`;
  if (kind === "colour") return `${product.variants.length} colours`;
  if (kind === "option") return `${product.variants.length} options`;
  return packOf(product.name) || product.variants[0]?.label || "";
}

export const isSaleProduct = (product: Product) => (product.compareAtPrice ?? 0) > product.price;

export const saleDiscount = (product: Product) =>
  isSaleProduct(product) ? Math.round(((product.compareAtPrice! - product.price) / product.compareAtPrice!) * 100) : 0;

/** Matches a product photo on a listing to the same photo on its product page. */
export const productTransitionName = (slug: string) => `product-${slug.replace(/[^a-z0-9-]/gi, "")}`;
