import { connection } from "next/server";
import { getPublicCatalogue } from "@/lib/public-catalogue";
import { readCategories } from "@/lib/managed-categories";
import { notFound, redirect } from "next/navigation";
import { categories } from "@/data/categories";
import { Container } from "@/components/shared/container";
import { Catalogue } from "@/components/storefront/catalogue";
export function generateStaticParams() {
  return categories.map((category) => ({ slug: category.id }));
}
export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  await connection();
  const workspace = await getPublicCatalogue();
  const category = readCategories(workspace.categories, workspace.products).find(category=>category.id===slug);
  if (!category) {
    if (categories.some(item=>item.id===slug)) redirect("/products");
    notFound();
  }
  return (
    <main id="main-content">
      <Container className="catalogue-page">
        <Catalogue key={category.id} category={category.id} />
      </Container>
    </main>
  );
}
