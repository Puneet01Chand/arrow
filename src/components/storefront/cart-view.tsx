"use client";
import { useState } from "react";
import Link from "next/link";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useLocalStore } from "@/components/local/local-store";
import { AssetImage } from "@/components/shared/asset-image";
import { orderTotals, cartError } from "@/lib/local-commerce";
import { formatPrice } from "@/lib/utils";
import { deliveryFee } from "@/lib/checkout-details";
import { productVariantImage } from "@/lib/product-editor";
import { ContentSkeleton } from "./content-skeleton";
import { useCustomerAuth } from "./use-customer-auth";
import "./checkout-auth.css";
export function CartView({ checkout = false }: { checkout?: boolean }) {
  const {
    state,
    ready,
    today,
    setQuantity,
    removeItem,
    applyCoupon,
    removeCoupon,
    placeOrder,
  } = useLocalStore();
  const customerAuth=useCustomerAuth(checkout);
  const [busy,setBusy]=useState(false);
  function remove(slug: string, variantId: string) {
    if(checkout&&busy)return;
    setError(removeItem(slug, variantId).error);
  }
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [receipt, setReceipt] = useState<{ id: string; total: number } | null>(
    null,
  );
  const totals = orderTotals(state, today);
  const invalid = state.cart.some((item) => !!cartError(item, state.products));
  if (!ready)
    return (
      <ContentSkeleton cart />
    );
  if (receipt)
    return (
      <div className="page-intro checkout-success" role="status">
        <p className="eyebrow">REQUEST SAVED</p>
        <h1>Your selection has been saved.</h1>
        <p>
          Reference <strong>{receipt.id}</strong> saved securely for{" "}
          {formatPrice(receipt.total)}. No money was charged, no payment
          information was collected, and nothing will be shipped.
        </p>
        <Link className="button button-dark" href="/products">
          Continue exploring
        </Link>

      </div>
    );
  if (!state.cart.length)
    return (
      <div className="page-intro empty-state">
        <h1>Your bag is waiting.</h1>
        <p>Discover court essentials for your next game.</p>
        <Link className="button button-dark" href="/products">
          Explore products
        </Link>
      </div>
    );
  async function apply(event: React.FormEvent) {
    event.preventDefault();
    if(busy)return;setBusy(true);
    const result = await applyCoupon(code);setBusy(false);
    setError(result.error);
    setMessage(result.error ? "" : "Coupon applied.");
  }
  async function finish() {
    if(busy||customerAuth.busy)return;
    setError("");
    if(!customerAuth.customer){setError("Sign in with Google to continue checkout.");return;}
    if (!confirmed) {
      setError("Please confirm that payment and delivery are unavailable.");
      return;
    }
    setBusy(true);const result = await placeOrder();setBusy(false);
    if (result.error) {setError(result.error);if(/sign in|session has expired/i.test(result.error))customerAuth.expire();}
    else if (result.id) setReceipt({ id: result.id, total: result.total ?? totals.total });
  }
  return (
    <>
      <div className="page-intro">

        <h1>{checkout ? "Checkout." : "Your shopping bag."}</h1>
        <p>
          {checkout
            ? "Review your selection. Online payment and delivery are not available yet."
            : "Your court essentials, all in one place."}
        </p>
      </div>
      <div className="cart-layout">
        <div>
          {state.cart.map((item) => {
            const product = state.products.find(
              (product) => product.slug === item.slug,
            );
            const variant = product?.variants.find(
              (variant) => variant.id === item.variantId,
            );
            const itemError = cartError(item, state.products);
            return (
              <article
                className="cart-line"
                key={`${item.slug}:${item.variantId}`}
              >
                <div className="cart-image">
                  {product && (
                    <AssetImage
                      src={productVariantImage(product,item.variantId)}
                      alt={product.name}
                      sizes="120px"
                    />
                  )}
                </div>
                <div className="cart-line-content">
                  <h2>
                    {product ? (
                      <Link href={`/products/${product.slug}`}>
                        {product.name}
                      </Link>
                    ) : (
                      "Unavailable product"
                    )}
                  </h2>
                  <p>
                    {variant?.label ?? "Unavailable variant"} ·{" "}
                    {product ? formatPrice(product.price) : ""} each
                  </p>
                  {checkout ? (
                    <p>Quantity: {item.quantity}</p>
                  ) : (
                    <div className="quantity-control">
                      <button
                        className="icon-button"
                        aria-label={`Decrease ${product?.name ?? "item"} quantity`}
                        disabled={item.quantity <= 1}
                        onClick={() => {
                          const result = setQuantity(
                            item.slug,
                            item.variantId,
                            item.quantity - 1,
                          );
                          setError(result.error);
                        }}
                      >
                        <Minus size={16} />
                      </button>
                      <span key={item.quantity} className="quantity-value" aria-label="Item quantity">{item.quantity}</span>
                      <button
                        className="icon-button"
                        aria-label={`Increase ${product?.name ?? "item"} quantity`}
                        disabled={
                          item.quantity >= 99 ||
                          !!itemError
                        }
                        onClick={() => {
                          const result = setQuantity(
                            item.slug,
                            item.variantId,
                            item.quantity + 1,
                          );
                          setError(result.error);
                        }}
                      >
                        <Plus size={16} />
                      </button>
                    </div>
                  )}
                  {itemError && (
                    <p className="form-error" role="alert">
                      {itemError}
                    </p>
                  )}
                </div>
                <div className="cart-line-end">
                  <strong>
                    {formatPrice((product?.price ?? 0) * item.quantity)}
                  </strong>
                  <button
                    className="icon-button"
                    aria-label={`Remove ${product?.name ?? "item"}`}
                    disabled={checkout&&busy}
                    onClick={() => remove(item.slug, item.variantId)}
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </article>
            );
          })}
          {checkout ? (
            <>
              <div className="demo-notice">
                <strong>Payment & delivery</strong>
                <p>
                  No payment will be taken and no items will be shipped.
                  Contact us for help placing an order.
                </p>
              </div>
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={confirmed}
                  onChange={(event) => setConfirmed(event.target.checked)}
                />
                I understand this saves my selection without payment or delivery.
              </label>
              <Link className="text-link" href="/cart">
                Back to bag
              </Link>
            </>
          ) : (
            <Link className="text-link" href="/products">
              Continue browsing
            </Link>
          )}
        </div>
        <aside className="cart-summary">
          <h2>Order summary</h2>
          {checkout && <section className="checkout-auth" aria-label="Customer sign-in" aria-busy={customerAuth.loading||customerAuth.busy}>
            {customerAuth.loading ? <p role="status">Checking your sign-in…</p> : customerAuth.customer ? <>
              <p className="eyebrow">SIGNED IN WITH GOOGLE</p>
              <strong>Welcome, {customerAuth.customer.name}</strong>
              <p className="checkout-auth-email">{customerAuth.customer.email}</p>
              <button type="button" className="text-button" disabled={busy||customerAuth.busy} onClick={()=>void customerAuth.signOut()}>Sign out</button>
            </> : <>
              <strong>Sign in to continue</strong>
              <p>Use your Google account to save your selection. Your bag stays with you.</p>
              <button type="button" className="button button-outline checkout-google-button" disabled={customerAuth.busy||busy} onClick={()=>void customerAuth.signIn()}>
                <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5h6.6c3.9-3.6 6.1-8.8 6.1-14.9Z"/><path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.6-5c-1.8 1.2-4.1 1.9-6.9 1.9-5.3 0-9.9-3.6-11.5-8.4H5.7v5.2A20.4 20.4 0 0 0 24 44Z"/><path fill="#FBBC05" d="M12.5 27.6a12 12 0 0 1 0-7.2v-5.2H5.7a20 20 0 0 0 0 17.6l6.8-5.2Z"/><path fill="#EA4335" d="M24 12c3 0 5.6 1 7.7 3l5.8-5.8A19.5 19.5 0 0 0 24 4 20.4 20.4 0 0 0 5.7 15.2l6.8 5.2C14.1 15.6 18.7 12 24 12Z"/></svg>
                {customerAuth.busy?'Signing in…':'Continue with Google'}
              </button>
            </>}
            {customerAuth.error && <p className="form-error" role="alert">{customerAuth.error}</p>}
          </section>}
          <dl>
            <div>
              <dt>Subtotal</dt>
              <dd key={totals.subtotal} className="quantity-value">{formatPrice(totals.subtotal)}</dd>
            </div>
            <div>
              <dt>Discount</dt>
              <dd>−{formatPrice(totals.discount)}</dd>
            </div>
            <div>
              <dt>Shipping</dt>
              <dd>{deliveryFee(totals.total)===0?"Free":formatPrice(deliveryFee(totals.total))}</dd>
            </div>
            <div className="summary-total">
              <dt>Total</dt>
              <dd>{formatPrice(totals.total+deliveryFee(totals.total))}</dd>
            </div>
          </dl>
          <form className="coupon-form" onSubmit={apply}>
            <label htmlFor="coupon-code">Coupon</label>
            <div>
              <input
                id="coupon-code"
                value={code}
                maxLength={30}
                onChange={(event) => setCode(event.target.value)}
                placeholder="RALLY10"
                required
              />
              <button className="button button-outline" type="submit" disabled={busy}>
                {busy ? "Saving…" : "Apply coupon"}
              </button>
            </div>
          </form>

          {state.couponCode && (
            <div className="applied-coupon">
              <span>{state.couponCode}</span>
              <button
                className="text-button"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);const result=await removeCoupon();setBusy(false);if(result.error){setError(result.error);return;}
                  setMessage("Coupon removed.");
                  setError("");
                }}
              >
                Remove coupon
              </button>
            </div>
          )}
          {totals.couponError && (
            <p className="form-error" role="alert">
              {totals.couponError} Remove or replace it to continue.
            </p>
          )}
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          {message && (
            <p role="status" className="form-success">
              {message}
            </p>
          )}
          {checkout ? (
            <button
              className="button button-dark checkout-action"
              disabled={busy || invalid || !!totals.couponError || customerAuth.loading || customerAuth.busy || !customerAuth.customer}
              onClick={finish}
            >
              {busy ? "Saving…" : "Save selection"}
            </button>
          ) : invalid || totals.couponError ? (
            <p className="form-error">
              Resolve the bag issues before checkout.
            </p>
          ) : (
            <Link
              className="button button-dark checkout-action"
              href="/checkout"
            >
              Continue to checkout
            </Link>
          )}
        </aside>
      </div>
    </>
  );
}
