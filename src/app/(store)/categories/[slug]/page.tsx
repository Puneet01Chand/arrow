import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { getPublicCatalogue } from "@/lib/public-catalogue";
import { readCategories } from "@/lib/managed-categories";
import { categories } from "@/data/categories";
import { products as starterProducts } from "@/data/products";
import { ShopPage } from "@/components/court/shop-page";

export function generateStaticParams() {
  return categories.map((category) => ({ slug: category.id }));
}

// Local design previews without Firebase (see components/court/use-catalogue.ts).
const starterPreview = process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_STARTER_CATALOGUE === "1";

async function liveCategories() {
  try {
    const workspace = await getPublicCatalogue();
    return readCategories(workspace.categories, workspace.products);
  } catch (error) {
    if (starterPreview) return readCategories(categories, starterProducts);
    throw error;
  }
}

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  await connection();
  const category = (await liveCategories()).find((item) => item.id === slug);
  if (!category) {
    if (categories.some((item) => item.id === slug)) redirect("/products");
    notFound();
  }
  return (
    <main id="main-content">
      <ShopPage key={category.id} mode={{ kind: "category", id: category.id }} />
    </main>
  );
}
