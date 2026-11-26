import { Container } from "@/components/shared/container";
import { Catalogue } from "@/components/storefront/catalogue";
export const metadata = { title: "Search products" };
export default function SearchPage() {
  return (
    <main id="main-content">
      <Container className="catalogue-page">
        <Catalogue key="search" searchMode />
      </Container>
    </main>
  );
}
