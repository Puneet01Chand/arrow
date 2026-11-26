export type CategoryId = string;
export interface ManagedCategory { id: CategoryId; name: string; description?: string; image?: string }
export interface ProductVariant {
  id: string;
  label: string;
  /** Legacy catalogue field; inventory is no longer tracked. */
  stock?: number;
  color?: string;
  image?: string;
}
export interface Product {
  slug: string;
  name: string;
  description: string;
  category: CategoryId;
  price: number;
  compareAtPrice?: number;
  image: string;
  images?: string[];
  tag?: string;
  information?: { version: 1; features: string[]; specifications: [string, string][] };
  sourceUrl?: string;
  featured: boolean;
  popular: boolean;
  status: "active" | "archived";
  addedAt: string;
  variants: ProductVariant[];
  hasVariants?: boolean;
  sample?: boolean;
}
export interface Category {
  id: CategoryId;
  name: string;
  description: string;
  image: string;
}
