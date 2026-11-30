"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { brand } from "@/data/brand";
import { productGalleryImages, selectedProductVariant } from "@/lib/product-editor";
import { getProductInformation } from "@/data/product-information";
import { useStoreCart } from "./use-store-cart";
import AddToCart from "@/frontend/ui/AddToCart.jsx";
import { isShuttle } from "@/frontend/lib/products.js";
import type { ManagedCategory, Product } from "@/types/product";
import { useCatalogue } from "./use-catalogue";
import { packOf, pickerKind, shortName, speedOf } from "./catalogue";
import { Price, VariantPicker, rupee } from "./variant-picker";
import { ProductMedia } from "./product-media";
import { ProductTile } from "./product-tile";
import { ShuttleStudio } from "./shuttle-studio";
import { ProductPageSkeleton } from "./skeletons";

export type ProductPreview = { product: Product; categories: ManagedCategory[] };

// `preview` (the admin's unsaved product) renders the same page from the draft
// instead of the catalogue, with no related products.
export function ProductPage({ slug, preview }: { slug: string; preview?: ProductPreview }) {
  if (preview) return <ProductView product={preview.product} products={[preview.product]} categories={preview.categories} />;
  return <CatalogueProduct slug={slug} />;
}

function CatalogueProduct({ slug }: { slug: string }) {
  const { products, categories, ready } = useCatalogue();
  if (!ready) return <ProductPageSkeleton />;
  const product = products.find((item) => item.slug === slug);
  if (!product) return <MissingProduct />;
  return <ProductView key={product.slug} product={product} products={products} categories={categories} />;
}

