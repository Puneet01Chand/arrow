"use client";
import type { Product } from "@/types/product";
import { hintOf, pickerKind, speedOf } from "./catalogue";

// One radio group for a product's variants, drawn by kind: speed numbers,
// colour swatches or plain options. "compact" sits on a listing tile, "full"
// on the product page.
export function VariantPicker({
  product,
  value,
  onChange,
  size = "full",
  invalid = false,
  name,
}: {
  product: Product;
  value: string;
  onChange: (id: string) => void;
  size?: "compact" | "full";
  invalid?: boolean;
  name: string;
}) {
  const kind = pickerKind(product);
  if (kind === "none") return null;
  const chosen = product.variants.find((variant) => variant.id === value);
  const legend =
    kind === "speed" ? "Speed" : kind === "colour" ? "Colour" : "Option";
  const status = chosen ? (kind === "speed" ? `${speedOf(chosen)}, ${hintOf(chosen) ?? ""}` : chosen.label) : size === "full" ? "choose one" : "";
  return (
    <fieldset className={`picker picker--${kind} picker--${size} ${invalid ? "is-invalid" : ""}`} aria-invalid={invalid || undefined}>
      <legend className="picker__legend">
        <span>{legend}</span>
        {status && <span className="picker__status">{status}</span>}
      </legend>
      <div className="picker__options">
        {product.variants.map((variant) => {
          const checked = variant.id === value;
          const speed = speedOf(variant);
          return (
            <label key={variant.id} className={`pick ${checked ? "is-on" : ""}`} title={kind === "colour" ? variant.label : undefined}>
              <input
                type="radio"
                className="sr-only"
                name={name}
                value={variant.id}
                checked={checked}
                onChange={() => onChange(variant.id)}
              />
              {kind === "colour" && <span className="sr-only">{variant.label}</span>}
              {kind === "speed" && (
                <>
                  <span className="pick__num">{speed}</span>
                  {size === "full" && <span className="pick__hint">{hintOf(variant)}</span>}
                </>
              )}
              {kind === "colour" && (
                <span
                  className={`pick__swatch ${variant.color ? "" : "pick__swatch--mixed"}`}
                  style={variant.color ? { backgroundColor: variant.color } : undefined}
                  aria-hidden="true"
                />
              )}
              {kind === "option" && <span className="pick__label">{variant.label}</span>}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export function Price({ product, size = "md" }: { product: Product; size?: "md" | "lg" }) {
  const sale = (product.compareAtPrice ?? 0) > product.price;
  return (
    <p className={`amount amount--${size}`}>
      <strong>{rupee(product.price)}</strong>
      {sale && (
        <del>
          <span className="sr-only">Was </span>
          {rupee(product.compareAtPrice!)}
        </del>
      )}
      <span className="amount__tax">incl. taxes</span>
    </p>
  );
}

export const rupee = (value: number) => `₹${value.toLocaleString("en-IN")}`;
