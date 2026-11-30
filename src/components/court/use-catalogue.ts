"use client";
import { useLocalStore } from "@/components/local/local-store";
import { products as starterProducts } from "@/data/products";
import { categories as starterCategories } from "@/data/categories";
import type { ManagedCategory, Product } from "@/types/product";

// Local design previews without Firebase credentials: start the dev server with
// NEXT_PUBLIC_STARTER_CATALOGUE=1 and the store pages show the starter
// catalogue while the live one is unavailable. Never active in production.
const starterPreview =
  process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_STARTER_CATALOGUE === "1";

export function useCatalogue(): { products: Product[]; categories: ManagedCategory[]; ready: boolean } {
  const { state, ready } = useLocalStore();
  const fallback = starterPreview && !state.products.length;
  const products = (fallback ? starterProducts : state.products).filter((product) => product.status === "active");
  return { products, categories: state.categories ?? starterCategories, ready: ready || fallback };
}

/** The products a cart is priced against: the live catalogue, or the starter one in a local preview. */
export function cartCatalogue(live: Product[]) {
  return live.length || !starterPreview ? live : starterProducts;
}
