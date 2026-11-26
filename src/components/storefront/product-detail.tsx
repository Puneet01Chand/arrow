"use client";
import "./product-tax-note.css";
import Link from "next/link";
import { useRef, useState } from "react";
import { ArrowLeft, Minus, Plus, ShoppingBag } from "lucide-react";
import { useLocalStore } from "@/components/local/local-store";
import { formatPrice } from "@/lib/utils";
import { isSale } from "@/lib/local-commerce";
import { categories as originalCategories } from "@/data/categories";
import { ProductGrid } from "./product-card";
import { SectionHeading } from "./section-heading";
import { useCartFeedback } from "./cart-feedback";
import { ProductInformation } from "./product-information";
import { hasProductVariants, selectedProductVariant, productGalleryImages } from "@/lib/product-editor";
import { getProductInformation } from "@/data/product-information";
import type { Product, ManagedCategory } from "@/types/product";
import { ProductGallery } from "./product-gallery";
import { ContentSkeleton } from "./content-skeleton";
export function ProductDetail({ slug, previewProduct, previewCategories }: { slug: string; previewProduct?: Product; previewCategories?: ManagedCategory[] }) {
  const { state, ready } = useLocalStore();
  const addToCart = useCartFeedback();
  const image = useRef<HTMLDivElement>(null);
  const [selection, setSelection] = useState<{slug:string;id:string}|null>(null);
  const choices = useRef<HTMLDivElement>(null);
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState("");
  const product = previewProduct ?? state.products.find(
    (product) => product.slug === slug && product.status === "active",
  );
  if (!ready && !previewProduct)
    return (
      <ContentSkeleton detail />
    );
  if (!product)
    return (
      <div className="page-intro">
        <h1>Product unavailable.</h1>
        <p>This item is missing or archived in the catalogue.</p>
        <Link href="/products" className="button button-dark">
          Explore products
        </Link>
      </div>
    );
  const requiresChoice = hasProductVariants(product);
  const hasColors = product.variants.some(item=>item.color);
  const variantId = selection?.slug===product.slug?selection.id:'';
  const variant = selectedProductVariant(product,variantId);
  const available = !!variant;
  const displayedImage = variant?.image || product.image;
  function add() {
    if(previewProduct)return;
    if (requiresChoice && !variant) {
      setError(hasColors?"Please select a color before adding this product to your bag.":"Please select an option before adding this product to your bag.");
      choices.current?.querySelector<HTMLElement>('button,select')?.focus();
      choices.current?.scrollIntoView({block:'nearest'});
      return;
    }
    if (!variant || !available) {
      setError("Choose a product option before adding to your bag.");
      return;
    }
    const result = addToCart(product!, variant.id, quantity, image.current?.querySelector("img") ?? null);
    setError(result.error);
  }
  return (
    <>
      <Link
        className="text-link back-link"
        href={`/categories/${product.category}`}
      >
        <ArrowLeft size={17} />
        Back to{" "}
        {(previewCategories ?? state.categories ?? originalCategories).find((category) => category.id === product.category)?.name}
      </Link>
      <div className="product-detail">
        <div ref={image}><ProductGallery key={`${product.slug}:${variant?.id}:${displayedImage}`} image={displayedImage} images={productGalleryImages(product)} name={product.name} category={product.category}/></div>
        <div className="product-detail-copy">
          <p className="eyebrow">
            {product.category}
          </p>
          <h1>{product.name}</h1>
          <div className="price">
            {formatPrice(product.price)}
            {isSale(product) && (
              <del>{formatPrice(product.compareAtPrice!)}</del>
            )}
          </div>
          <p className="product-tax-note">Incl. of all taxes</p>
          <p className="detail-note">{getProductInformation(product)?.description ?? product.description}</p>

          <div ref={choices} className="product-variant-selection">{requiresChoice && (hasColors ? <fieldset className="product-color-options"><legend>{variant?`Selected color: ${variant.label}`:"Choose a color (required)"}</legend><div>{product.variants.map(item => <button type="button" key={item.id} aria-pressed={variant?.id === item.id} aria-label={item.label} onClick={() => { setSelection({slug:product.slug,id:item.id}); setQuantity(1); setError(""); }}>
            {item.color && <span aria-hidden="true" style={{ backgroundColor: item.color }}/>}<span>{item.label}</span>
          </button>)}</div></fieldset> : <label className="form-label">Choose an option (required)<select required aria-required="true" value={variant?.id ?? ""} onChange={event => { setSelection({slug:product.slug,id:event.target.value}); setQuantity(1); setError(""); }}><option value="" disabled>Select an option</option>{product.variants.map(item => <option value={item.id} key={item.id}>{item.label}</option>)}</select></label>)}
          {requiresChoice&&<p className="product-choice-hint">{variant?`Your choice: ${variant.label}. This is the ${hasColors?"color":"option"} we will dispatch.`:`Select your preferred ${hasColors?"color":"option"} so we can send the right one.`}</p>}</div>
          <div className="purchase-controls">
            <div className="quantity-control" aria-label="Quantity selector">
              <button
                className="icon-button"
                aria-label="Decrease quantity"
                disabled={!available || quantity <= 1}
                onClick={() => setQuantity((value) => Math.max(1, value - 1))}
              >
                <Minus size={17} />
              </button>
              <label>
                <span className="sr-only">Quantity</span>
                <input
                  type="number"
                  min="1"
                  max={99}
                  disabled={!available}
                  value={quantity}
                  onChange={(event) => setQuantity(Number(event.target.value))}
                />
              </label>
              <button
                className="icon-button"
                aria-label="Increase quantity"
                disabled={!available || quantity >= 99}
                onClick={() => setQuantity((value) => value + 1)}
              >
                <Plus size={17} />
              </button>
            </div>
            <button className="button button-dark" onClick={add} disabled={!!previewProduct}>
              <ShoppingBag size={18} />
              {requiresChoice&&!variant ? hasColors?"Select color":"Select option" : "Add to bag"}
            </button>
          </div>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}

        </div>
      </div>
      <ProductInformation product={product} categoryName={(previewCategories ?? state.categories ?? originalCategories).find(category=>category.id===product.category)?.name} />
      {!previewProduct && <section className="related-products">
        <SectionHeading
          label="KEEP EXPLORING"
          title="More for your game."
          href={`/categories/${product.category}`}
          linkText="View all"
        />
        <ProductGrid
          products={state.products
            .filter(
              (item) =>
                item.status === "active" &&
                item.category === product.category &&
                item.slug !== slug,
            )
            .slice(0, 4)}
        />
      </section>}
    </>
  );
}
