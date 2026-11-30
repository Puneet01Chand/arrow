"use client";
import Link from "next/link";
import { startTransition, useEffect, useState, ViewTransition, type FormEvent } from "react";
import { brand } from "@/data/brand";
import { useLocalStore } from "@/components/local/local-store";
import { cartError, orderTotals } from "@/lib/local-commerce";
import { deliveryFee } from "@/lib/checkout-details";
import { productVariantImage } from "@/lib/product-editor";
import AddToCart from "@/frontend/ui/AddToCart.jsx";
import { useStoreCart } from "./use-store-cart";
import { PlateImage } from "./plate-image";
import { packOf, shortName } from "./catalogue";
import { rupee } from "./variant-picker";
import { CartPageSkeleton } from "./skeletons";
import { cartCatalogue } from "./use-catalogue";

const keyOf = (item: { slug: string; variantId: string }) => `${item.slug}|${item.variantId}`;

// /cart: the lines on the left, and the summary, coupon and Checkout on the
// right. A removed line is hidden inside a transition first, so React's
// <ViewTransition> can play its exit, then taken out of the cart. (The cart is
// an external store, and its own updates never run as transitions.)
export function CartPage() {
  const { state: store, ready, today, applyCoupon, removeCoupon } = useLocalStore();
  const state = { ...store, products: cartCatalogue(store.products) };
  const cart = useStoreCart();
  const [leaving, setLeaving] = useState<string[]>([]);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const inCart = (key: string) => state.cart.some((item) => keyOf(item) === key);
  // A hidden line that has left the cart is done; forget it so a later add shows again.
  if (leaving.some((key) => !inCart(key))) setLeaving(leaving.filter(inCart));

  useEffect(() => {
    for (const key of leaving) {
      const [slug, variantId] = key.split("|");
      cart.setQty(slug, variantId, 0);
    }
  }, [leaving, cart]);

  if (!ready) return <CartPageSkeleton />;

  const items = state.cart.filter((item) => !leaving.includes(keyOf(item)));
  const totals = orderTotals(state, today);
  const shipping = deliveryFee(totals.total);
  const total = Math.round((totals.total + shipping) * 100) / 100;
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  const invalid = items.some((item) => !!cartError(item, state.products));
  const short = Math.max(0, brand.freeShippingFrom - totals.total);

  function remove(key: string) {
    setError("");
    startTransition(() => setLeaving((current) => [...current, key]));
  }
  function change(slug: string, variantId: string, quantity: number) {
    if (quantity <= 0) return remove(`${slug}|${variantId}`);
    const result = cart.setQty(slug, variantId, quantity);
    setError(result?.error ?? "");
  }
  async function apply(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage("");
    const result = await applyCoupon(code);
    setBusy(false);
    setError(result.error);
    if (!result.error) {
      setMessage(`${code.trim().toUpperCase()} applied.`);
      setCode("");
    }
  }
  async function dropCoupon() {
    if (busy) return;
    setBusy(true);
    const result = await removeCoupon();
    setBusy(false);
    setError(result.error);
    setMessage(result.error ? "" : "Coupon removed.");
  }

  if (!items.length)
    return (
      <div className="court bag">
        <div className="wrap bag__top">
          <div className="bag__head" data-enter>
            <p className="eyebrow">YOUR CART</p>
            <h1 className="bag__title">Your cart is empty.</h1>
          </div>
          <div className="empty bag__empty">
            <p className="empty__title">Nothing in it yet.</p>
            <p>Pick a range and a speed in the shop. Anything you add shows up here and in the cart drawer.</p>
            <Link className="btn btn--primary" href="/products">
              Browse the shop
            </Link>
          </div>
        </div>
      </div>
    );

  return (
    <div className="court bag">
      <div className="wrap bag__top">
        <div className="bag__head" data-enter>
          <p className="eyebrow">YOUR CART</p>
          <h1 className="bag__title">
            Your cart <span className="bag__count">{count} {count === 1 ? "item" : "items"}</span>
          </h1>
        </div>
        <div className="bag__grid">
          <section aria-label="Items in your cart">
            <ViewTransition default="none">
              <ul className="bag__lines">
                {items.map((item) => {
                  const key = keyOf(item);
                  const product = state.products.find((entry) => entry.slug === item.slug);
                  const variant = product?.variants.find((entry) => entry.id === item.variantId);
                  const issue = cartError(item, state.products);
                  const name = product ? shortName(product.name) : "Unavailable product";
                  const detail = [product && product.variants.length > 1 ? variant?.label : "", product ? packOf(product.name) : ""].filter(Boolean).join(" · ");
                  return (
                    <ViewTransition key={key} exit="bag-out" update="bag-move" default="none">
                      <li className={`bag-line ${issue ? "is-invalid" : ""}`}>
                        <Link className="bag-line__media" href={`/products/${item.slug}`} tabIndex={-1} aria-hidden="true">
                          {product && <PlateImage src={productVariantImage(product, item.variantId)} alt="" sizes="140px" />}
                        </Link>
                        <div className="bag-line__body">
                          <div className="bag-line__text">
                            <h2 className="bag-line__name">
                              {product ? <Link href={`/products/${product.slug}`}>{name}</Link> : name}
                            </h2>
                            {detail && <p className="bag-line__meta">{detail}</p>}
                            {product && <p className="bag-line__unit">{rupee(product.price)} each</p>}
                          </div>
                          <p className="bag-line__total">{rupee((product?.price ?? 0) * item.quantity)}</p>
                          <div className="bag-line__actions">
                            {issue ? (
                              <p className="bag-line__issue" role="alert">
                                {issue}
                              </p>
                            ) : (
                              <AddToCart quantity={item.quantity} max={99} name={name} onAdd={undefined} onQuantityChange={(next: number) => change(item.slug, item.variantId, next)} />
                            )}
                            <button type="button" className="bag-line__remove" onClick={() => remove(key)}>
                              Remove<span className="sr-only"> {name}</span>
                            </button>
                          </div>
                        </div>
                      </li>
                    </ViewTransition>
                  );
                })}
              </ul>
            </ViewTransition>
            <Link className="link bag__back" href="/products">
              Keep shopping
            </Link>
          </section>

          <aside className="sum glass" aria-labelledby="sum-title">
            <h2 id="sum-title" className="sum__title">
              Summary
            </h2>
            <p className="sum__free">
              {short > 0 ? (
                <>
                  <strong>{rupee(short)}</strong> more for free delivery
                </>
              ) : (
                <>
                  <strong>Free delivery</strong> on this order
                </>
              )}
            </p>
            <dl className="sum__rows">
              <div>
                <dt>Subtotal</dt>
                <dd>{rupee(totals.subtotal)}</dd>
              </div>
              {totals.discount > 0 && (
                <div>
                  <dt>Discount{state.couponCode ? ` (${state.couponCode})` : ""}</dt>
                  <dd>−{rupee(totals.discount)}</dd>
                </div>
              )}
              <div>
                <dt>Delivery</dt>
                <dd>{shipping === 0 ? "Free" : rupee(shipping)}</dd>
              </div>
              <div className="sum__total">
                <dt>Total</dt>
                <dd>{rupee(total)}</dd>
              </div>
            </dl>
            <p className="sum__note">Prices include taxes. Delivery is worked out after discounts.</p>

            {state.couponCode ? (
              <div className="coupon__applied">
                <span className="tag tag--volt">{state.couponCode}</span>
                <button type="button" className="link" disabled={busy} onClick={() => void dropCoupon()}>
                  Remove coupon
                </button>
              </div>
            ) : (
              <form className="coupon" onSubmit={apply}>
                <label className="cfield">
                  <span>Coupon code</span>
                  <span className="coupon__row">
                    <input value={code} maxLength={30} onChange={(event) => setCode(event.target.value)} placeholder="RALLY10" autoComplete="off" required />
                    <button type="submit" className="btn btn--ghost btn--sm" disabled={busy}>
                      {busy ? "Applying…" : "Apply"}
                    </button>
                  </span>
                </label>
              </form>
            )}
            {totals.couponError && (
              <p className="cfield__error" role="alert">
                {totals.couponError} Remove or replace it to continue.
              </p>
            )}
            {(error || cart.error) && (
              <p className="cfield__error" role="alert">
                {error || cart.error}
              </p>
            )}
            {message && (
              <p className="sum__ok" role="status">
                {message}
              </p>
            )}
            {invalid || totals.couponError ? (
              <p className="sum__note">Sort out the items marked in your cart to check out.</p>
            ) : (
              <Link className="btn btn--primary btn--block sum__go" href="/checkout">
                Checkout <span className="m-arrow" aria-hidden="true">→</span>
              </Link>
            )}
            <p className="sum__pay">Pay by UPI, card, net banking or wallet through Razorpay.</p>
          </aside>
        </div>
      </div>
    </div>
  );
}
