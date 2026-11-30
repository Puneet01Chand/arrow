'use client'

import React from 'react'
import Link from 'next/link'
import { Mark, useSectionLink } from '../ui/Nav.jsx'
import { brand } from '@/data/brand'
import { helpNavigation } from '@/data/help'
import { categories as starterCategories } from '@/data/categories'
import { useLocalStore } from '@/components/local/local-store'

const GUIDES = [
  ['/#anatomy', 'Parts of a shuttle'],
  ['/#craft', 'How a tube is made'],
  ['/#speed', 'Speed guide'],
  // ['/#clubs', 'Club prices'], // with the Clubs section, on hold
]

export default function Footer() {
  const { state } = useLocalStore()
  const go = useSectionLink()
  const shop = [...(state.categories ?? starterCategories).map((c) => [`/categories/${c.id}`, c.name]), ['/products', 'Shop everything']]
  const help = [['/account', 'My orders'], ...helpNavigation.map(({ topic, label }) => [`/help/${topic}`, label]), ['/about', `About ${brand.name}`], ['/contact', 'Contact us']]
  const cols = [
    ['Shop', shop],
    ['Guides', GUIDES],
    ['Help', help],
  ]
  return (
    <footer className="footer">
      <div className="wrap footer__grid">
        <div className="footer__brand">
          <Link href="/#top" className="nav__logo" onClick={go('/#top')} aria-label="Aerovate, home">
            <Mark size={30} />
            <span className="nav__word">AEROVATE</span>
          </Link>
          <p className="footer__about">Feather and nylon badminton shuttlecocks by the tube, plus overgrips and replacement grips.</p>
          <p className="footer__contact">
            Write to{' '}
            <a className="link" href={`mailto:${brand.supportEmail}`}>
              {brand.supportEmail}
            </a>
          </p>
        </div>
        {cols.map(([title, links]) => (
          <nav key={title} className="footer__col" aria-label={title}>
            <h3>{title}</h3>
            <ul>
              {links.map(([href, label]) => (
                <li key={href}>
                  <Link className="link" href={href} onClick={go(href)}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="wrap footer__base">
        <p>© 2026 {brand.legalName}</p>
        <p>Payments by Razorpay · UPI, cards, net banking and wallets</p>
      </div>
    </footer>
  )
}
