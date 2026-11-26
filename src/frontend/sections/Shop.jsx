import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { motion } from 'motion/react'
import { useCart } from '../lib/cart.jsx'
import { useSection, useInView } from '../lib/hooks.js'
import { ProductView } from '../three/Scene.jsx'
import { productHover } from '../three/bridge.js'
import AddToCart from '../ui/AddToCart.jsx'
import { flags } from '../lib/scroll.js'
import { modelFor, isShuttle, speedOf, hintOf, rupees } from '../lib/products.js'

function Options({ id, label, variants, value, onChange }) {
  const speeds = variants.every((v) => speedOf(v))
  return (
    <fieldset className="opts">
      <legend>{speeds ? 'Speed' : label}</legend>
      {variants.map((v) => (
        <label key={v.id} className={value === v.id ? 'is-on' : ''}>
          <input type="radio" name={`${id}-variant`} value={v.id} checked={value === v.id} onChange={() => onChange(v.id)} />
          {speeds ? speedOf(v) : v.label}
          {speeds && hintOf(v) && <span className="opts__hint">{hintOf(v)}</span>}
        </label>
      ))}
    </fieldset>
  )
}

function Card({ p, index, seen }) {
  const cart = useCart()
  const [variantId, setVariantId] = useState(p.variants[0]?.id)
  // the speed guide can pick the speed for the feather lines
  useEffect(() => {
    const match = cart.speed && p.variants.find((v) => speedOf(v) === cart.speed)
    if (match) setVariantId(match.id)
  }, [cart.speed, p.variants])
  const variant = p.variants.find((v) => v.id === variantId) ?? p.variants[0]
  const model = modelFor(p)
  const qty = cart.qtyOf(p.slug, variant.id)
  const hover = (v) => () => productHover.set(p.slug, v)
  const href = `/products/${p.slug}`
  return (
    <motion.article
      className="pcard"
      onPointerEnter={hover(1)}
      onPointerLeave={hover(0)}
      onFocus={hover(1)}
      onBlur={hover(0)}
      initial={{ opacity: 0, y: 30 }}
      animate={seen ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: flags.reduced ? 0 : 0.8, delay: flags.reduced ? 0 : index * 0.12, ease: [0.22, 1, 0.36, 1] }}
      aria-labelledby={`p-${p.slug}`}
    >
      <div className="pcard__visual">
        {model ? (
          <ProductView id={p.slug} variant={model.variant} label={model.label} option={speedOf(variant) ?? 'Blue'} colour="Yellow" className="pcard__view" />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="pcard__photo" src={variant.image || p.image} alt="" loading="lazy" />
        )}
        {p.tag && <span className="pcard__tag mono">{p.tag}</span>}
      </div>
      <div className="pcard__body">
        <p className="pcard__material mono">{variant && p.variants.length === 1 ? variant.label : p.information?.specifications?.find(([k]) => k === 'Feather' || k === 'Shuttle type')?.[1] ?? 'Arrow'}</p>
        <h3 id={`p-${p.slug}`} className="pcard__name">
          <Link href={href}>{p.name.replace(/^Aerovate\s+/, '')}</Link>
        </h3>
        <p className="pcard__text">{p.description}</p>
        {p.variants.length > 1 && (
          <div className="pcard__opts">
            <Options id={p.slug} label="Option" variants={p.variants} value={variant.id} onChange={setVariantId} />
          </div>
        )}
        <div className="pcard__buy">
          <p className="pcard__price">
            <strong>{rupees(p.price)}</strong>
            <Link className="link" href={href}>
              Details
            </Link>
          </p>
          <AddToCart
            quantity={qty}
            max={99}
            name={`${p.name}${p.variants.length > 1 ? ', ' + variant.label : ''}`}
            label="Add"
            wide
            onQuantityChange={(q) => cart.setQty(p.slug, variant.id, q)}
            onAdd={(el) => cart.fly(el)}
          />
        </div>
      </div>
    </motion.article>
  )
}

export default function Shop() {
  const ref = useSection('shop')
  const [gridRef, seen] = useInView({ threshold: 0.15 })
  const cart = useCart()
  const shuttles = cart.catalogue.filter((p) => p.status === 'active' && isShuttle(p) && p.variants.length)
  return (
    <section id="shop" className="shop" ref={ref} aria-labelledby="shop-title">
      <div className="wrap">
        <div className="shop__head">
          <h2 id="shop-title" className="h2">
            Shuttles by the tube
          </h2>
          <p className="lede">Pick a range and a speed. Grips, overgrips and the full range are in the shop.</p>
          <div className="shop__links">
            <button type="button" className="btn btn--ghost btn--sm shop__cart" onClick={cart.open}>
              See cart{cart.count ? ` (${cart.count})` : ''}
            </button>
            <Link className="btn btn--ghost btn--sm" href="/products">
              Shop everything
            </Link>
          </div>
        </div>
        {cart.error && (
          <p className="field__error shop__error" role="alert">
            {cart.error}
          </p>
        )}
        <div className="shop__grid" ref={gridRef}>
          {shuttles.map((p, i) => (
            <Card key={p.slug} p={p} index={i} seen={seen} />
          ))}
        </div>
      </div>
    </section>
  )
}
