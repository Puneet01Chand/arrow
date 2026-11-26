'use client'

import React from 'react'
import Link from 'next/link'
import { AnimatePresence, motion } from 'motion/react'
import { useCart } from '../lib/cart.jsx'
import { rupees } from '../lib/products.js'
import AddToCart from './AddToCart.jsx'
import Glass from '../fx/Glass.jsx'

// A modal <dialog> drawer: top-layer entry and exit animated in CSS with
// @starting-style and transition-behavior: allow-discrete; the page under it
// does not scroll (overscroll-behavior: contain on the dialog and backdrop).
// It edits the store cart; coupons, delivery and payment live on /cart and /checkout.
export default function CartDrawer() {
  const cart = useCart()

  const lightDismiss = (e) => {
    if (e.target === e.currentTarget) cart.close()
  }

  return (
    <dialog ref={cart.dialog} className="cart" aria-labelledby="cart-title" onClick={lightDismiss}>
      <Glass className="cart__panel" radius={28} bend={56}>
        <div className="cart__head">
          <h2 id="cart-title" className="cart__title">
            Your cart
          </h2>
          <button type="button" className="icon-btn" onClick={cart.close} aria-label="Close cart">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {cart.lines.length === 0 ? (
          <p className="cart__empty">Nothing here yet. Pick a range and a speed in the shop and it shows up here.</p>
        ) : (
          <ul className="cart__lines">
            <AnimatePresence initial={false}>
              {cart.lines.map((l) => (
                <motion.li
                  key={l.key}
                  layout
                  className="cart__line"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: 24, transition: { duration: 0.18 } }}
                >
                  <div>
                    <p className="cart__name">
                      <Link href={`/products/${l.slug}`} onClick={cart.close}>
                        {l.name}
                      </Link>
                    </p>
                    {l.variantLabel && <p className="cart__meta">{l.variantLabel}</p>}
                  </div>
                  <AddToCart quantity={l.qty} max={99} name={l.name} onQuantityChange={(q) => cart.setQty(l.slug, l.variantId, q)} />
                  <p className="cart__price">{rupees(l.price * l.qty)}</p>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
        <div className="cart__foot">
          {cart.error && (
            <p className="field__error" role="alert">
              {cart.error}
            </p>
          )}
          <p className="cart__total">
            <span>Subtotal</span>
            <strong>{rupees(cart.total)}</strong>
          </p>
          <p className="cart__note">Delivery and coupons are added at checkout.</p>
          {cart.count ? (
            <>
              <Link className="btn btn--primary btn--block" href="/checkout" onClick={cart.close}>
                Checkout
              </Link>
              <Link className="btn btn--ghost btn--block" href="/cart" onClick={cart.close}>
                View cart
              </Link>
            </>
          ) : (
            <Link className="btn btn--ghost btn--block" href="/products" onClick={cart.close}>
              Browse the shop
            </Link>
          )}
        </div>
      </Glass>
    </dialog>
  )
}
