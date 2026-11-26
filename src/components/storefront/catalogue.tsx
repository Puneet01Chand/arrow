"use client";
import { useState } from "react";
import Link from "next/link";
import { useLocalStore } from "@/components/local/local-store";
import { categories as originalCategories } from "@/data/categories";
import type { CategoryId } from "@/types/product";
import { ProductGrid } from "./product-card";
export function Catalogue({
  category,
  searchMode = false,
}: {
  category?: CategoryId;
  searchMode?: boolean;
}) {
  const { state, ready } = useLocalStore();
  const [query, setQuery] = useState("");
  const [chosen, setChosen] = useState(category ?? "all");
  const [sort, setSort] = useState("featured");
  const [minimum, setMinimum] = useState("");
  const [maximum, setMaximum] = useState("");
  const [sale, setSale] = useState(false);
  const [limit, setLimit] = useState(8);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const invalidRange =
    (minimum !== "" && Number(minimum) < 0) ||
    (maximum !== "" && Number(maximum) < 0) ||
    (minimum !== "" && maximum !== "" && Number(minimum) > Number(maximum));
  const selectedCategory = category ?? chosen;
  const filtered = state.products
    .filter(
      (product) =>
        product.status === "active" &&
        (selectedCategory === "all" || product.category === selectedCategory) &&
        `${product.name} ${product.description} ${product.category}`
          .toLowerCase()
          .includes(query.trim().toLowerCase()) &&
        (minimum === "" || product.price >= Number(minimum)) &&
        (maximum === "" || product.price <= Number(maximum)) &&
        (!sale || (product.compareAtPrice ?? 0) > product.price) &&
        !invalidRange,
    )
    .sort((a, b) =>
      sort === "price-asc"
        ? a.price - b.price
        : sort === "price-desc"
          ? b.price - a.price
          : sort === "name"
            ? a.name.localeCompare(b.name)
            : sort === "newest"
              ? Date.parse(b.addedAt) - Date.parse(a.addedAt)
              : Number(b.featured) - Number(a.featured),
    );
  function clear() {
    setQuery("");
    setChosen(category ?? "all");
    setMinimum("");
    setMaximum("");
    setSort("featured");
    setSale(false);
    setLimit(8);
  }
  const categoryInfo = (state.categories ?? originalCategories).find((item) => item.id === category);
  const categoryName = categoryInfo?.name;
  const emptyBags = ready && selectedCategory === "bags" && !state.products.some(product => product.category === "bags" && product.status === "active");
  if (!searchMode) {
    return (
      <>
        <div className="page-intro">
          <h1>{categoryName ?? "All products"}</h1>
        </div>
        {filtered.length ? (
          <ProductGrid products={filtered} />
        ) : (
          <div className="empty-state">
            <h2>{ready ? "No products listed yet." : "Loading products…"}</h2>
          </div>
        )}
      </>
    );
  }
  return (
    <>
      <div className={`page-intro ${category === "bags" ? "bags-category-intro" : ""}`}>
        <p className="eyebrow">FIND YOUR GAME</p>
        <h1>
          {searchMode
            ? "Find your next favourite."
            : (categoryName ?? "Shuttlecocks & grips.")}
        </h1>
        <p>
          {categoryInfo?.description || "Shuttlecocks and grips from the Aerovate AR range."}
        </p>
      </div>
      {category && (
        <Link className="text-link" href="/products">
          Browse all categories
        </Link>
      )}
      <div className="catalogue-filters">
        <label className="filter-search">
          {searchMode ? "Search products" : "Search the collection"}
          <input
            type="search"
            placeholder="Try AR No. 7, nylon or overgrip"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setLimit(8);
            }}
          />
        </label>
        <button
          className="button button-outline mobile-filter-toggle"
          aria-expanded={filtersOpen}
          aria-controls="filter-options"
          onClick={() => setFiltersOpen((value) => !value)}
        >
          {filtersOpen ? "Hide filters & sort" : "Filters & sort"}
        </button>
        <div
          id="filter-options"
          className={`filter-options ${filtersOpen ? "is-open" : ""}`}
        >
          {!category && (
            <label>
              Category
              <select
                value={chosen}
                onChange={(event) => {
                  setChosen(event.target.value);
                  setLimit(8);
                }}
              >
                <option value="all">All categories</option>
                {(state.categories ?? originalCategories).map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label>
            Minimum price (₹)
            <input
              type="number"
              min="0"
              step="1"
              value={minimum}
              onChange={(event) => {
                setMinimum(event.target.value);
                setLimit(8);
              }}
              placeholder="0"
            />
          </label>
          <label>
            Maximum price (₹)
            <input
              type="number"
              min="0"
              step="1"
              value={maximum}
              onChange={(event) => {
                setMaximum(event.target.value);
                setLimit(8);
              }}
              placeholder="Any"
            />
          </label>
          <label>
            Sort by
            <select
              value={sort}
              onChange={(event) => {
                setSort(event.target.value);
                setLimit(8);
              }}
            >
              <option value="featured">Featured first</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
              <option value="name">Name: A to Z</option>
              <option value="newest">Newest additions</option>
            </select>
          </label>
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={sale}
              onChange={(event) => {
                setSale(event.target.checked);
                setLimit(8);
              }}
            />
            Sale items only
          </label>
          <button className="text-button" onClick={clear}>
            Clear filters
          </button>
        </div>
      </div>
      {invalidRange && (
        <p role="alert" className="form-error">
          Minimum price must be less than or equal to maximum price. Prices
          cannot be negative.
        </p>
      )}
      <div className="results-bar">
        <p role="status">
          {filtered.length} products · showing{" "}
          {Math.min(limit, filtered.length)}
        </p>

      </div>
      {!ready ? (
        <p className="catalogue-note" role="status">
          Loading products…
        </p>
      ) : null}
      {filtered.length ? (
        <ProductGrid products={filtered.slice(0, limit)} />
      ) : (
        <div className="empty-state">
          <h2>{emptyBags ? "No bags listed yet." : "No matches this time."}</h2>
          <p>{emptyBags ? "Products will appear here as they are added to the Bags collection." : "Try another search or a wider price range."}</p>
          {emptyBags ? <Link className="button button-dark" href="/products">Explore all products</Link> : <button className="button button-dark" onClick={clear}>Clear filters</button>}
        </div>
      )}
      {limit < filtered.length && (
        <div className="load-more">
          <button
            className="button button-dark"
            onClick={() => setLimit((count) => count + 8)}
          >
            Load more products
          </button>
        </div>
      )}
    </>
  );
}
