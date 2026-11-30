'use client'

import React, { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import Glass from '../fx/Glass.jsx'
import { useCart } from '../lib/cart.jsx'
import { RollingText } from './AddToCart.jsx'
import { scrollToId } from '../lib/scroll.js'
import { rupees } from '../lib/products.js'
import { useCatalogue } from '@/components/court/use-catalogue'
import { brand } from '@/data/brand'
import { MARK_GOLD, MARK_PATH, MARK_VIEWBOX } from '@/data/brand-mark'

export function Mark({ size = 26 }) {
  return (
    <svg className="mark" viewBox={`0 0 ${MARK_VIEWBOX.width} ${MARK_VIEWBOX.height}`} width={size} height={size} aria-hidden="true">
      <path d={MARK_PATH} fill={MARK_GOLD} fillRule="evenodd" />
    </svg>
  )
}

// Every nav link opens a page. The home page's sections are reached by
// scrolling it (and from the footer's Guides column), never from the nav.
const PAGES = [
  ['/about', 'About'],
  ['/help/faq', 'Help'],
  ['/contact', 'Contact'],
]

// '/#id' links scroll on the home page and navigate there from other pages.
export function useSectionLink() {
  const home = usePathname() === '/'
  return (href, after) => (e) => {
    after?.()
    if (!home || !href.startsWith('/#')) return
    e.preventDefault()
    scrollToId(href.slice(2))
    history.replaceState(null, '', href)
  }
}

const Chevron = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 9l6 6 6-6" />
  </svg>
)

// The Shop menu opens on hover with a mouse, and on the chevron's click or
// tap everywhere. Shop itself is a link to the full shop.
function useShopMenu() {
  const [open, setOpen] = useState(false)
  const timer = useRef(0)
  const hover = (next, wait) => (e) => {
    if (e.pointerType !== 'mouse') return
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setOpen(next), wait)
  }
  useEffect(() => () => clearTimeout(timer.current), [])
  return {
    open,
    setOpen,
    enter: hover(true, 90),
    leave: hover(false, 220),
    stay: () => clearTimeout(timer.current),
  }
}

