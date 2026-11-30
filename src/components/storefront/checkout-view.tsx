'use client';
import { displayPhone } from '@/lib/phone-country';
import { brand } from '@/data/brand';
import { useEffect, useState, useRef, type FormEvent } from 'react';
import Link from 'next/link';
import { Check, LockKeyhole, Truck } from 'lucide-react';
import { useLocalStore } from '@/components/local/local-store';
import { AssetImage } from '@/components/shared/asset-image';
import { cartError, orderTotals, isSale } from '@/lib/local-commerce';
import { deliveryFee } from '@/lib/checkout-details';
import { formatPrice } from '@/lib/utils';
import { productVariantImage } from '@/lib/product-editor';
import { packOf, shortName } from '@/components/court/catalogue';
import { CartPageSkeleton } from '@/components/court/skeletons';
import { cartCatalogue } from '@/components/court/use-catalogue';
import type { CheckoutDetails } from '@/types/local-store';
import { useCustomerAuth } from './use-customer-auth';
import { GoogleSignIn } from './google-sign-in';
import { useRazorpayPayment } from './use-razorpay-payment';
import { CheckoutAddresses } from './checkout-addresses';
import { CheckoutConfirmation, CheckoutPaymentProgress } from './checkout-confirmation';

const STEPS = ['Sign in', 'Address', 'Review and pay'] as const;

