"use client";
import "./product-tax-note.css";

import Link from "next/link";
import "./product-gallery.css";
import { useRef, useState } from "react";
import { ArrowUpRight, ShoppingBag } from "lucide-react";
import { AssetImage } from "@/components/shared/asset-image";
import { useLocalStore } from "@/components/local/local-store";
import { formatPrice } from "@/lib/utils";
import { hasProductVariants, productDisplayImage } from "@/lib/product-editor";
import { isSale } from "@/lib/local-commerce";
import type { Product } from "@/types/product";
import { categories as originalCategories } from "@/data/categories";

import { useCartFeedback } from "./cart-feedback";

type CardPresentation = "editorial" | "shopping";

export function ProductCard({ product, presentation = "shopping", categoryName }: { product: Product; presentation?: CardPresentation; categoryName?: string }) {
  const editorial = presentation === "editorial";
  const { state, ready } = useLocalStore();
  const addToCart = useCartFeedback();
  const card = useRef<HTMLElement>(null);
  const [error, setError] = useState("");
  const sale = isSale(product);
  const savings = sale ? product.compareAtPrice! - product.price : 0;
  const discount = sale ? Math.round((savings / product.compareAtPrice!) * 100) : 0;
  const href = `/products/${product.slug}`;
  function add() {
    const variant = product.variants[0];
    if (!variant) return;
    const result = addToCart(product, variant.id, 1, card.current?.querySelector(".product-image img") ?? null);
    setError(result.error);
  }
  return (
    <article ref={card} className={`product-card product-card-${presentation} ${sale ? "product-card-sale" : "product-card-regular"}`}>
      <Link href={href} className="product-image" aria-label={`View ${product.name}`}>
        <AssetImage key={product.image} src={productDisplayImage(product.image,product.category)} alt={product.name} sizes="(max-width: 640px) 45vw, (max-width: 1100px) 30vw, 23vw" />
        {product.tag ? <span className="product-badge badge-sale product-badge-tag">{product.tag}</span> : sale ? <span className="product-badge badge-sale">{editorial ? `−${discount}%` : `${discount}% OFF`}</span> : null}
        <span className="product-arrow"><ArrowUpRight size={19} /></span>
      </Link>
      <div className="product-card-body">
        <p className="product-category">{categoryName ?? (state.categories ?? originalCategories).find((category) => category.id === product.category)?.name}</p>
        <h3><Link href={href}>{product.name}</Link></h3>
        <div className="product-pricing">
          <div className="price"><span>{formatPrice(product.price)}</span>{sale && <del>{formatPrice(product.compareAtPrice!)}</del>}</div>
          <p className="product-tax-note">Incl. of all taxes</p>
        </div>
        {!editorial && <>
        {hasProductVariants(product)&&product.variants.length>1 ? (
          <Link className="product-buy" href={href}>{product.variants.some(variant=>variant.color)?"Choose color":"Choose options"} <ArrowUpRight size={17} /></Link>
        ) : (
          <button className="product-buy" disabled={!ready} onClick={add} aria-label={`Add ${product.name} to bag`}><ShoppingBag size={17} />Add to bag</button>
        )}
        {error && <p className="product-card-error" role="alert">{error}</p>}
        </>}
      </div>
    </article>
  );
}
export function ProductGrid({ products, presentation = "shopping" }: { products: Product[]; presentation?: CardPresentation }) {
  return <div className={`product-grid product-grid-${presentation}`}>{products.map((product) => <ProductCard key={product.slug} product={product} presentation={presentation} />)}</div>;
}
