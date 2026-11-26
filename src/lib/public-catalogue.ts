import "server-only";
import { cacheLife, cacheTag, revalidateTag } from "next/cache";
import { databaseRequest } from "./firebase-admin";
import { CatalogueError } from "./cloud-catalogue";
import { readCommerce } from "./cloud-commerce";
import { homeBanners } from "./home-banners";

const catalogueTag = "public-catalogue";

// Read only merchandising fields. Private orders, addresses and other shoppers'
// carts never enter the shared cache. Checkout still reads authoritative data.
export async function getPublicCatalogue() {
  "use cache";
  cacheTag(catalogueTag);
  cacheLife({ stale: 0, revalidate: 60, expire: 300 });
  const fields = ["products", "categories", "categoriesInitialized", "banner", "bannerManager"] as const;
  const entries = await Promise.all(fields.map(async field => {
    const response = await databaseRequest({}, field);
    if (!response.ok) throw new CatalogueError("The catalogue is temporarily unavailable. Please retry.", 502);
    return [field, await response.json()] as const;
  }));
  const data = readCommerce({ version: 1, ...Object.fromEntries(entries) });
  return {
    products: data.products.filter(product => product.status === "active"),
    categories: data.categories,
    homeBanners: homeBanners(data).filter(banner => banner.status === "active"),
  };
}

// Route handlers expire the cache only after a successful admin save.
export function invalidatePublicCatalogue() {
  revalidateTag(catalogueTag, { expire: 0 });
}
