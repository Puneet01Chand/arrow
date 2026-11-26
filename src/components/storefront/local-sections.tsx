"use client";
import { useLocalStore } from "@/components/local/local-store";
import { Container } from "@/components/shared/container";
import { categories } from "@/data/categories";
import { ProductGrid } from "./product-card";
import { ContentSkeleton } from "./content-skeleton";
import { SectionHeading } from "./section-heading";
import type { Product } from "@/types/product";
export function HomeProducts({ popular = false, initialProducts }: { popular?: boolean; initialProducts?:Product[] }) {
  const { state, ready } = useLocalStore();
  if(!ready&&initialProducts===undefined)return <ContentSkeleton label={popular?"Loading bestsellers":"Loading featured products"}/>;
  const products = (ready?state.products:initialProducts??[]).filter(
    (product) =>
      product.status === "active" &&
      (popular ? product.popular : product.featured),
  );
  return (
    <>
      {products.length ? (
        <ProductGrid
          products={products.slice(0, 4)}
          presentation="editorial"
        />
      ) : (
        <p className="empty-state">
          No products selected for this collection. Explore the full catalogue.
        </p>
      )}

    </>
  );
}
export function CategoryProducts() {
  const { state } = useLocalStore();
  return (
    <section className="section category-products">
      <Container>
        {(state.categories??categories).map((category) => (
          <div className="category-product-section" key={category.id}>
            <SectionHeading
              label="SHOP BY GAME"
              title={category.name}
              href={`/categories/${category.id}`}
              linkText="View all"
            />
            <ProductGrid
              products={state.products
                .filter(
                  (product) =>
                    product.status === "active" &&
                    product.category === category.id,
                )
                .slice(0, 4)}
            />
          </div>
        ))}
      </Container>
    </section>
  );
}