// /checkout in three steps: sign in with Google, choose or add a delivery
// address, then review and pay through Razorpay. The payment hook, the address
// book and every API call are unchanged; only the layout is new.
export function CheckoutView() {
  const { state: store, ready, today, applyCoupon, removeCoupon } = useLocalStore();
  const state = { ...store, products: cartCatalogue(store.products) };
  const auth = useCustomerAuth(true);
  const [step, setStep] = useState<number | null>(null);
  const [details, setDetails] = useState<{ uid: string; data: CheckoutDetails } | null>(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const totals = orderTotals(state, today);
  const shipping = deliveryFee(totals.total);
  const total = Math.round((totals.total + shipping) * 100) / 100;
  const count = state.cart.reduce((sum, item) => sum + item.quantity, 0);
  const invalid = state.cart.map((item) => cartError(item, state.products)).find(Boolean);
  const payment = useRazorpayPayment(auth.customer, JSON.stringify({ cart: state.cart, coupon: state.couponCode }), auth.expire);
  const currentDetails = details?.uid === auth.customer?.uid ? details?.data : payment.order?.checkoutDetails;
  const receipt = payment.paid;
  const paymentBusy = busy || payment.busy || payment.recovering;
  // 1 sign in, 2 address, 3 review and pay. A recovered payment attempt opens on review.
  const stage = !auth.customer ? 1 : currentDetails ? (step ?? (payment.order ? 3 : 2)) : 2;
  const paymentStatus = payment.order?.payment?.status;
  function go(next: number) {
    moved.current = true;
    setStep(next);
    setError('');
  }
  // After a step change, keyboard and screen reader focus moves to the open step.
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    heading.current?.focus();
  }, [stage]);
  async function promo(event: FormEvent) {
    event.preventDefault();
    if (paymentBusy) return;
    setBusy(true);
    setError('');
    setMessage('');
    const result = await applyCoupon(code);
    setBusy(false);
    setError(result.error);
    if (!result.error) {
      setMessage('Coupon applied.');
      setCode('');
    }
  }
  async function dropCoupon() {
    setBusy(true);
    const result = await removeCoupon();
    setBusy(false);
    setError(result.error);
    setMessage(result.error ? '' : 'Coupon removed.');
  }
  async function finish() {
    if (paymentBusy || auth.busy) return;
    if (!auth.customer || !currentDetails) {
      go(2);
      setError('Sign in and add your delivery address to continue.');
      return;
    }
    if (invalid || totals.couponError) {
      setError(invalid || totals.couponError);
      return;
    }
    // Keep recovered delivery details visible while a fresh attempt clears its old order.
    setDetails({ uid: auth.customer.uid, data: currentDetails });
    setError('');
    await payment.pay(currentDetails);
  }

  if (!ready) return <CartPageSkeleton label="Loading checkout" />;
  if (payment.verifying) return <CheckoutPaymentProgress />;
  if (receipt) return <CheckoutConfirmation order={receipt} />;
  if (!state.cart.length && payment.recovering)
    return (
      <div className="court co">
        <div className="wrap co__top co__notice" role="status">
          <p className="eyebrow">CHECKOUT</p>
          <h1 className="co__title">Checking your order.</h1>
          <p className="co__lede">One moment while we look up your last payment.</p>
        </div>
      </div>
    );
  if (!state.cart.length)
    return (
      <div className="court co">
        <div className="wrap co__top co__notice">
          <p className="eyebrow">CHECKOUT</p>
          <h1 className="co__title">Your cart is empty.</h1>
          <p className="co__lede">Add a tube or a grip from the shop, then come back here to pay.</p>
          <Link className="btn btn--primary" href="/products">
            Browse the shop
          </Link>
        </div>
      </div>
    );

  return (
    <div className="court co">
      <div className="wrap co__top">
        <header className="co__head" data-enter>
          <p className="eyebrow co__secure">
            <LockKeyhole size={14} aria-hidden="true" /> SECURE CHECKOUT
          </p>
          <h1 className="co__title">Checkout</h1>
          <ol className="steps" aria-label="Checkout steps">
            {STEPS.map((label, index) => {
              const number = index + 1;
              const done = stage > number;
              return (
                <li key={label} className={`steps__item ${done ? 'is-done' : ''} ${stage === number ? 'is-current' : ''}`} aria-current={stage === number ? 'step' : undefined}>
                  <span className="steps__dot" aria-hidden="true">
                    {done ? <Check size={14} strokeWidth={2.5} /> : number}
                  </span>
                  <span className="steps__label">
                    {label}
                    {done && <span className="sr-only"> (done)</span>}
                  </span>
                </li>
              );
            })}
          </ol>
        </header>

        <div className="co__grid">
          <div className="co__main">
            {payment.recovering && (
              <p className="co__muted" role="status">
                Checking your last payment…
              </p>
            )}

            <section className={`co-step ${stage === 1 ? 'is-open' : 'is-done'}`} aria-labelledby="co-step-1">
              <div className="co-step__head">
                <span className="co-step__num" aria-hidden="true">01</span>
                <h2 id="co-step-1" className="co-step__title" ref={stage === 1 ? heading : undefined} tabIndex={-1}>
                  Sign in
                </h2>
              </div>
              <div className="co-step__body">
                <GoogleSignIn
                  auth={auth}
                  disabled={paymentBusy}
                  onSignOut={() => {
                    if (paymentBusy) return;
                    void auth.signOut();
                    setDetails(null);
                    setStep(null);
                  }}
                />
              </div>
            </section>

            <section className={`co-step ${stage === 2 ? 'is-open' : stage > 2 ? 'is-done' : 'is-later'}`} aria-labelledby="co-step-2">
              <div className="co-step__head">
                <span className="co-step__num" aria-hidden="true">02</span>
                <h2 id="co-step-2" className="co-step__title" ref={stage === 2 ? heading : undefined} tabIndex={-1}>
                  Delivery address
                </h2>
                {stage > 2 && (
                  <button type="button" className="link co-step__edit" onClick={() => go(2)} disabled={paymentBusy}>
                    Change<span className="sr-only"> delivery address</span>
                  </button>
                )}
              </div>
              <div className="co-step__body">
                {stage === 1 && <p className="co__muted">Sign in first. Your saved addresses appear here.</p>}
                {stage === 2 && auth.customer && (
                  <CheckoutAddresses
                    key={auth.customer.uid}
                    customer={auth.customer}
                    initial={currentDetails}
                    disabled={paymentBusy || auth.busy || auth.loading}
                    onContinue={(value) => {
                      if (auth.customer) {
                        setDetails({ uid: auth.customer.uid, data: value });
                        go(3);
                      }
                    }}
                  />
                )}
                {stage > 2 && currentDetails && (
                  <address className="co-address">
                    <strong>
                      {currentDetails.firstName} {currentDetails.lastName}
                    </strong>
                    <span>
                      {currentDetails.address}, {currentDetails.city}, {currentDetails.region} {currentDetails.postalCode}
                    </span>
                    <span>
                      {auth.customer?.email} · {displayPhone(currentDetails.phone)}
                    </span>
                  </address>
                )}
              </div>
            </section>

            <section className={`co-step ${stage === 3 ? 'is-open' : 'is-later'}`} aria-labelledby="co-step-3">
              <div className="co-step__head">
                <span className="co-step__num" aria-hidden="true">03</span>
                <h2 id="co-step-3" className="co-step__title" ref={stage === 3 ? heading : undefined} tabIndex={-1}>
                  Review and pay
                </h2>
              </div>
              <div className="co-step__body">
                {stage < 3 ? (
                  <p className="co__muted">Check your order and pay securely with Razorpay.</p>
                ) : (
                  <>
                    <div className="co-delivery">
                      <Truck size={22} aria-hidden="true" />
                      <span>
                        <strong>Standard delivery</strong>
                        <small>Anywhere in India. We confirm the dispatch date by email.</small>
                      </span>
                      <strong>{shipping === 0 ? 'Free' : formatPrice(shipping)}</strong>
                    </div>
                    <p className="co__muted">
                      ₹{brand.deliveryCharge} delivery below ₹{brand.freeShippingFrom.toLocaleString('en-IN')}. Free on orders of ₹{brand.freeShippingFrom.toLocaleString('en-IN')} or more after discounts.
                    </p>
                    <button
                      type="button"
                      className="btn btn--primary btn--block co__pay"
                      disabled={paymentBusy || auth.busy || !!invalid || !!totals.couponError || paymentStatus === 'authorized' || paymentStatus === 'captured'}
                      onClick={() => void finish()}
                    >
                      {payment.stage || 'Continue to payment'}
                    </button>
                    <p className="co__muted co__pay-note">
                      <LockKeyhole size={13} aria-hidden="true" /> You pay {formatPrice(total)} on Razorpay by UPI, card, net banking or wallet.
                    </p>
                    {payment.order && (
                      <div className="co-status" role="status">
                        <p>
                          <strong>Order {payment.order.id}</strong>{' '}
                          {paymentStatus === 'cancelled'
                            ? 'Payment cancelled. Your cart is saved.'
                            : paymentStatus === 'failed'
                              ? 'Payment failed. Your cart is saved.'
                              : paymentStatus === 'authorized'
                                ? 'Payment authorised and waiting to be captured. It is not confirmed yet.'
                                : payment.order.payment?.issue
                                  ? 'Payment captured, but the order needs a check. Contact us with this order number.'
                                  : 'Payment pending.'}
                        </p>
                        <button type="button" className="link" disabled={paymentBusy} onClick={() => void payment.checkStatus()}>
                          Check payment status
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            </section>
            {(error || payment.error) && (
              <p className="cfield__error co__error" role="alert">
                {error || payment.error}
              </p>
            )}
          </div>

          <aside className="sum glass co__sum" aria-labelledby="co-sum-title">
            <div className="sum__head">
              <h2 id="co-sum-title" className="sum__title">
                Your order <span className="sum__count">{count} {count === 1 ? 'item' : 'items'}</span>
              </h2>
              <Link href="/cart" className="link">
                Edit cart
              </Link>
            </div>
            <ul className="sum__items">
              {state.cart.map((item) => {
                const product = state.products.find((entry) => entry.slug === item.slug);
                const variant = product?.variants.find((entry) => entry.id === item.variantId);
                const name = product ? shortName(product.name) : 'Unavailable product';
                const detail = [product && product.variants.length > 1 ? variant?.label : '', product ? packOf(product.name) : ''].filter(Boolean).join(' · ');
                return (
                  <li className="sum-item" key={`${item.slug}:${item.variantId}`}>
                    <span className="sum-item__media">
                      {product && <AssetImage src={productVariantImage(product, item.variantId)} alt="" sizes="64px" />}
                      <span className="sum-item__qty" aria-hidden="true">
                        {item.quantity}
                      </span>
                    </span>
                    <span className="sum-item__text">
                      <span className="sum-item__name">{name}</span>
                      {detail && <span className="sum-item__meta">{detail}</span>}
                      <span className="sr-only">Quantity {item.quantity}</span>
                    </span>
                    <span className="sum-item__price">
                      {product && isSale(product) && (
                        <del>
                          <span className="sr-only">Was </span>
                          {formatPrice(product.compareAtPrice! * item.quantity)}
                        </del>
                      )}
                      {formatPrice((product?.price ?? 0) * item.quantity)}
                    </span>
                  </li>
                );
              })}
            </ul>
            {state.couponCode ? (
              <div className="coupon__applied">
                <span className="tag tag--volt">{state.couponCode}</span>
                <button type="button" className="link" disabled={paymentBusy} onClick={() => void dropCoupon()}>
                  Remove coupon
                </button>
              </div>
            ) : (
              <form className="coupon" onSubmit={promo}>
                <label className="cfield">
                  <span>Coupon code</span>
                  <span className="coupon__row">
                    <input value={code} onChange={(event) => setCode(event.target.value)} maxLength={30} placeholder="RALLY10" autoComplete="off" required />
                    <button type="submit" className="btn btn--ghost btn--sm" disabled={paymentBusy}>
                      {busy ? 'Applying…' : 'Apply'}
                    </button>
                  </span>
                </label>
              </form>
            )}
            {message && (
              <p className="sum__ok" role="status">
                {message}
              </p>
            )}
            {(invalid || totals.couponError) && (
              <p className="cfield__error" role="alert">
                {invalid || totals.couponError}
              </p>
            )}
            <dl className="sum__rows">
              <div>
                <dt>Subtotal</dt>
                <dd>{formatPrice(totals.subtotal)}</dd>
              </div>
              {totals.discount > 0 && (
                <div>
                  <dt>Discount</dt>
                  <dd>−{formatPrice(totals.discount)}</dd>
                </div>
              )}
              <div>
                <dt>Delivery</dt>
                <dd>{shipping === 0 ? 'Free' : formatPrice(shipping)}</dd>
              </div>
              <div className="sum__total">
                <dt>Total</dt>
                <dd>{formatPrice(total)}</dd>
              </div>
            </dl>
            <p className="sum__note">Prices include taxes. Delivery is worked out after discounts.</p>
          </aside>
        </div>
      </div>
    </div>
  );
}