export default function Nav() {
  const cart = useCart()
  const go = useSectionLink()
  const path = usePathname()
  const { products, categories } = useCatalogue()
  const [menu, setMenu] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const shop = useShopMenu()
  const chevRef = useRef(null)
  const headerRef = useRef(null)

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  // Escape or a press outside closes whichever menu is open.
  const anyOpen = shop.open || menu
  useEffect(() => {
    if (!anyOpen) return
    const key = (e) => {
      if (e.key !== 'Escape') return
      if (shop.open) chevRef.current?.focus()
      shop.setOpen(false)
      setMenu(false)
    }
    const press = (e) => {
      if (headerRef.current?.contains(e.target)) return
      shop.setOpen(false)
      setMenu(false)
    }
    document.addEventListener('keydown', key)
    document.addEventListener('pointerdown', press)
    return () => {
      document.removeEventListener('keydown', key)
      document.removeEventListener('pointerdown', press)
    }
  }, [anyOpen]) // eslint-disable-line react-hooks/exhaustive-deps

  const close = () => {
    setMenu(false)
    shop.setOpen(false)
  }
  const count = (id) => products.filter((p) => p.category === id).length
  const cats = categories.filter((c) => !products.length || count(c.id))
  const feather = cats.find((c) => c.id === 'feather-shuttlecocks')
  const buy = feather ? `/categories/${feather.id}` : '/products'
  const current = (href) => (path === href || (href !== '/' && path.startsWith(href + '/')) ? 'page' : undefined)
  const inShop = path === '/products' || path.startsWith('/products/') || path.startsWith('/categories/') || path === '/search'

  return (
    <header className={`nav ${scrolled ? 'is-scrolled' : ''}`} ref={headerRef}>
      <Glass className="nav__bar" radius={999} bend={38}>
        <Link className="nav__logo" href="/#top" onClick={go('/#top', close)} aria-label="Aerovate, home">
          <Mark />
          <span className="nav__word">AEROVATE</span>
        </Link>
        <nav className="nav__links" aria-label="Main">
          <span className="nav__shop-trigger" onPointerEnter={shop.enter} onPointerLeave={shop.leave}>
            <Link href="/products" className={`nav__link ${inShop ? 'is-current' : ''}`} aria-current={path === '/products' ? 'page' : undefined} onClick={close}>
              Shop
            </Link>
            <button
              ref={chevRef}
              type="button"
              className="nav__chev"
              aria-expanded={shop.open}
              aria-controls="nav-shop"
              aria-label="Shop by category"
              onClick={() => {
                setMenu(false)
                shop.setOpen(!shop.open)
              }}
            >
              <Chevron />
            </button>
          </span>
          {PAGES.map(([href, label]) => (
            <Link key={href} href={href} className={`nav__link ${current(href) ? 'is-current' : ''}`} aria-current={current(href)} onClick={close}>
              {label}
            </Link>
          ))}
        </nav>
        <div className="nav__actions">
          <Link className="nav__icon" href="/search" aria-label="Search the shop" onClick={close}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <circle cx="11" cy="11" r="6.5" />
              <path d="M16 16l4.5 4.5" />
            </svg>
          </Link>
          <Link className="nav__icon nav__icon--account" href="/account" aria-label="My orders" onClick={close}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="8.5" r="3.6" />
              <path d="M4.8 20a7.2 7.2 0 0 1 14.4 0" />
            </svg>
          </Link>
          <button ref={cart.cartButton} data-cart-target type="button" className="nav__cart" onClick={cart.open} aria-label={`Cart, ${cart.count} ${cart.count === 1 ? 'item' : 'items'}`}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 8h14l-1.2 11.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8z" />
              <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
            </svg>
            <span className={`nav__count ${cart.count ? 'is-on' : ''}`} aria-hidden="true">
              <RollingText text={String(cart.count)} direction={1} reduceMotion={false} />
            </span>
          </button>
          <Link className="btn btn--primary btn--sm nav__buy" href={buy} onClick={close}>
            Buy shuttles
          </Link>
          <button
            type="button"
            className="nav__menu"
            aria-expanded={menu}
            aria-controls="nav-sheet"
            onClick={() => {
              shop.setOpen(false)
              setMenu((m) => !m)
            }}
          >
            <span className="sr-only">{menu ? 'Close menu' : 'Open menu'}</span>
            <span className="nav__burger" aria-hidden="true" />
          </button>
        </div>
        <span className="nav__progress" aria-hidden="true" />
      </Glass>

      {/* Shop menu: every category with its photo, then the whole shop. */}
      <div id="nav-shop" className="nav__shop" hidden={!shop.open} onPointerEnter={shop.stay} onPointerLeave={shop.leave}>
        <div className="nav__shop-in">
          <ul className="nav__cats">
            {cats.map((c) => (
              <li key={c.id}>
                <Link className="nav__cat" href={`/categories/${c.id}`} aria-current={current(`/categories/${c.id}`)} onClick={close}>
                  <span className="nav__cat-img">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {c.image && <img src={c.image} alt="" loading="lazy" />}
                  </span>
                  <span className="nav__cat-name">{c.name}</span>
                  {c.description && <span className="nav__cat-text">{c.description}</span>}
                  {count(c.id) > 0 && (
                    <span className="nav__cat-count mono">
                      {count(c.id)} {count(c.id) === 1 ? 'product' : 'products'}
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
          <div className="nav__shop-foot">
            <Link className="btn btn--primary btn--sm" href="/products" onClick={close}>
              Shop all products
            </Link>
            <Link className="link" href="/search" onClick={close}>
              Search the shop
            </Link>
            <p className="nav__shop-note">Free delivery on orders over {rupees(brand.freeShippingFrom)}</p>
          </div>
        </div>
      </div>

      {/* Phones and small tablets */}
      <div id="nav-sheet" className={`nav__sheet ${menu ? 'is-open' : ''}`} hidden={!menu}>
        <Glass className="nav__sheet-in" radius={28}>
          <p className="nav__sheet-k mono">Shop</p>
          <Link className="nav__sheet-all" href="/products" onClick={close}>
            Shop all products
          </Link>
          <ul className="nav__sheet-cats">
            {cats.map((c) => (
              <li key={c.id}>
                <Link href={`/categories/${c.id}`} onClick={close}>
                  <span className="nav__cat-img">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {c.image && <img src={c.image} alt="" loading="lazy" />}
                  </span>
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
          <p className="nav__sheet-k mono">Aerovate</p>
          {PAGES.map(([href, label]) => (
            <Link key={href} href={href} onClick={close}>
              {label}
            </Link>
          ))}
          <Link href="/account" onClick={close}>
            My orders
          </Link>
          <Link href="/cart" onClick={close}>
            Cart{cart.count ? ` (${cart.count})` : ''}
          </Link>
          <Link className="btn btn--primary" href={buy} onClick={close}>
            Buy shuttles
          </Link>
        </Glass>
      </div>
    </header>
  )
}
