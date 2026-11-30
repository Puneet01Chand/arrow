'use client'

import React from 'react'
import Link from 'next/link'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useCart } from '../lib/cart.jsx'
import { rupees } from '../lib/products.js'
import AddToCart from './AddToCart.jsx'
import Glass from '../fx/Glass.jsx'
import { AssetImage } from '@/components/shared/asset-image'
import { brand } from '@/data/brand'

const shortName = (name) => name.replace(/^Aerovate\s+/i, '').split(' · ')[0]
const packOf = (name) => name.split(' · ').slice(1).join(' · ')

// A modal <dialog> drawer of liquid glass: top-layer entry and exit animated in
// CSS with @starting-style and transition-behavior: allow-discrete; the page
// under it does not scroll (overscroll-behavior: contain on the dialog and
// backdrop). It edits the store cart; coupons and payment live on /cart and
// /checkout. The delivery line counts the subtotal before coupons.
export default function CartDrawer() {
  const cart = useCart()
  const reduce = useReducedMotion()

  const lightDismiss = (e) => {
    if (e.target === e.currentTarget) cart.close()
  }
  const free = brand.freeShippingFrom
  const short = Math.max(0, free - cart.total)
  const progress = Math.min(1, cart.total / free)

  return (
    <dialog ref={cart.dialog} className="cart" aria-labelledby="cart-title" onClick={lightDismiss}>
      <Glass className="cart__panel" radius={28} bend={56}>
        <div className="cart__head">
          <h2 id="cart-title" className="cart__title">
            Your cart{cart.count ? <span className="cart__count"> {cart.count}</span> : null}
          </h2>
          <button type="button" className="icon-btn" onClick={cart.close} aria-label="Close cart">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {cart.count > 0 && (
          <div className="cart__free">
            <p>
              {short > 0 ? (
                <>
                  <strong>{rupees(short)}</strong> more for free delivery
                </>
              ) : (
                <>
                  <strong>Free delivery</strong> on this order
                </>
              )}
            </p>
            <span className="cart__meter" aria-hidden="true">
              <span style={{ transform: `scaleX(${progress})` }} />
            </span>
          </div>
        )}

        {cart.lines.length === 0 ? (
          <div className="cart__empty">
            <p className="cart__empty-title">Nothing here yet.</p>
            <p>Pick a range and a speed in the shop and it shows up here.</p>
          </div>
        ) : (
          <ul className="cart__lines">
            <AnimatePresence initial={false}>
              {cart.lines.map((l) => {
                const name = shortName(l.name)
                const detail = [l.variantLabel, packOf(l.name)].filter(Boolean).join(' · ')
                return (
                  <motion.li
                    key={l.key}
                    layout={!reduce}
                    className="cart__line"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, x: 24, transition: { duration: 0.18 } }}
                  >
                    <Link className="cart__thumb" href={`/products/${l.slug}`} onClick={cart.close} tabIndex={-1} aria-hidden="true">
                      {l.image && <AssetImage src={l.image} alt="" sizes="72px" />}
                    </Link>
                    <div className="cart__info">
                      <p className="cart__name">
                        <Link href={`/products/${l.slug}`} onClick={cart.close}>
                          {name}
                        </Link>
                      </p>
                      {detail && <p className="cart__meta">{detail}</p>}
                    </div>
                    <button type="button" className="cart__remove" onClick={() => cart.setQty(l.slug, l.variantId, 0)} aria-label={`Remove ${name} from the cart`}>
                      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6" />
                      </svg>
                    </button>
                    <AddToCart quantity={l.qty} max={99} name={name} onQuantityChange={(q) => cart.setQty(l.slug, l.variantId, q)} />
                    <p className="cart__price">{rupees(l.price * l.qty)}</p>
                  </motion.li>
                )
              })}
            </AnimatePresence>
          </ul>
        )}
        <div className="cart__foot">
          {cart.error && (
            <p className="field__error" role="alert">
              {cart.error}
            </p>
          )}
          {cart.count > 0 && (
            <>
              <p className="cart__total">
                <span>Subtotal</span>
                <strong>{rupees(cart.total)}</strong>
              </p>
              <p className="cart__note">Prices include taxes. Coupons and delivery are added at checkout.</p>
            </>
          )}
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
