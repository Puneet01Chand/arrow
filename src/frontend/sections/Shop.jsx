import React, { useState } from 'react'
import Link from 'next/link'
import { useCart } from '../lib/cart.jsx'
import { useSection } from '../lib/hooks.js'
import { useCatalogue } from '@/components/court/use-catalogue'
import { ProductTile } from '@/components/court/product-tile'
import { TileGridSkeleton } from '@/components/court/skeletons'
import { brand } from '@/data/brand'
import { rupees } from '../lib/products.js'

// The shop on the home page: the same photo tiles as /products, a row of
// category tabs and the store's promises, so it reads as a shop at a glance.
// A speed chosen in the speed guide preselects that speed on every tube that comes in it.
const SHOWN = 8

export default function Shop() {
  const ref = useSection('shop')
  const cart = useCart()
  const { products, categories, ready } = useCatalogue()
  const [tab, setTab] = useState('all')

  const stocked = categories.filter((c) => products.some((p) => p.category === c.id))
  const active = stocked.find((c) => c.id === tab)
  const list = products
    .filter((p) => !active || p.category === active.id)
    .sort((a, b) => Number(b.featured) - Number(a.featured) || Number(b.popular) - Number(a.popular))
  const shown = list.slice(0, SHOWN)
  const more = active ? { href: `/categories/${active.id}`, label: `All ${active.name.toLowerCase()}` } : { href: '/products', label: `All ${products.length} products` }

  return (
    <section id="shop" className="shop court" ref={ref} aria-labelledby="shop-title">
      <div className="wrap">
        <div className="shop__head">
          <div>
            <p className="eyebrow mono">The shop</p>
            <h2 id="shop-title" className="h2">
              Shop shuttles and grips
            </h2>
            <p className="lede">Feather and nylon shuttles by the tube, plus overgrips and base grips. Pick a speed, add to cart and check out in a minute.</p>
          </div>
          <Link className="btn btn--ghost shop__all" href="/products">
            Shop everything
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </Link>
        </div>

        <div className="shop__bar">
          <div className="shop__tabs" role="group" aria-label="Show products from">
            {[{ id: 'all', name: 'All' }, ...stocked].map((c) => (
              <button key={c.id} type="button" className="shop__tab" aria-pressed={(active?.id ?? 'all') === c.id} onClick={() => setTab(c.id)}>
                {c.name}
              </button>
            ))}
          </div>
          {cart.speed && (
            <p className="shop__speed">
              <span className="shop__speed-dot" aria-hidden="true" />
              Speed {cart.speed} is picked on the tubes that come in it, from your speed guide.
            </p>
          )}
        </div>

        {cart.error && (
          <p className="field__error shop__error" role="alert">
            {cart.error}
          </p>
        )}

        {!ready ? (
          <TileGridSkeleton count={4} />
        ) : shown.length ? (
          <ul className="tiles shop__tiles">
            {shown.map((p, i) => (
              <li key={p.slug}>
                <ProductTile product={p} categories={categories} priority={i < 4} speed={cart.speed} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="shop__empty">
            New stock is on its way. <Link className="link" href="/contact">Ask us</Link> what is coming next.
          </p>
        )}

        <div className="shop__foot">
          <Link className="link shop__more" href={more.href}>
            {more.label}
          </Link>
          <ul className="shop__perks">
            <li>
              <strong>Free delivery</strong> on orders over {rupees(brand.freeShippingFrom)}
            </li>
            <li>
              <strong>Pay your way</strong> by UPI, card, net banking or wallet
            </li>
            <li>
              <strong>Track every order</strong> in{' '}
              <Link className="link" href="/account">
                My orders
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </section>
  )
}