function ProductView({ product, products, categories }: { product: Product; products: Product[]; categories: ManagedCategory[] }) {
  const cart = useStoreCart();
  const [choice, setChoice] = useState("");
  const [needChoice, setNeedChoice] = useState(false);
  const [showBar, setShowBar] = useState(false);
  const picker = useRef<HTMLDivElement>(null);
  const buy = useRef<HTMLDivElement>(null);

  const kind = pickerKind(product);
  const variant = selectedProductVariant(product, choice);
  const quantity = variant ? cart.qtyOf(product.slug, variant.id) : 0;
  const name = shortName(product.name);
  const pack = packOf(product.name);
  const category = categories.find((item) => item.id === product.category);
  const information = getProductInformation(product);
  const images = productGalleryImages(product);
  const choiceWord = kind === "speed" ? "speed" : kind === "colour" ? "colour" : "option";
  const lineName = `${name}${variant && kind !== "none" ? `, ${variant.label}` : ""}`;

  // The phone buy bar appears once the main Add button has scrolled away.
  useEffect(() => {
    const el = buy.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setShowBar(!entry.isIntersecting && entry.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  function askForChoice() {
    setNeedChoice(true);
    picker.current?.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: no-preference)").matches ? "smooth" : "auto" });
    picker.current?.querySelector<HTMLInputElement>("input")?.focus({ preventScroll: true });
  }
  const setQty = (next: number) => {
    if (!variant) return askForChoice();
    cart.setQty(product.slug, variant.id, next);
  };
  const fly = (element: HTMLElement) => {
    if (variant) cart.fly(element);
  };

  const specifications: [string, string][] = [
    ...(category && !information?.specifications.some(([label]) => label.toLowerCase() === "category") ? [["Category", category.name] as [string, string]] : []),
    ...(information?.specifications ?? []),
  ];
  const related = [
    ...products.filter((item) => item.slug !== product.slug && item.category === product.category),
    ...products.filter((item) => item.slug !== product.slug && item.category !== product.category && item.featured),
  ].slice(0, 3);

  return (
    <div className="court pdp">
      <div className="wrap pdp__top">
        <nav className="crumbs" aria-label="Breadcrumb">
          <ol>
            <li>
              <Link href="/">Home</Link>
            </li>
            <li>
              <Link href="/products">Shop</Link>
            </li>
            {category && (
              <li>
                <Link href={`/categories/${category.id}`}>{category.name}</Link>
              </li>
            )}
            <li aria-current="page">{name}</li>
          </ol>
        </nav>
        <div className="pdp__grid">
          <ProductMedia slug={product.slug} name={name} category={product.category} images={images} focus={variant?.image} />
          <div className="pdp__info" data-enter>
            <p className="pdp__kind">
              {brand.manufacturer}
              {category && <> · {category.name}</>}
            </p>
            <h1 className="pdp__title">{name}</h1>
            <div className="pdp__meta">
              <Price product={product} size="lg" />
              {(pack || product.tag) && (
                <p className="pdp__tags">
                  {pack && <span className="tag">{pack}</span>}
                  {product.tag && <span className="tag">{product.tag}</span>}
                </p>
              )}
            </div>
            <p className="pdp__desc">{information?.description ?? product.description}</p>

            {kind !== "none" && (
              <div ref={picker} className="pdp__picker">
                <VariantPicker
                  product={product}
                  value={variant?.id ?? ""}
                  name={`pdp-${product.slug}`}
                  invalid={needChoice && !variant}
                  onChange={(id) => {
                    setChoice(id);
                    setNeedChoice(false);
                  }}
                />
                {kind === "speed" && (
                  <p className="pdp__help">
                    Hot hall or a hill town? Go slower. A cold hall plays faster.{" "}
                    <Link className="link" href="/#speed">
                      Find your speed
                    </Link>
                  </p>
                )}
                {needChoice && !variant && (
                  <p className="cfield__error" role="alert">
                    Choose a {choiceWord} so we send the right one.
                  </p>
                )}
              </div>
            )}

            <div ref={buy} className={`pdp__buy ${quantity ? "has-line" : ""}`}>
              <AddToCart
                quantity={quantity}
                max={99}
                name={lineName}
                label={variant || kind === "none" ? `Add to cart · ${rupee(product.price)}` : `Choose a ${choiceWord}`}
                block
                openWidth={168}
                onQuantityChange={setQty}
                onAdd={fly}
              />
              {quantity > 0 && (
                <Link className="btn btn--ghost pdp__checkout" href="/checkout">
                  Checkout
                </Link>
              )}
            </div>

            <ul className="assure">
              <li>
                <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                  <path d="M3 6h11v10H3zM14 9h4l3 3v4h-7" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
                  <circle cx="7" cy="17.5" r="1.8" fill="var(--ink)" stroke="currentColor" strokeWidth="1.6" />
                  <circle cx="17" cy="17.5" r="1.8" fill="var(--ink)" stroke="currentColor" strokeWidth="1.6" />
                </svg>
                <span>
                  Free delivery from ₹{brand.freeShippingFrom.toLocaleString("en-IN")}. Below that, ₹{brand.deliveryCharge}.
                </span>
              </li>
              <li>
                <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                  <rect x="3.5" y="5" width="17" height="15" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
                  <path d="M3.5 10h17M8 3v4M16 3v4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
                <span>Most orders arrive in 3 to 7 working days.</span>
              </li>
              <li>
                <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                  <path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span>
                  Sealed tubes and packs can be returned.{" "}
                  <Link className="link" href="/help/returns">
                    Returns policy
                  </Link>
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <section className="wrap details" aria-labelledby="details-title">
        <div className="details__head">
          <h2 id="details-title" className="h2 h2--sm">
            The details
          </h2>
        </div>
        <div className="details__grid">
          {!!information?.features.length && (
            <ul className="details__features">
              {information.features.map((feature, index) => (
                <li key={`${index}-${feature}`}>
                  <span className="details__num" aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  {feature}
                </li>
              ))}
            </ul>
          )}
          <div className="details__side">
            {!!specifications.length && (
              <dl className="specs">
                {specifications.map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            )}
            <div className="folds">
              <details>
                <summary>Shipping and delivery</summary>
                <div className="folds__body">
                  <p>
                    Delivery is free on orders of ₹{brand.freeShippingFrom.toLocaleString("en-IN")} or more after discounts. Below that a ₹
                    {brand.deliveryCharge} charge applies. Most orders arrive within 3 to 7 working days.
                  </p>
                  <Link className="link" href="/help/shipping">
                    Shipping policy
                  </Link>
                </div>
              </details>
              <details>
                <summary>Returns and refunds</summary>
                <div className="folds__body">
                  <p>
                    Keep items in their original packaging. Shuttlecock tubes and grip packs with a broken seal can&apos;t be returned. Have your
                    order reference ready when you write to us.
                  </p>
                  <Link className="link" href="/help/returns">
                    Returns policy
                  </Link>
                </div>
              </details>
              <details>
                <summary>A question about this product</summary>
                <div className="folds__body">
                  <p>Ask about speeds, pack sizes or club orders and the team will reply by email.</p>
                  <Link className="link" href="/contact">
                    Contact customer care
                  </Link>
                </div>
              </details>
            </div>
          </div>
        </div>
      </section>

      {isShuttle(product) && <ShuttleStudio product={product} speed={kind === "speed" ? speedOf(variant) : null} />}

      {related.length > 0 && (
        <section className="wrap related" aria-labelledby="related-title">
          <div className="related__head">
            <h2 id="related-title" className="h2 h2--sm">
              {related.every((item) => item.category === product.category) && category ? `More ${category.name.toLowerCase()}` : "Goes well with it"}
            </h2>
            <Link className="btn btn--ghost btn--sm" href={category ? `/categories/${category.id}` : "/products"}>
              See all
            </Link>
          </div>
          <ul className="tiles">
            {related.map((item) => (
              <li key={item.slug}>
                <ProductTile product={item} categories={categories} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className={`buybar ${showBar ? "is-shown" : ""}`} inert={!showBar}>
        <div className="buybar__text">
          <p className="buybar__name">{name}</p>
          <p className="buybar__price">
            {rupee(product.price)}
            {variant && kind !== "none" && <span> · {variant.label}</span>}
          </p>
        </div>
        {variant || kind === "none" ? (
          <AddToCart quantity={quantity} max={99} name={lineName} label="Add" wide onQuantityChange={setQty} onAdd={fly} />
        ) : (
          <button type="button" className="btn btn--primary btn--sm" onClick={askForChoice}>
            Choose a {choiceWord}
          </button>
        )}
      </div>
    </div>
  );
}

function MissingProduct() {
  return (
    <div className="court pdp">
      <div className="wrap missing">
        <p className="eyebrow">Not on the shelf</p>
        <h1 className="missing__title">We can&apos;t find that product</h1>
        <p className="missing__text">It may have been renamed or taken out of the range. Everything we sell is in the shop.</p>
        <Link className="btn btn--primary" href="/products">
          Browse the shop
        </Link>
      </div>
    </div>
  );
}
