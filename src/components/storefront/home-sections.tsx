"use client";
import "@/components/shared/loading-shimmer.css";
import { useLocalStore } from "@/components/local/local-store";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Container } from "@/components/shared/container";
import { AssetImage } from "@/components/shared/asset-image";
import { categories } from "@/data/categories";
import type { Category, ManagedCategory } from "@/types/product";
import { brand } from "@/data/brand";
export function CategoryCard({
  category,
}: {
  category: Category;
}) {
  return (
    <Link href={`/categories/${category.id}`} className="category-card">
      <div className="category-image">
        <AssetImage
          src={category.image}
          alt={`${category.name} from ${brand.name}`}
          sizes="(max-width: 639px) 100vw, (max-width: 1100px) 50vw, 25vw"
        />
      </div>
      <div className="category-copy">
        <div>
          <h3>{category.name}</h3>
          <p>{category.description}</p>
        </div>
        <ArrowUpRight size={22} />
      </div>
    </Link>
  );
}
export function Collections({initialCategories}:{initialCategories?:ManagedCategory[]}) {
  const {state,ready}=useLocalStore();
  const loaded=ready||initialCategories!==undefined;
  const savedCategories=((ready?state.categories:initialCategories)??categories).map(c=>({...c,image:c.image??"",description:c.description??""}));
  return (
    <section id="collections" className="section">
      <Container>
        <div className="section-heading">
          <div>
            <p className="eyebrow">SHOP BY RANGE</p>
            <h2>Everything between the racket and the rally.</h2>
          </div>
          <span className="section-aside">
            Match day or drill day,
            <br />
            there’s a tube for it.
          </span>
        </div>
        <div className="category-grid" aria-busy={!loaded}>
          {!loaded?<><span className="sr-only" role="status">Loading collections</span>{[0,1,2,3].map(index=><div key={index} aria-hidden="true"><div className="category-image loading-shimmer"/><div className="skeleton-copy loading-shimmer"/></div>)}</>:savedCategories.map((category) => (
            <CategoryCard key={category.id} category={category} />
          ))}
        </div>
      </Container>
    </section>
  );
}
