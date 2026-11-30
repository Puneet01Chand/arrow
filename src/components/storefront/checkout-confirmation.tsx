'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Check, Download, LockKeyhole } from 'lucide-react';
import { useLocalStore } from '@/components/local/local-store';
import { AssetImage } from '@/components/shared/asset-image';
import { formatPrice } from '@/lib/utils';
import { productVariantImage } from '@/lib/product-editor';
import { displayPhone } from '@/lib/phone-country';
import { useCatalogue } from '@/components/court/use-catalogue';
import { ProductTile } from '@/components/court/product-tile';
import { shortName } from '@/components/court/catalogue';
import type { DemoOrder } from '@/types/local-store';

// Shown once Razorpay has captured the payment and the cart is settled: the
// order number, what was bought, the receipt and what happens next.
export function CheckoutConfirmation({ order }: { order: DemoOrder }) {
  const { state } = useLocalStore();
  const { products, categories } = useCatalogue();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [order.id]);
  const purchased = new Set(order.payment?.items.map((item) => item.slug) ?? []);
  const more = products.filter((product) => !purchased.has(product.slug)).slice(0, 3);
  const address = order.checkoutDetails;
  const email = order.customerAccount?.email;
  const receipt = `/api/customer/orders/receipt?order=${encodeURIComponent(order.id)}`;

  return (
    <div className="court done">
      <div className="wrap done__top">
        <section className="done__hero" aria-labelledby="done-title" data-enter>
          <span className="done__check" aria-hidden="true">
            <Check size={26} strokeWidth={2.6} />
          </span>
          <p className="eyebrow">ORDER CONFIRMED</p>
          <h1 id="done-title" className="done__title" ref={heading} tabIndex={-1}>
            Thank you, {address?.firstName ?? 'player'}.
          </h1>
          <p className="done__lede">Your payment went through and your order is in. {email ? <>A confirmation is on its way to <strong>{email}</strong>.</> : null}</p>
          <dl className="done__ref">
            <div>
              <dt>Order number</dt>
              <dd>{order.id}</dd>
            </div>
            <div>
              <dt>Paid</dt>
              <dd>{formatPrice(order.total)}</dd>
            </div>
            <div>
              <dt>Payment</dt>
              <dd className="done__verified">
                <Check size={15} aria-hidden="true" /> Confirmed by Razorpay
              </dd>
            </div>
          </dl>
          <div className="done__actions">
            <a className="btn btn--primary" href={receipt} download={`Receipt-${order.id}.pdf`}>
              <Download size={17} aria-hidden="true" /> Download receipt
            </a>
            <Link className="btn btn--ghost" href="/account">
              See my orders
            </Link>
          </div>
        </section>

        <div className="done__grid">
          <section className="done__panel" aria-labelledby="done-items">
            <h2 id="done-items" className="done__h2">
              What you ordered
            </h2>
            <ul className="done__lines">
              {order.lines.map((line, index) => {
                const item = order.payment?.items[index];
                const product = state.products.find((entry) => entry.slug === item?.slug);
                return (
                  <li className="sum-item" key={`${line.name}:${line.variant}:${index}`}>
                    <span className="sum-item__media">
                      {product && <AssetImage src={productVariantImage(product, item?.variantId ?? '')} alt="" sizes="64px" />}
                      <span className="sum-item__qty" aria-hidden="true">
                        {line.quantity}
                      </span>
                    </span>
                    <span className="sum-item__text">
                      <span className="sum-item__name">{shortName(line.name)}</span>
                      <span className="sum-item__meta">
                        {line.variant} · {line.quantity} × {formatPrice(line.unitPrice)}
                      </span>
                    </span>
                    <span className="sum-item__price">{formatPrice(line.quantity * line.unitPrice)}</span>
                  </li>
                );
              })}
            </ul>
            <dl className="sum__rows">
              <div>
                <dt>Subtotal</dt>
                <dd>{formatPrice(order.subtotal)}</dd>
              </div>
              {order.discount > 0 && (
                <div>
                  <dt>Discount{order.coupon ? ` (${order.coupon})` : ''}</dt>
                  <dd>−{formatPrice(order.discount)}</dd>
                </div>
              )}
              <div>
                <dt>Delivery</dt>
                <dd>{order.deliveryFee ? formatPrice(order.deliveryFee) : 'Free'}</dd>
              </div>
              <div className="sum__total">
                <dt>Total paid</dt>
                <dd>{formatPrice(order.total)}</dd>
              </div>
            </dl>
          </section>

          <div className="done__side">
            <section className="done__panel" aria-labelledby="done-next">
              <h2 id="done-next" className="done__h2">
                What happens next
              </h2>
              <ol className="next">
                <li>
                  <strong>We pack your order.</strong>
                  <span>Our team gets it ready and confirms the dispatch date.</span>
                </li>
                <li>
                  <strong>You get a dispatch email.</strong>
                  <span>It has the courier and the tracking number{email ? `, sent to ${email}` : ''}.</span>
                </li>
                <li>
                  <strong>Follow it in My orders.</strong>
                  <span>
                    Your orders, receipts and saved addresses are on <Link className="link" href="/account">your account page</Link>.
                  </span>
                </li>
              </ol>
            </section>
            {address && (
              <section className="done__panel" aria-labelledby="done-address">
                <h2 id="done-address" className="done__h2">
                  Delivering to
                </h2>
                <address className="co-address">
                  <strong>
                    {address.firstName} {address.lastName}
                  </strong>
                  <span>{address.address}</span>
                  <span>
                    {address.city}, {address.region} {address.postalCode}, {address.country}
                  </span>
                  <span>{displayPhone(address.phone)}</span>
                </address>
              </section>
            )}
          </div>
        </div>

        {more.length > 0 && (
          <section className="related" aria-labelledby="done-more">
            <div className="related__head">
              <div>
                <p className="eyebrow">FOR NEXT TIME</p>
                <h2 id="done-more" className="h2 h2--sm">
                  More from the shop
                </h2>
              </div>
              <Link className="btn btn--ghost" href="/products">
                Shop everything
              </Link>
            </div>
            <ul className="tiles">
              {more.map((product) => (
                <li key={product.slug}>
                  <ProductTile product={product} categories={categories} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}

export function CheckoutPaymentProgress() {
  const [slow, setSlow] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
    const timer = setTimeout(() => setSlow(true), 8000);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div className="court done">
      <div className="wrap done__top">
        <section className="done__hero done__hero--wait" aria-busy="true" aria-labelledby="wait-title">
          <span className="done__check done__check--wait" aria-hidden="true">
            <LockKeyhole size={22} />
          </span>
          <p className="eyebrow">CHECKING YOUR PAYMENT</p>
          <h1 id="wait-title" className="done__title" ref={heading} tabIndex={-1}>
            Finishing your order…
          </h1>
          <p className="done__lede" role="status" aria-live="polite">
            {slow ? 'Your bank is taking a little longer. Keep this page open. There is no need to pay again.' : 'We are confirming the payment with Razorpay and getting your order ready.'}
          </p>
          <p className="co__muted">Your confirmation appears here by itself.</p>
        </section>
      </div>
    </div>
  );
}
