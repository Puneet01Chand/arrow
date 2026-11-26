'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { Mark, useSectionLink } from '../ui/Nav.jsx'
import { brand } from '@/data/brand'
import { helpNavigation } from '@/data/help'
import { categories as starterCategories } from '@/data/categories'
import { useLocalStore } from '@/components/local/local-store'

const GUIDES = [
  ['/#anatomy', 'Parts of a shuttle'],
  ['/#flight', 'How a shuttle flies'],
  ['/#speed', 'Speed guide'],
  ['/#craft', 'How a tube is made'],
  ['/#clubs', 'Club prices'],
]

export default function Footer() {
  const { state } = useLocalStore()
  const go = useSectionLink()
  const [email, setEmail] = useState('')
  const [draft, setDraft] = useState('')
  const [err, setErr] = useState('')
  const shop = [...(state.categories ?? starterCategories).map((c) => [`/categories/${c.id}`, c.name]), ['/products', 'Shop everything']]
  const help = [...helpNavigation.map(({ topic, label }) => [`/help/${topic}`, label]), ['/about', `About ${brand.name}`], ['/contact', 'Contact us']]
  const cols = [
    ['Shop', shop],
    ['Guides', GUIDES],
    ['Help', help],
  ]
  return (
    <footer className="footer">
      <div className="wrap footer__grid">
        <div className="footer__brand">
          <Link href="/#top" className="nav__logo" onClick={go('/#top')} aria-label="Arrow, home">
            <Mark size={30} />
            <span className="nav__word">ARROW</span>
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
        {/* No mailing-list service is connected yet, so this prepares an email to the shop. */}
        <form
          className="footer__news"
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            if (!/^\S+@\S+\.\S+$/.test(email)) return setErr('Write an email address, like you@club.in.')
            setErr('')
            setDraft(`mailto:${brand.supportEmail}?subject=${encodeURIComponent('Restock emails')}&body=${encodeURIComponent(`Please add ${email} to the restock list.`)}`)
          }}
        >
          <h3>Restock emails</h3>
          {draft ? (
            <p className="footer__done" role="status">
              Your request is ready.{' '}
              <a className="link" href={draft}>
                Open it in your email app
              </a>{' '}
              and send it to join the list.
            </p>
          ) : (
            <>
              <label htmlFor="news-email">Email</label>
              <div className="footer__row">
                <input id="news-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!err} aria-describedby={err ? 'news-err' : undefined} />
                <button type="submit" className="btn btn--primary btn--sm">
                  Subscribe
                </button>
              </div>
              {err && (
                <p className="field__error" id="news-err">
                  {err}
                </p>
              )}
            </>
          )}
        </form>
      </div>
      <div className="wrap footer__base">
        <p>© 2026 {brand.legalName}</p>
        <p>Payments by Razorpay · UPI, cards, net banking and wallets</p>
      </div>
    </footer>
  )
}
