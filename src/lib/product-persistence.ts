import type { Product } from "../types/product";
import type { LocalState } from "../types/local-store";
import { validProduct } from "./local-validation";
export const CATALOGUE_STORAGE_KEY = "aerovate-local-v2";
export function persistProduct(state: LocalState, product: Product, originalSlug: string | undefined, storage: Pick<Storage, "setItem">): { state?: LocalState; error: string } {
  if (!validProduct(product)) return { error: "Check the title, image, prices, and colours before saving." };
  const existing = state.products.find(item => item.slug === product.slug);
  if (!originalSlug && existing) return { error: "A naming conflict prevented saving. Please try saving again." };
  if (originalSlug && (originalSlug !== product.slug || !existing)) return { error: "This product has changed or is no longer available. Reopen it from the product list." };
  if (!existing && state.products.length >= 200) return { error: "The workspace supports up to 200 products." };
  const next = { ...state, products: existing ? state.products.map(item => item.slug === originalSlug ? product : item) : [product, ...state.products] };
  const serialized = JSON.stringify({ version: 2, state: next });
  if (serialized.length > 1800000) return { error: "Catalogue storage is almost full. Use ImageKit URLs instead of embedded images." };
  try { storage.setItem(CATALOGUE_STORAGE_KEY, serialized); }
  catch { return { error: "The product could not be saved. Browser storage is unavailable or full. Your form has been kept; free some space and try again." }; }
  return { state: next, error: "" };
}
