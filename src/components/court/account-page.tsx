"use client";
import Link from "next/link";
import { useEffect, useEffectEvent, useState } from "react";
import { Check, Download, Truck } from "lucide-react";
import { AssetImage } from "@/components/shared/asset-image";
import { GoogleSignIn } from "@/components/storefront/google-sign-in";
import { useCustomerAuth } from "@/components/storefront/use-customer-auth";
import { displayPhone } from "@/lib/phone-country";
import { formatPrice } from "@/lib/utils";
import { productVariantImage } from "@/lib/product-editor";
import type { CustomerOrder } from "@/lib/customer-orders";
import type { SavedAddress } from "@/lib/customer-addresses";
import { useCatalogue } from "./use-catalogue";
import { shortName } from "./catalogue";

const day = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });
const dayTime = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

async function request<T>(path: string, key: "orders" | "addresses", signal?: AbortSignal, body?: object): Promise<T[]> {
  const response = await fetch(path, {
    method: body ? "POST" : "GET",
    credentials: "same-origin",
    cache: "no-store",
    signal,
    ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !Array.isArray(data[key])) {
    const failure = new Error(data.error ?? "Something went wrong. Please retry.");
    (failure as Error & { status?: number }).status = response.status;
    throw failure;
  }
  return data[key];
}

type Loaded<T> = { uid: string; items: T[]; error: string };

// /account: a Google-signed-in customer's orders (with a status timeline and
// the receipt), and their saved delivery addresses. Signed out, it shows the
// sign-in prompt. Everything is read through the customer API routes, which
// only ever return the signed-in account's own records.
export function AccountPage() {
  const auth = useCustomerAuth(true);
  const { products } = useCatalogue();
  const [orders, setOrders] = useState<Loaded<CustomerOrder> | null>(null);
  const [book, setBook] = useState<Loaded<SavedAddress> | null>(null);
  const [retry, setRetry] = useState(0);
  const [busy, setBusy] = useState("");
  const uid = auth.customer?.uid;
  // Called from the effect when the server says the session has ended.
  const expire = useEffectEvent(() => auth.expire());

  useEffect(() => {
    if (!uid) return;
    const controller = new AbortController();
    const fail = (failure: unknown) => {
      if ((failure as { status?: number }).status === 401) expire();
      return failure instanceof Error ? failure.message : "Something went wrong. Please retry.";
    };
    request<CustomerOrder>("/api/customer/orders", "orders", controller.signal)
      .then((items) => setOrders({ uid, items, error: "" }))
      .catch((failure) => {
        if (!controller.signal.aborted) setOrders({ uid, items: [], error: fail(failure) });
      });
    request<SavedAddress>("/api/customer/addresses", "addresses", controller.signal)
      .then((items) => setBook({ uid, items, error: "" }))
      .catch((failure) => {
        if (!controller.signal.aborted) setBook({ uid, items: [], error: fail(failure) });
      });
    return () => controller.abort();
  }, [uid, retry]);

  async function removeAddress(id: string) {
    if (!uid || busy) return;
    setBusy(id);
    try {
      const items = await request<SavedAddress>("/api/customer/addresses", "addresses", undefined, { action: "delete", id });
      setBook({ uid, items, error: "" });
    } catch (failure) {
      setBook((current) => ({ uid, items: current?.items ?? [], error: failure instanceof Error ? failure.message : "The address could not be removed." }));
    } finally {
      setBusy("");
    }
  }

  const myOrders = orders?.uid === uid ? orders : null;
  const myBook = book?.uid === uid ? book : null;

  return (
    <div className="court acct">
      <div className="wrap acct__top">
        <header className="acct__head" data-enter>
          <p className="eyebrow">YOUR ACCOUNT</p>
          <h1 className="acct__title">{auth.customer ? "My orders" : "Sign in to see your orders"}</h1>
          {!auth.customer && !auth.loading && <p className="acct__lede">Use the Google account you checked out with. Your orders, receipts and saved addresses are here.</p>}
        </header>

        <div className="acct__who">
          <GoogleSignIn
            auth={auth}
            intro="We only use your Google account to sign you in and to match your orders."
            onSignOut={() => {
              void auth.signOut();
            }}
          />
        </div>

        {auth.customer && (
          <div className="acct__grid">
            <section aria-labelledby="acct-orders" className="acct__orders">
              <h2 id="acct-orders" className="sr-only">
                Orders
              </h2>
              {!myOrders ? (
                <div className="order-card order-card--skeleton loading-shimmer" role="status">
                  <span className="sr-only">Loading your orders</span>
                </div>
              ) : myOrders.error ? (
                <div className="empty" role="alert">
                  <p className="empty__title">We couldn’t load your orders.</p>
                  <p>{myOrders.error}</p>
                  <button type="button" className="btn btn--ghost" onClick={() => setRetry((value) => value + 1)}>
                    Try again
                  </button>
                </div>
              ) : myOrders.items.length === 0 ? (
                <div className="empty">
                  <p className="empty__title">No orders yet.</p>
                  <p>Orders you pay for with this Google account show up here, with their receipts.</p>
                  <Link className="btn btn--primary" href="/products">
                    Browse the shop
                  </Link>
                </div>
              ) : (
                <ul className="acct__list">
                  {myOrders.items.map((order) => (
                    <li key={order.id}>
                      <OrderCard order={order} image={(slug, variantId) => {
                        const product = products.find((entry) => entry.slug === slug);
                        return product ? productVariantImage(product, variantId ?? "") : "";
                      }} />
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <aside className="acct__side" aria-labelledby="acct-addresses">
              <h2 id="acct-addresses" className="acct__h2">
                Saved addresses
              </h2>
              {!myBook ? (
                <p className="co__muted" role="status">
                  Loading your addresses…
                </p>
              ) : (
                <>
                  {myBook.items.length === 0 && !myBook.error && <p className="co__muted">You have no saved addresses. You can save one at checkout.</p>}
                  <ul className="acct__book">
                    {myBook.items.map(({ id, details }) => (
                      <li key={id} className="book-card">
                        <address className="book-card__text">
                          <strong>
                            {details.firstName} {details.lastName}
                          </strong>
                          <span>{details.address}</span>
                          <span>
                            {details.city}, {details.region} {details.postalCode}
                          </span>
                          <span>{displayPhone(details.phone)}</span>
                        </address>
                        <div className="book-card__actions">
                          <button type="button" className="tool-btn book-card__icon" disabled={!!busy} onClick={() => void removeAddress(id)}>
                            {busy === id ? "Removing…" : "Remove"}
                            <span className="sr-only"> the address at {details.address}</span>
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                  {myBook.error && (
                    <p className="cfield__error" role="alert">
                      {myBook.error}
                    </p>
                  )}
                </>
              )}
              <p className="acct__help">
                Questions about an order? Write to us from the <Link className="link" href="/contact">contact page</Link> with your order number.
              </p>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}

function OrderCard({ order, image }: { order: CustomerOrder; image: (slug?: string, variantId?: string) => string }) {
  const count = order.lines.reduce((sum, line) => sum + line.quantity, 0);
  const cancelled = order.status === "Cancelled";
  const state = cancelled ? "Cancelled" : order.status === "Delivered" ? "Delivered" : order.status === "Shipped" ? "On its way" : order.payment === "Paid" ? "Being packed" : order.payment;
  return (
    <article className="order-card" aria-labelledby={`order-${order.id}`}>
      <header className="order-card__head">
        <div>
          <p className="order-card__date">
            <time dateTime={order.createdAt}>{day.format(new Date(order.createdAt))}</time>
          </p>
          <h3 id={`order-${order.id}`} className="order-card__id">
            Order {order.id}
          </h3>
        </div>
        <span className={`order-card__state ${cancelled ? "is-cancelled" : order.status === "Delivered" ? "is-done" : ""}`}>{state}</span>
      </header>

      <ul className="order-card__lines">
        {order.lines.map((line, index) => {
          const src = image(line.slug, line.variantId);
          return (
            <li key={`${line.name}:${line.variant}:${index}`} className="sum-item">
              <span className="sum-item__media">
                {src && <AssetImage src={src} alt="" sizes="64px" />}
                <span className="sum-item__qty" aria-hidden="true">
                  {line.quantity}
                </span>
              </span>
              <span className="sum-item__text">
                <span className="sum-item__name">
                  {line.slug ? <Link href={`/products/${line.slug}`}>{shortName(line.name)}</Link> : shortName(line.name)}
                </span>
                <span className="sum-item__meta">
                  {line.variant} · {line.quantity} × {formatPrice(line.unitPrice)}
                </span>
              </span>
              <span className="sum-item__price">{formatPrice(line.quantity * line.unitPrice)}</span>
            </li>
          );
        })}
      </ul>

      <ol className="timeline" aria-label={`Status of order ${order.id}`}>
        {order.timeline.map((step) => (
          <li key={step.key} className={`timeline__step ${step.done ? "is-done" : ""} ${step.key === "cancelled" ? "is-cancelled" : ""}`}>
            <span className="timeline__dot" aria-hidden="true">
              {step.done && step.key !== "cancelled" && <Check size={12} strokeWidth={3} />}
            </span>
            <span className="timeline__label">
              {step.label}
              {!step.done && <span className="sr-only"> (not yet)</span>}
            </span>
            {step.at && <time className="timeline__at" dateTime={step.at}>{dayTime.format(new Date(step.at))}</time>}
          </li>
        ))}
      </ol>

      {order.tracking && (
        <p className="order-card__track">
          <Truck size={16} aria-hidden="true" /> {order.tracking.carrier} · tracking number <strong>{order.tracking.number}</strong>
        </p>
      )}
      {order.payment === "Needs review" && <p className="cfield__error">Your payment went through, but this order needs a check by our team. Write to us with the order number and we will sort it out.</p>}

      <footer className="order-card__foot">
        <p className="order-card__total">
          <span>
            {count} {count === 1 ? "item" : "items"} · {order.payment === "Paid" ? "Paid" : order.payment}
          </span>
          <strong>{formatPrice(order.total)}</strong>
        </p>
        {order.receipt ? (
          <a className="btn btn--ghost btn--sm" href={`/api/customer/orders/receipt?order=${encodeURIComponent(order.id)}`} download={`Receipt-${order.id}.pdf`}>
            <Download size={16} aria-hidden="true" /> Receipt
          </a>
        ) : (
          <span className="order-card__note">Receipt ready once payment is confirmed</span>
        )}
      </footer>
      {order.delivery && (
        <details className="order-card__more">
          <summary>Delivery details</summary>
          <address className="co-address">
            <strong>
              {order.delivery.firstName} {order.delivery.lastName}
            </strong>
            <span>
              {order.delivery.address}, {order.delivery.city}, {order.delivery.region} {order.delivery.postalCode}
            </span>
            <span>{displayPhone(order.delivery.phone)}</span>
          </address>
          <dl className="sum__rows">
            <div>
              <dt>Subtotal</dt>
              <dd>{formatPrice(order.subtotal)}</dd>
            </div>
            {order.discount > 0 && (
              <div>
                <dt>Discount{order.coupon ? ` (${order.coupon})` : ""}</dt>
                <dd>−{formatPrice(order.discount)}</dd>
              </div>
            )}
            <div>
              <dt>Delivery</dt>
              <dd>{order.deliveryFee ? formatPrice(order.deliveryFee) : "Free"}</dd>
            </div>
          </dl>
        </details>
      )}
    </article>
  );
}
