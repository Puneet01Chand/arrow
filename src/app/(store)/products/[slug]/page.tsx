import { products } from "@/data/products";
import { Container } from "@/components/shared/container";
import { ProductDetail } from "@/components/storefront/product-detail";
export function generateStaticParams() {
  return products.map((product) => ({ slug: product.slug }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return {
    title:
      products.find((product) => product.slug === slug)?.name ??
      "Product details",
  };
}
export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return (
    <main id="main-content" className="product-details-page">
      <Container>
        <ProductDetail key={slug} slug={slug} />
      </Container>
    </main>
  );
}
