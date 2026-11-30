"use client";
import Link from "next/link";
import { useState, ViewTransition } from "react";
import { PlateImage } from "./plate-image";
import { productDisplayImage, selectedProductVariant } from "@/lib/product-editor";
import { useStoreCart } from "./use-store-cart";
import AddToCart from "@/frontend/ui/AddToCart.jsx";
import type { ManagedCategory, Product } from "@/types/product";
import { isSaleProduct, pickerKind, productTransitionName, saleDiscount, shortName, speedOf, variantSummary } from "./catalogue";
import { Price, VariantPicker } from "./variant-picker";

// A product on a listing: the real photograph, its name and price, and the
// speed or colour choice and Add button right on the tile, so a known tube can
// go in the cart without opening the product page.
export function ProductTile({
  product,
  categories,
  priority = false,
  speed,
}: {
  product: Product;
  categories: ManagedCategory[];
  priority?: boolean;
  /** A speed picked elsewhere (the home speed guide); preselects that variant until the shopper chooses. */
  speed?: string | null;
}) {
  const cart = useStoreCart();
  const [choice, setChoice] = useState("");
  const [needChoice, setNeedChoice] = useState(false);
  const preferred = speed ? product.variants.find((item) => speedOf(item) === speed)?.id : undefined;
  const variant = selectedProductVariant(product, choice || preferred || "");
  const href = `/products/${product.slug}`;
  const kind = pickerKind(product);
  const photo = productDisplayImage(variant?.image || product.image, product.category);
  const category = categories.find((item) => item.id === product.category)?.name ?? "";
  const name = shortName(product.name);
  const quantity = variant ? cart.qtyOf(product.slug, variant.id) : 0;
  const label = `${name}${variant && kind !== "none" ? `, ${variant.label}` : ""}`;

  return (
    <article className="tile" aria-labelledby={`tile-${product.slug}`}>
      <Link href={href} className="tile__media" tabIndex={-1} aria-hidden="true">
        <ViewTransition name={productTransitionName(product.slug)} share="morph" default="none">
          <span className="tile__frame">
            <PlateImage
              key={photo}
              src={photo}
              alt=""
              sizes="(max-width: 760px) 92vw, (max-width: 1100px) 46vw, 30vw"
              eager={priority}
            />
          </span>
        </ViewTransition>
        {(product.tag || isSaleProduct(product)) && (
          <span className="tile__tags">
            {isSaleProduct(product) && <span className="tag tag--volt">−{saleDiscount(product)}%</span>}
            {product.tag && <span className="tag">{product.tag}</span>}
          </span>
        )}
      </Link>
      <div className="tile__body">
        <p className="tile__kind">{category}</p>
        <h3 id={`tile-${product.slug}`} className="tile__name">
          <Link href={href}>{name}</Link>
        </h3>
        {kind === "none" && variantSummary(product) && <p className="tile__summary">{variantSummary(product)}</p>}
        {kind !== "none" && (
          <VariantPicker
            product={product}
            value={variant?.id ?? ""}
            name={`tile-${product.slug}`}
            size="compact"
            invalid={needChoice && !variant}
            onChange={(id) => {
              setChoice(id);
              setNeedChoice(false);
            }}
          />
        )}
        <div className="tile__buy">
          <Price product={product} />
          <AddToCart
            quantity={quantity}
            max={99}
            name={label}
            label="Add"
            wide
            onQuantityChange={(next: number) => {
              if (!variant) {
                setNeedChoice(true);
                return;
              }
              cart.setQty(product.slug, variant.id, next);
            }}
            onAdd={(element: HTMLElement) => {
              if (variant) cart.fly(element);
            }}
          />
        </div>
        {needChoice && !variant && (
          <p className="tile__hint" role="alert">
            Pick a {kind === "speed" ? "speed" : kind === "colour" ? "colour" : "option"} first.
          </p>
        )}
      </div>
    </article>
  );
}
