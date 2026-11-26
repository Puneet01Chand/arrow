"use client";
import { useEffect, useRef, useState } from "react";
import { brand } from "@/data/brand";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Search, ShoppingBag, ArrowRight, X } from "lucide-react";
import { categories as originalCategories } from "@/data/categories";
import { formatPrice } from "@/lib/utils";
import { productDisplayImage } from "@/lib/product-editor";
import { useLocalStore } from "@/components/local/local-store";
import { AssetImage } from "@/components/shared/asset-image";
import "@/components/shared/loading-shimmer.css";
import { Modal } from "@/components/ui/modal";
export function HeaderControls() {
  const pathname = usePathname();
  const { state, ready } = useLocalStore();
  const categories=state.categories??originalCategories;
  const [panel, setPanel] = useState<"search" | "menu" | null>(null);
  const [query, setQuery] = useState("");
  const count = state.cart.reduce((sum, item) => sum + item.quantity, 0);
  const searchInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (panel === "search") searchInput.current?.focus();
  }, [panel]);
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches = state.products.filter((product) => {
    const categoryName = categories.find(category => category.id === product.category)?.name ?? product.category;
    const text = `${product.name} ${categoryName} ${product.description}`.toLowerCase();
    return product.status === "active" && terms.every(term => text.includes(term));
  }).sort((a, b) => Number(b.popular) - Number(a.popular));
  const shownMatches=terms.length?matches:matches.slice(0,6);
  return (
    <>
      <div className="header-controls">
        <button
          className="icon-button"
          aria-label="Search products"
          onClick={() => setPanel("search")}
        >
          <Search size={21} />
        </button>
        <Link
          data-cart-target
          className="icon-button cart-button"
          aria-label={`Open shopping bag, ${count} items`}
          href="/cart"
        >
          <ShoppingBag size={21} />
          {count > 0 && <span key={count} className="cart-count" aria-hidden="true">{count > 99 ? "99+" : count}</span>}
        </Link>
        <button
          className="icon-button mobile-toggle"
          aria-label="Open navigation"
          onClick={() => setPanel("menu")}
        >
          <Menu size={23} />
        </button>
      </div>
      <Modal
        open={panel !== null}
        onClose={() => setPanel(null)}
        title={
          panel === "search"
            ? "Find your game."
            : `Explore ${brand.name}`
        }
      >
        {panel === "search" ? (
          <div className="product-search">
            <label className="product-search-label" htmlFor="header-product-search">Search products</label>
            <div className="product-search-field">
              <Search size={20} aria-hidden="true" />
              <input
                ref={searchInput}
                id="header-product-search"
                type="search"
                autoComplete="off"
                placeholder="Search shuttlecocks, overgrips, AR No. 3…"
                value={query}
                aria-controls="header-search-results"
                onChange={(event) => setQuery(event.target.value)}
              />
              {query && <button type="button" className="icon-button" aria-label="Clear search" onClick={() => { setQuery(""); searchInput.current?.focus(); }}><X size={18} /></button>}
            </div>
            {!terms.length && <div className="product-search-suggestions" aria-label="Suggested searches">
              {categories.map(category => <button key={category.id} type="button" onClick={() => { setQuery(category.name); searchInput.current?.focus(); }}>{category.name}</button>)}
            </div>}
            <p className="product-search-status" role="status" aria-live="polite">
              {!ready ? "Loading products…" : terms.length ? `${matches.length} ${matches.length === 1 ? "product" : "products"} found` : "Popular picks · discover your next favourite"}
            </p>
            <div id="header-search-results" className="product-search-results">
              {!ready ? <div role="status" aria-busy="true"><span className="sr-only">Loading product search results</span>{[0,1,2].map(index=><div className="product-search-result" key={index} aria-hidden="true"><span className="product-search-image loading-shimmer"/><span className="product-search-info"><span className="search-loading-category loading-shimmer"/><span className="search-loading-title loading-shimmer"/><span className="search-loading-price loading-shimmer"/></span></div>)}</div> : shownMatches.length ? shownMatches.map(product => {
                return <Link className="product-search-result" onClick={() => setPanel(null)} href={`/products/${product.slug}`} key={product.slug}>
                  <span className="product-search-image"><AssetImage src={productDisplayImage(product.image,product.category)} alt="" sizes="72px" /></span>
                  <span className="product-search-info">
                    <small>{categories.find(category => category.id === product.category)?.name}</small>
                    <strong>{product.name}</strong>
                    <span className="product-search-price">{formatPrice(product.price)}{(product.compareAtPrice ?? 0) > product.price && <del>{formatPrice(product.compareAtPrice!)}</del>}</span>
                  </span>
                  <ArrowRight size={18} aria-hidden="true" />
                </Link>;
              }) : <div className="product-search-empty">
                <Search size={28} aria-hidden="true" />
                <h3>No products found</h3>
                <p>Try a product name such as AR No. 7, or a category such as feather shuttlecocks or overgrips.</p>
                <button className="text-button" type="button" onClick={() => { setQuery(""); searchInput.current?.focus(); }}>Clear search</button>
              </div>}
            </div>
            <Link className="product-search-browse" href="/products" onClick={() => setPanel(null)}>Browse all products<ArrowRight size={16} /></Link>
          </div>
        ) : (
          <nav className="mobile-navigation" aria-label="Mobile navigation">
            {categories.map((category) => (
              <Link
                key={category.id}
                href={`/categories/${category.id}`}
                aria-current={pathname === `/categories/${category.id}` ? "page" : undefined}
                onClick={() => setPanel(null)}
              >
                {category.name}
                <ArrowRight size={18} />
              </Link>
            ))}
            <Link href="/products" aria-current={pathname === "/products" || pathname.startsWith("/products/") ? "page" : undefined} onClick={() => setPanel(null)}>
              Shop all
              <ArrowRight size={18} />
            </Link>
            <Link href="/contact" aria-current={pathname === "/contact" ? "page" : undefined} onClick={() => setPanel(null)}>
              Contact<ArrowRight size={18} />
            </Link>
            <Link href="/search" onClick={() => setPanel(null)}>
              Search
              <ArrowRight size={18} />
            </Link>
          </nav>
        )}
      </Modal>
    </>
  );
}
