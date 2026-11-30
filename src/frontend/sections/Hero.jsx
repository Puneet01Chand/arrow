import React, { useEffect, useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion } from 'motion/react'
import { AssetImage } from '@/components/shared/asset-image'
import { useLocalStore } from '@/components/local/local-store'
import { activeHomeBanners, initialHomeBanners } from '@/lib/home-banners'
import { brand } from '@/data/brand'
import Decode from '../ui/Decode.jsx'
import { useSection } from '../lib/hooks.js'
import { scrollToId, flags } from '../lib/scroll.js'

// The top of the home page is the banner carousel managed in Admin → Banners
// (placement "hero"). The 3D shuttle is not here: it first flies in with the
// "Parts of an Aerovate shuttle" section below.

const INTERVAL = 6500
const ease = [0.22, 1, 0.36, 1]

const subscribeHidden = (fn) => {
  document.addEventListener('visibilitychange', fn)
  return () => document.removeEventListener('visibilitychange', fn)
}

export default function Hero({ lifted }) {
  const ref = useSection('hero')
  const { state } = useLocalStore()
  const banners = activeHomeBanners(state.homeBanners ?? initialHomeBanners(state.banner), 'hero')
  const [index, setIndex] = useState(0)
  const [held, setHeld] = useState(false) // pointer over, or focus inside
  const hidden = useSyncExternalStore(subscribeHidden, () => document.hidden, () => true)
  const count = banners.length
  const active = count ? index % count : 0
  const rotating = lifted && count > 1 && !held && !hidden && !flags.reduced
  const d = flags.reduced ? 0 : 1

  useEffect(() => {
    if (!rotating) return
    const t = setTimeout(() => setIndex((i) => (i + 1) % count), INTERVAL)
    return () => clearTimeout(t)
  }, [rotating, active, count])

  const goTo = (i) => setIndex(((i % count) + count) % count)
  const onKey = (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || count < 2) return
    if (e.key === 'ArrowRight') { e.preventDefault(); goTo(active + 1) }
    if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(active - 1) }
  }
  const findSpeed = (e) => {
    e.preventDefault()
    scrollToId('speed')
  }

  const banner = banners[active]
  return (
    <section
      id="top"
      className="hero hero--banners"
      ref={ref}
      aria-roledescription="carousel"
      aria-labelledby="hero-title"
      onKeyDown={onKey}
      onPointerEnter={(e) => e.pointerType === 'mouse' && setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocusCapture={() => setHeld(true)}
      onBlurCapture={(e) => !e.currentTarget.contains(e.relatedTarget) && setHeld(false)}
    >
      <h1 id="hero-title" className="sr-only">
        {brand.name}: feather shuttlecocks for club and tournament play
      </h1>

      <div className="hero__slides" aria-hidden="true">
        {banners.map((b, i) => {
          const on = i === active
          // the first banner, the one showing and the next one load; the rest wait
          const load = i === 0 || on || i === (active + 1) % count
          return (
            <div key={b.id} className={`hero__slide ${on ? 'is-on' : ''}`}>
              {load && (
                <AssetImage
                  src={b.image}
                  mobileSrc={b.mobileImage}
                  alt=""
                  sizes="100vw"
                  eager={i === 0}
                  fetchPriority={i === 0 ? 'high' : 'low'}
                />
              )}
            </div>
          )
        })}
        <div className="hero__scrim" />
      </div>

      <div className="wrap hero__wrap">
        <div className="hero__copy" aria-live={rotating ? 'off' : 'polite'}>
          {banner && (
            <AnimatePresence mode="wait" initial={false}>
              <motion.article
                key={banner.id}
                aria-roledescription="slide"
                aria-label={`${active + 1} of ${count}: ${banner.name}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, y: -10, transition: { duration: 0.3 * d } }}
              >
                {banner.eyebrow && (
                  <p className="eyebrow">
                    <Decode text={banner.eyebrow.toUpperCase()} active={lifted} delay={lifted ? 120 : 300} duration={800} />
                  </p>
                )}
                <h2 className="hero__title">
                  {banner.heading.split('\n').map((line, i) => (
                    <span className="line" key={i}>
                      <motion.span
                        className="line__in"
                        initial={{ y: '108%' }}
                        animate={lifted ? { y: '0%' } : { y: '108%' }}
                        transition={{ duration: 0.85 * d, delay: (0.15 + i * 0.09) * d, ease }}
                      >
                        {line}
                      </motion.span>
                    </span>
                  ))}
                </h2>
                <motion.div
                  className="hero__rest"
                  initial={{ opacity: 0, y: 16 }}
                  animate={lifted ? { opacity: 1, y: 0 } : {}}
                  transition={{ duration: 0.7 * d, delay: 0.45 * d, ease }}
                >
                  <p className="hero__sub">{banner.description}</p>
                  <div className="hero__actions">
                    <Link href={banner.destination} className="btn btn--primary">
                      {banner.cta}
                    </Link>
                    <a href="#speed" className="btn btn--ghost" onClick={findSpeed}>
                      Find your speed
                    </a>
                  </div>
                </motion.div>
              </motion.article>
            </AnimatePresence>
          )}
        </div>

        {count > 1 && (
          <motion.div
            className="hero__controls"
            role="group"
            aria-label="Banners"
            initial={{ opacity: 0, y: 12 }}
            animate={lifted ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.7 * d, delay: 0.8 * d, ease }}
          >
            <ol className="hero__dots">
              {banners.map((b, i) => (
                <li key={b.id}>
                  <button
                    type="button"
                    className={`hero__dot ${i === active ? 'is-on' : ''}`}
                    aria-label={`Show banner ${i + 1}: ${b.name}`}
                    aria-current={i === active ? 'true' : undefined}
                    onClick={() => goTo(i)}
                  >
                    <span className="hero__dot-num mono">{String(i + 1).padStart(2, '0')}</span>
                    <span className="hero__dot-bar">
                      <span
                        key={`${active}-${rotating}`}
                        className={`hero__dot-fill ${i === active && rotating ? 'is-running' : ''}`}
                        style={{ animationDuration: `${INTERVAL}ms` }}
                      />
                    </span>
                  </button>
                </li>
              ))}
            </ol>
            <div className="hero__arrows">
              <button type="button" className="hero__arrow" aria-label="Previous banner" onClick={() => goTo(active - 1)}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
              </button>
              <button type="button" className="hero__arrow" aria-label="Next banner" onClick={() => goTo(active + 1)}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
              </button>
            </div>
          </motion.div>
        )}
      </div>
    </section>
  )
}
