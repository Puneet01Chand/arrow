import { products } from "@/data/products";
import { ProductPage } from "@/components/court/product-page";
export function generateStaticParams() {
  return products.map((product) => ({ slug: product.slug }));
}
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return { title: products.find((product) => product.slug === slug)?.name ?? "Product details" };
}
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return (
    <main id="main-content">
      <ProductPage key={slug} slug={slug} />
    </main>
  );
}
