import { Container } from "@/components/shared/container";
import { Catalogue } from "@/components/storefront/catalogue";
export const metadata = { title: "All products" };
export default function ProductsPage() {
  return (
    <main id="main-content">
      <Container className="catalogue-page">
        <Catalogue key="all-products" />
      </Container>
    </main>
  );
}
