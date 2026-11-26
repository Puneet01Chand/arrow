import type { Product } from "../types/product";

interface ProductInformation {
  description: string;
  features: string[];
  specifications: [string, string][];
}

// Features and specifications are saved on each product (see data/products.ts
// and Admin → Products), so administrator edits always win.
export function getProductInformation(product: Product): ProductInformation | undefined {
  if (product.information === undefined) return;
  return { description: product.description, ...product.information };
}
