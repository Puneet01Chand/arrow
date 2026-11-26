import type { Product } from "../types/product";
import { validProduct } from "./local-validation";

export class CatalogueError extends Error {
  constructor(message: string, public status = 400) { super(message); }
}
export function cleanProduct(input: unknown): Product {
  if (!validProduct(input)) throw new CatalogueError("Check the product name, image, prices, and colours.");
  const { slug, name, description, category, price, image, featured, popular, status, addedAt, variants } = input;
  return {
    slug, name, description, category, price, image, featured, popular, status, addedAt,
    ...(input.compareAtPrice !== undefined ? { compareAtPrice: input.compareAtPrice } : {}),
    ...(input.images !== undefined ? { images: [...input.images] } : {}),
    ...(input.tag !== undefined ? { tag: input.tag.trim() } : {}),
    ...(input.information !== undefined ? { information: { version: 1, features: (input.information.features ?? []).map(text => text.trim()), specifications: (input.information.specifications ?? []).map(([label,value]) => [label.trim(),value.trim()] as [string,string]) } } : {}),
    ...(input.sourceUrl !== undefined ? { sourceUrl: input.sourceUrl } : {}),
    ...(input.hasVariants !== undefined ? { hasVariants: input.hasVariants } : {}),
    ...(input.sample !== undefined ? { sample: input.sample } : {}),
    variants: variants.map(({ id, label, color, image }) => ({ id, label, ...(color ? { color } : {}), ...(image ? { image } : {}) })),
  };
}
export function readCatalogue(value: unknown): Product[] {
  if (value === null) return [];
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new CatalogueError("The saved catalogue format is invalid. Contact your administrator.", 502);
  const data = value as { version?: unknown; products?: unknown };
  if (data.version !== 1 || (data.products !== undefined && data.products !== null && !Array.isArray(data.products))) throw new CatalogueError("The saved catalogue format is invalid. Contact your administrator.", 502);
  const products = (data.products ?? []) as unknown[];
  if (products.length > 200 || !products.every(validProduct) || new Set(products.map(p => p.slug)).size !== products.length) throw new CatalogueError("The saved catalogue contains invalid products. Contact your administrator.", 502);
  return products.map(cleanProduct);
}
export function changeCatalogue(current: Product[], input: unknown): Product[] {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new CatalogueError("Choose a valid product action.");
  const command = input as { action?: unknown; product?: unknown; originalSlug?: unknown; slug?: unknown; confirmed?: unknown; products?: unknown };
  if (command.action === "import") {
    if (!Array.isArray(command.products) || command.products.length > 200) throw new CatalogueError("Import up to 200 valid products.");
    const incoming = command.products.map(cleanProduct);
    if (new Set(incoming.map(p => p.slug)).size !== incoming.length) throw new CatalogueError("The import contains duplicate products.");
    const merged = [...current, ...incoming.filter(p => !current.some(saved => saved.slug === p.slug))];
    if (merged.length > 200) throw new CatalogueError("The catalogue supports up to 200 products.");
    return merged;
  }
  if (command.action === "delete") {
    if(command.confirmed!==true)throw new CatalogueError("Confirm product deletion first.");
    if(!current.some(p=>p.slug===command.slug))throw new CatalogueError("Product not found.",404);
    return current.filter(p=>p.slug!==command.slug);
  }
  if (command.action === "archive") {
    if (!current.some(p => p.slug === command.slug)) throw new CatalogueError("This product is no longer available.", 404);
    return current.map(p => p.slug === command.slug ? { ...p, status: "archived" } : p);
  }
  if (command.action !== "save") throw new CatalogueError("Choose a valid product action.");
  const product = cleanProduct(command.product);
  const existing = current.find(p => p.slug === product.slug);
  if (command.originalSlug !== undefined) {
    if (command.originalSlug !== product.slug || !existing) throw new CatalogueError("This product has changed or is missing. Reopen it from the list.", 409);
    // Preserve identity and creation metadata from the database.
    return current.map(p => p.slug === product.slug ? { ...product, addedAt: p.addedAt } : p);
  }
  if (existing) throw new CatalogueError("A product with this address already exists. Change the name or reopen the existing product.", 409);
  if (current.length >= 200) throw new CatalogueError("The catalogue supports up to 200 products.");
  return [{ ...product, addedAt: new Date().toISOString() }, ...current];
}
