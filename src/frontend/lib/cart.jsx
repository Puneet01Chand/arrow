'use client'

import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import { useLocalStore } from '@/components/local/local-store'
import { products as starterProducts } from '@/data/products'
import { productDisplayImage } from '@/lib/product-editor'

// The Aerovate cart UI (nav count, 3D shop cards, the glass cart drawer, the
// shuttle that flies to the nav) keeps its original API, but the lines are the
// store's real cart: the one /cart and /checkout use, synced to Firebase and
// paid through Razorpay. Lines are keyed by product slug and variant id.

const CartCtx = createContext(null)

export function CartProvider({ children }) {
  const store = useLocalStore()
  const { state, ready, setQuantity, removeItem } = store
  const [speed, setSpeed] = useState(null)
  const [error, setError] = useState('')
  const cartButton = useRef(null)
  const dialog = useRef(null)
  const flyLayer = useRef(null)

  // Until the live catalogue arrives the starter one names the lines.
  const catalogue = state.products.length ? state.products : starterProducts

  const lines = useMemo(
    () =>
      state.cart.flatMap((item) => {
        const product = catalogue.find((p) => p.slug === item.slug)
        if (!product) return []
        const variant = product.variants.find((v) => v.id === item.variantId)
        return [
          {
            key: `${item.slug}|${item.variantId}`,
            slug: item.slug,
            variantId: item.variantId,
            name: product.name,
            variantLabel: product.variants.length > 1 ? variant?.label ?? '' : '',
            price: product.price,
            image: productDisplayImage(variant?.image || product.image, product.category),
            category: product.category,
            qty: item.quantity,
          },
        ]
      }),
    [state.cart, catalogue]
  )

  const setQty = useCallback(
    (slug, variantId, qty) => {
      const result = qty <= 0 ? removeItem(slug, variantId) : setQuantity(slug, variantId, qty)
      setError(result?.error ?? '')
      return result
    },
    [removeItem, setQuantity]
  )

  const qtyOf = useCallback(
    (slug, variantId) => state.cart.find((l) => l.slug === slug && l.variantId === variantId)?.quantity ?? 0,
    [state.cart]
  )

  const count = lines.reduce((n, l) => n + l.qty, 0)
  const total = lines.reduce((n, l) => n + l.qty * l.price, 0)

  const open = useCallback(() => {
    const d = dialog.current
    if (d && !d.open) d.showModal()
  }, [])
  const close = useCallback(() => dialog.current?.close(), [])

  // Speed guide → shop: the old reducer action still works.
  const dispatch = useCallback((action) => {
    if (action?.type === 'speed') setSpeed(action.speed)
  }, [])

  // A small shuttle flies from the pressed button to the cart in the nav.
  const fly = useCallback((fromEl) => {
    const to = cartButton.current
    const layer = flyLayer.current
    if (!fromEl || !to || !layer || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const a = fromEl.getBoundingClientRect()
    const b = to.getBoundingClientRect()
    const dot = document.createElement('span')
    dot.className = 'fly-dot'
    dot.innerHTML = SHUTTLE_SVG
    layer.appendChild(dot)
    const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2
    const x1 = b.left + b.width / 2, y1 = b.top + b.height / 2
    const lift = Math.min(220, Math.abs(y1 - y0) * 0.35 + 90)
    const anim = dot.animate(
      [
        { transform: `translate(${x0}px, ${y0}px) rotate(0deg) scale(1)`, opacity: 1 },
        { transform: `translate(${(x0 + x1) / 2}px, ${Math.min(y0, y1) - lift}px) rotate(200deg) scale(1.15)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${x1}px, ${y1}px) rotate(360deg) scale(0.4)`, opacity: 0.2 },
      ],
      { duration: 820, easing: 'cubic-bezier(.45,.05,.3,1)' }
    )
    anim.onfinish = () => {
      dot.remove()
      to.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 360, easing: 'ease-out' })
    }
  }, [])

  const value = useMemo(
    () => ({ lines, speed, count, total, ready, error, catalogue, setQty, qtyOf, open, close, fly, cartButton, dialog, flyLayer, dispatch }),
    [lines, speed, count, total, ready, error, catalogue, setQty, qtyOf, open, close, fly, dispatch]
  )
  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>
}

export const useCart = () => useContext(CartCtx)

export function FlyLayer() {
  const cart = useCart()
  return <div ref={cart.flyLayer} className="fly-layer" aria-hidden="true" />
}

export const SHUTTLE_SVG =
  '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M7 3h10l-2.6 11.5h-4.8z" fill="#EEF0E8"/><path d="M8.6 7.2h6.8M8 10.6h8" stroke="#2C8A5E" stroke-width="1.1"/><circle cx="12" cy="18" r="3.6" fill="#D9FF3F"/></svg>'

// For the admin's product preview: the same cart API, but quantities live in
// this component only, so trying the stepper never touches the real cart.
export function InertCartProvider({ children }) {
  const [qty, setQtys] = useState({})
  const dialog = useRef(null)
  const cartButton = useRef(null)
  const flyLayer = useRef(null)
  const value = useMemo(
    () => ({
      lines: [],
      speed: null,
      count: 0,
      total: 0,
      ready: true,
      error: '',
      catalogue: [],
      setQty: (slug, variantId, q) => {
        setQtys((current) => ({ ...current, [`${slug}|${variantId}`]: Math.max(0, q) }))
        return { error: '' }
      },
      qtyOf: (slug, variantId) => qty[`${slug}|${variantId}`] ?? 0,
      open: () => {},
      close: () => {},
      fly: () => {},
      cartButton,
      dialog,
      flyLayer,
      dispatch: () => {},
    }),
    [qty]
  )
  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>
}
