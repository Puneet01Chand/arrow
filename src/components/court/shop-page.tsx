"use client";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useId, useMemo, useState } from "react";
import { brand } from "@/data/brand";
import { useCatalogue } from "./use-catalogue";
import { ProductTile } from "./product-tile";
import { isSaleProduct, shortName } from "./catalogue";
import { TileGridSkeleton } from "./skeletons";

// The moving court-green shader behind the shop header. WebGL loads in the
// browser only; until it does (or where it can't) the CSS ground underneath
// shows the same colours standing still.
const ShopGradient = dynamic(() => import("@/frontend/fx/HeroGradient.jsx"), { ssr: false });

type Mode = { kind: "all" } | { kind: "category"; id: string } | { kind: "search" };
type Sort = "featured" | "price-asc" | "price-desc" | "name" | "newest";

const PAGE = 12;

export function ShopPage({ mode }: { mode: Mode }) {
  const { products, categories, ready } = useCatalogue();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("featured");
  const [minimum, setMinimum] = useState("");
  const [maximum, setMaximum] = useState("");
  const [sale, setSale] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  const filtersId = useId();

  const category = mode.kind === "category" ? categories.find((item) => item.id === mode.id) : undefined;
  const inScope = useMemo(
    () => products.filter((product) => mode.kind !== "category" || product.category === mode.id),
    [products, mode],
  );
  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const product of products) map.set(product.category, (map.get(product.category) ?? 0) + 1);
    return map;
  }, [products]);

  const min = minimum === "" ? null : Number(minimum);
  const max = maximum === "" ? null : Number(maximum);
  const badRange = (min !== null && min < 0) || (max !== null && max < 0) || (min !== null && max !== null && min > max);
  const words = query.trim().toLowerCase();
  const results = badRange
    ? []
    : inScope
        .filter(
          (product) =>
            (!words || `${product.name} ${product.description} ${product.category} ${product.variants.map((variant) => variant.label).join(" ")}`.toLowerCase().includes(words)) &&
            (min === null || product.price >= min) &&
            (max === null || product.price <= max) &&
            (!sale || isSaleProduct(product)),
        )
        .sort((a, b) =>
          sort === "price-asc"
            ? a.price - b.price
            : sort === "price-desc"
              ? b.price - a.price
              : sort === "name"
                ? shortName(a.name).localeCompare(shortName(b.name))
                : sort === "newest"
                  ? Date.parse(b.addedAt) - Date.parse(a.addedAt)
                  : Number(b.featured) - Number(a.featured),
        );
  const activeFilters = Number(min !== null) + Number(max !== null) + Number(sale);

  function clear() {
    setQuery("");
    setMinimum("");
    setMaximum("");
    setSale(false);
    setSort("featured");
    setLimit(PAGE);
  }
  const reset = () => setLimit(PAGE);

  const title =
    mode.kind === "search" ? "Search the shop" : category?.name ?? "Shuttlecocks and grips";
  const lede =
    mode.kind === "search"
      ? "Find a range, a speed or a grip colour."
      : category?.description ||
        "Feather and nylon shuttlecocks by the tube, overgrips by the jar and replacement grips in six colours.";

  return (
    <div className="court shop-page">
      <header className="shop-hero">
        <div className="shop-hero__ground" aria-hidden="true" />
        <ShopGradient className="shop-hero__gradient" tone="close" />
        <svg className="shop-hero__court" viewBox="0 0 1340 610" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <g fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="1" y="1" width="1338" height="608" />
            <path d="M1 46h1338M1 564h1338M670 1v608M198 1v608M1142 1v608M76 1v608M1264 1v608" />
          </g>
        </svg>
        <div className="wrap shop-hero__inner" data-enter>
          <nav className="crumbs" aria-label="Breadcrumb">
            <ol>
              <li>
                <Link href="/">Home</Link>
              </li>
              {mode.kind === "all" ? (
                <li aria-current="page">Shop</li>
              ) : (
                <>
                  <li>
                    <Link href="/products">Shop</Link>
                  </li>
                  <li aria-current="page">{mode.kind === "search" ? "Search" : category?.name}</li>
                </>
              )}
            </ol>
          </nav>
          <h1 className="shop-hero__title">{title}</h1>
          <p className="shop-hero__lede">{lede}</p>
          <ul className="shop-hero__facts">
            <li>Free delivery from ₹{brand.freeShippingFrom.toLocaleString("en-IN")}</li>
            <li>Speeds 76 and 77</li>
            <li>Most orders arrive in 3 to 7 working days</li>
          </ul>
        </div>
      </header>

      <div className="shop-bar">
        <div className="wrap shop-bar__inner">
          <nav className="cats" aria-label="Categories">
            <Link className="cats__link" href="/products" aria-current={mode.kind === "all" ? "page" : undefined}>
              All <span>{products.length || ""}</span>
            </Link>
            {categories
              .filter((item) => counts.get(item.id))
              .map((item) => (
                <Link
                  key={item.id}
                  className="cats__link"
                  href={`/categories/${item.id}`}
                  aria-current={mode.kind === "category" && mode.id === item.id ? "page" : undefined}
                >
                  {item.name} <span>{counts.get(item.id)}</span>
                </Link>
              ))}
          </nav>
        </div>
      </div>

      <div id={filtersId} popover="auto" className="filters">
        <div className="filters__head">
          <h2 className="filters__title">Filters</h2>
          <button type="button" className="icon-btn" popoverTarget={filtersId} popoverTargetAction="hide" aria-label="Close filters">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path d="m6 6 12 12M18 6 6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <fieldset className="filters__group">
          <legend>Price (₹)</legend>
          <div className="filters__range">
            <label className="cfield">
              <span>From</span>
              <input type="number" inputMode="numeric" min="0" step="1" placeholder="0" value={minimum} onChange={(event) => { setMinimum(event.target.value); reset(); }} />
            </label>
            <label className="cfield">
              <span>To</span>
              <input type="number" inputMode="numeric" min="0" step="1" placeholder="Any" value={maximum} onChange={(event) => { setMaximum(event.target.value); reset(); }} />
            </label>
          </div>
          {badRange && (
            <p className="cfield__error" role="alert">
              The lowest price has to be below the highest, and neither can be negative.
            </p>
          )}
        </fieldset>
        <label className="toggle">
          <input type="checkbox" checked={sale} onChange={(event) => { setSale(event.target.checked); reset(); }} />
          <span className="toggle__track" aria-hidden="true" />
          On sale only
        </label>
        <div className="filters__foot">
          <button type="button" className="btn btn--ghost btn--sm" onClick={clear}>
            Clear all
          </button>
          <button type="button" className="btn btn--primary btn--sm" popoverTarget={filtersId} popoverTargetAction="hide">
            Show {results.length} {results.length === 1 ? "product" : "products"}
          </button>
        </div>
      </div>

      <section className="wrap shop-results" aria-labelledby="results-title">
        <div className="shop-results__head">
          <h2 id="results-title" className="sr-only">
            Products
          </h2>
          <div className="shop-results__status">
            <p className="shop-results__count" role="status">
              {ready ? `${results.length} ${results.length === 1 ? "product" : "products"}${words ? ` for “${query.trim()}”` : ""}` : "Loading products"}
            </p>
            {(activeFilters > 0 || words) && (
              <button type="button" className="link shop-results__clear" onClick={clear}>
                Clear search and filters
              </button>
            )}
          </div>
            <div className="shop-bar__tools">
              <label className="search">
                <span className="sr-only">Search {category ? category.name.toLowerCase() : "the shop"}</span>
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                  <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
                  <path d="m16 16 4.5 4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
                <input
                  type="search"
                  name="q"
                  value={query}
                  autoFocus={mode.kind === "search"}
                  placeholder="AR No. 7, nylon, red grip"
                  autoComplete="off"
                  enterKeyHint="search"
                  onChange={(event) => {
                    setQuery(event.target.value);
                    reset();
                  }}
                />
              </label>
              <label className="sorter">
                <span className="sr-only">Sort products</span>
                <select
                  name="sort"
                  value={sort}
                  onChange={(event) => {
                    setSort(event.target.value as Sort);
                    reset();
                  }}
                >
                  <option value="featured">Featured first</option>
                  <option value="price-asc">Price, low to high</option>
                  <option value="price-desc">Price, high to low</option>
                  <option value="name">Name, A to Z</option>
                  <option value="newest">Newest</option>
                </select>
              </label>
              <button type="button" className="tool-btn" popoverTarget={filtersId} aria-label={`Filters${activeFilters ? `, ${activeFilters} on` : ""}`}>
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                  <path d="M4 7h10M18 7h2M4 17h4M12 17h8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                  <circle cx="16" cy="7" r="2.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
                  <circle cx="10" cy="17" r="2.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
                </svg>
                <span className="tool-btn__text">Filters</span>
                {activeFilters > 0 && <span className="tool-btn__count">{activeFilters}</span>}
              </button>
            </div>
        </div>
        {!ready ? (
          <TileGridSkeleton />
        ) : results.length ? (
          <>
            <ul className="tiles">
              {results.slice(0, limit).map((product, index) => (
                <li key={product.slug}>
                  <ProductTile product={product} categories={categories} priority={index < 3} />
                </li>
              ))}
            </ul>
            {limit < results.length && (
              <div className="shop-results__more">
                <button type="button" className="btn btn--ghost" onClick={() => setLimit((count) => count + PAGE)}>
                  Show {Math.min(PAGE, results.length - limit)} more products
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="empty">
            <h3 className="empty__title">{inScope.length ? "Nothing matches that yet" : "This shelf is empty for now"}</h3>
            <p>
              {inScope.length
                ? "Try a range number like AR No. 7, a colour, or a wider price."
                : "New products land here as soon as they are listed."}
            </p>
            {inScope.length ? (
              <button type="button" className="btn btn--primary" onClick={clear}>
                Clear search and filters
              </button>
            ) : (
              <Link className="btn btn--primary" href="/products">
                Browse the whole shop
              </Link>
            )}
          </div>
        )}
      </section>

      <section className="wrap speed-cta" aria-labelledby="speed-cta-title">
        <div className="speed-cta__copy">
          <h2 id="speed-cta-title" className="speed-cta__title">
            Which speed for your hall?
          </h2>
          <p>
            Warm, thin air carries a shuttle further, so hot halls and hill towns play a slower number. Set your hall&apos;s
            temperature and the guide shows whether 76 or 77 suits it.
          </p>
        </div>
        <Link className="btn btn--ghost" href="/#speed">
          Open the speed guide
          <svg className="m-arrow" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
      </section>
    </div>
  );
}
