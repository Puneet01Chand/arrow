import React, { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useSection } from '../lib/hooks.js'
import { speedFor, SPEED_WORDS } from '@/shared/catalogue.js'
import { useCart } from '../lib/cart.jsx'
import { scrollToId, flags } from '../lib/scroll.js'
import { COURT_LENGTH, SAMPLE_DT, SPEEDS, TEST_ZONE, grams, idealSpeed, testHit } from '../lib/flight.js'
import { isShuttle, speedOf } from '../lib/products.js'
import CourtCanvas from '../three/CourtCanvas.jsx'

// The speed guide. Hall temperature and altitude pick a speed number; the
// court below flies the same test hit with every number in that hall, and a
// 3D shuttle flies the chosen one in real time, cork first, each time the
// court comes into view. Every number 75 to 79 is shown to explain the scale;
// the shop button only offers the speeds the live catalogue actually has.

// The halls each number suits (the bands behind speedFor).
const SUITS = {
  low: { 75: '33 °C and up', 76: '27 to 32 °C', 77: '22 to 26 °C', 78: '17 to 21 °C', 79: 'Under 17 °C' },
  high: { 75: '27 °C and up', 76: '22 to 26 °C', 77: '17 to 21 °C', 78: 'Under 17 °C', 79: 'Colder halls' },
}

function useBuy() {
  const cart = useCart()
  return (speed) => (e) => {
    e.preventDefault()
    cart.dispatch({ type: 'speed', speed: String(speed) })
    scrollToId('shop')
  }
}

// "AR No. 3" from "Aerovate AR No. 3 Feather Shuttlecocks".
const rangeOf = (p) => p.name.match(/\bAR\s*No\.?\s*\d+/i)?.[0] ?? p.name.replace(/^Aerovate\s+/i, '').split(' · ')[0]

// The speeds on sale and the shuttles that come in each, from the live catalogue
// (variants labelled "Speed 76 · …").
function useStock() {
  const { catalogue } = useCart()
  return useMemo(() => {
    const shuttles = catalogue.filter((p) => p.status === 'active' && isShuttle(p))
    const by = new Map()
    for (const p of shuttles)
      for (const v of p.variants) {
        const s = Number(speedOf(v))
        if (!s) continue
        if (!by.has(s)) by.set(s, new Set())
        by.get(s).add(rangeOf(p))
      }
    const speeds = [...by.keys()].sort((a, b) => a - b)
    // shuttles whose speed is on the label, so "comes in" only names a subset
    const labelled = shuttles.filter((p) => p.variants.some((v) => speedOf(v))).length
    return { speeds, shuttles: labelled, makers: (s) => [...(by.get(s) ?? [])] }
  }, [catalogue])
}

const listOf = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`)

// ---------- every speed number, side by side ----------

// Court drawn in centimetres: x from the hitter's back line, y up from the floor.
const X0 = -60
const X1 = 1500
const FLOOR = 760
const px = (m) => Math.round(m * 1000) / 10
const toPath = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'} ${px(x)} ${px(FLOOR / 100 - y)}`).join(' ')

export default function Speed() {
  const ref = useSection('speed')
  const [temp, setTemp] = useState(26)
  const [high, setHigh] = useState(false)
  const [shot, setShot] = useState(0)
  const buy = useBuy()
  const stock = useStock()
  const courtRef = useRef(null)
  // near: any of the court on screen (the 3D canvas runs); inView: most of it
  // (the hit plays, and plays again the next time it scrolls back in)
  const [near, setNear] = useState(false)
  const [inView, setInView] = useState(false)
  useEffect(() => {
    const el = courtRef.current
    if (!el) return
    const io = new IntersectionObserver(
      ([e]) => {
        setNear(e.isIntersecting)
        if (e.intersectionRatio >= 0.55) setInView(true)
        else if (!e.isIntersecting) setInView(false)
      },
      { threshold: [0, 0.55] }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])
  const [picked, setPicked] = useState(null)
  const ideal = idealSpeed(temp, high)
  const best = speedFor(temp, high)
  const options = SPEEDS.map((s) => ({ speed: s, label: String(s), word: SPEED_WORDS[s] }))
  // the visitor's pick holds until the hall changes
  const [pickedFor, setPickedFor] = useState('')
  const hallKey = `${temp}:${high}`
  const selected = picked !== null && pickedFor === hallKey && options.some((o) => o.speed === picked) ? picked : best

  // testHit caches by input, so the same hall and shuttle give the same objects
  const hits = options.map((o) => ({ ...o, hit: testHit(o.speed, ideal) }))
  const current = hits.find((h) => h.speed === selected) ?? hits[0]
  const { hit } = current
  const suits = SUITS[high ? 'high' : 'low'][current.speed]

  // The closest speed on sale, and who makes it when not every shuttle does.
  const closest = stock.speeds.length ? stock.speeds.reduce((a, b) => (Math.abs(b - current.speed) < Math.abs(a - current.speed) ? b : a)) : null
  const madeIn = closest ? stock.makers(closest) : []
  const stockNote = [
    closest !== null && closest !== current.speed && `Aerovate makes ${stock.speeds.length > 1 ? 'speeds' : 'speed'} ${listOf(stock.speeds)}, so the closest is ${closest}.`,
    closest !== null && madeIn.length < stock.shuttles && `Speed ${closest} comes in ${listOf(madeIn)}.`,
  ].filter(Boolean)

  // the chosen arc draws itself while the shuttle flies it in real time, with a stopwatch
  const svgRef = useRef(null)
  const arcRef = useRef(null)
  const clockRef = useRef(null)
  const flight = useRef({ x: 0, y: 0, rz: 0, spin: 0, update: null })
  useEffect(() => {
    const path = arcRef.current
    const clock = clockRef.current
    if (!path || !clock) return
    const total = hit.time
    const L = path.getTotalLength()
    // the flight in SVG units; the points are even steps in time, except the landing
    const pts = hit.pts.map(([x, y]) => [x * 100, (FLOOR / 100 - y) * 100])
    const last = pts.length - 1
    const timeOf = (i) => (i >= last ? total : i * SAMPLE_DT)
    const cum = [0]
    for (let i = 1; i <= last; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
    const scale = L / cum[last]

    // Where the shuttle is at time t, on a smooth (Catmull-Rom) curve through
    // the points, with the cork pointing the way it is heading.
    const f = flight.current
    const place = (t) => {
      const i = Math.min(last - 1, Math.floor(t / SAMPLE_DT))
      const u = Math.min(1, Math.max(0, (t - timeOf(i)) / Math.max(1e-6, timeOf(i + 1) - timeOf(i))))
      const p0 = pts[Math.max(0, i - 1)]
      const p1 = pts[i]
      const p2 = pts[i + 1]
      const p3 = pts[Math.min(last, i + 2)]
      const u2 = u * u
      const u3 = u2 * u
      const at = (k) =>
        0.5 * (2 * p1[k] + (p2[k] - p0[k]) * u + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u2 + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * u3)
      const slope = (k) => 0.5 * (p2[k] - p0[k] + 2 * (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u + 3 * (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * u2)
      f.x = at(0)
      f.y = at(1)
      f.rz = Math.atan2(slope(0), slope(1))
      clock.textContent = t.toFixed(2) + ' s'
      return Math.min(L, (cum[i] + (cum[i + 1] - cum[i]) * u) * scale)
    }

    if (flags.reduced) {
      f.update = null
      path.style.strokeDasharray = ''
      path.style.strokeDashoffset = ''
      place(total)
      return
    }
    path.style.strokeDasharray = `${L} ${L}`
    path.style.strokeDashoffset = String(L)
    // out of view: wait at the racket with the line undrawn
    place(0)
    if (!inView) {
      f.update = null
      return
    }
    // The 3D scene calls this each frame before it draws, so the line, the
    // stopwatch and the shuttle all move on the same frame.
    let t0 = -1
    const update = (now, dt) => {
      if (t0 < 0) t0 = now
      const t = Math.min(total, (now - t0) / 1000)
      path.style.strokeDashoffset = String(L - place(t))
      // a shuttle spins about its axis in flight, quickest just off the racket
      if (t < total) f.spin += dt * (3 + 5 * (1 - t / total))
      else f.update = null
    }
    f.update = update
    return () => {
      if (f.update === update) f.update = null
    }
  }, [hit, inView, shot])

  const lands = hit.short >= 0 ? `${hit.short.toFixed(2)} m short of the back line` : `${(-hit.short).toFixed(2)} m past the back line`
  const isBest = current.speed === best
  const verdict =
    isBest && hit.verdict === 'long'
      ? `Even the slowest number carries ${hit.miss.toFixed(2)} m past the zone in a hall this warm and high.`
      : isBest && hit.verdict === 'short'
        ? `Even the fastest number falls ${hit.miss.toFixed(2)} m short in a hall this cold.`
        : hit.verdict === 'in'
      ? isBest
        ? 'Lands in the test zone. This is the one for your hall.'
        : 'Also lands in the zone. Your hall sits between two speeds, so either works.'
      : hit.verdict === 'short'
        ? `Falls ${hit.miss.toFixed(2)} m short of the zone. Too slow for this hall: clears die before the back line.`
        : hit.short < 0
          ? `Lands out, ${(-hit.short).toFixed(2)} m past the back line. Far too fast for this hall.`
          : `Lands ${hit.miss.toFixed(2)} m past the zone. Too fast for this hall: clears drift long.`
  const name = `Speed ${current.speed}`

  return (
    <section id="speed" className="speedset" ref={ref} aria-labelledby="speed-title">
      <div className="wrap">
        <div className="speedset__head">
          <p className="eyebrow mono">Speed guide</p>
          <h2 id="speed-title" className="h2 h2--sm">
            One hit, every speed
          </h2>
          <p className="lede">
            Warm, thin air lets a shuttle fly further, so hot halls and hill towns need a slower number. Set your hall, then watch the same test hit flown with each speed. Every step up is a slightly heavier shuttle that carries about 40 cm further.
          </p>
        </div>

        <div className="speedset__bar">
          <div className="range">
            <div className="range__top">
              <label htmlFor="temp">Hall temperature</label>
              <output htmlFor="temp" className="range__val">
                {temp} °C
              </output>
            </div>
            <input id="temp" type="range" min="8" max="40" step="1" value={temp} onChange={(e) => setTemp(+e.target.value)} style={{ '--fill': ((temp - 8) / 32) * 100 + '%' }} />
            <div className="range__ends" aria-hidden="true">
              <span>8 °C</span>
              <span>40 °C</span>
            </div>
          </div>
          <fieldset className="seg">
            <legend>Altitude</legend>
            <label className={!high ? 'is-on' : ''}>
              <input type="radio" name="alt" checked={!high} onChange={() => setHigh(false)} />
              Below 1,000 m
            </label>
            <label className={high ? 'is-on' : ''}>
              <input type="radio" name="alt" checked={high} onChange={() => setHigh(true)} />
              Above 1,000 m
            </label>
          </fieldset>
        </div>

        <div className="speedset__grid">
          <figure className="speedset__court" ref={courtRef}>
            <svg ref={svgRef} viewBox={`${X0} 0 ${X1 - X0} 910`} role="img" aria-label={`Side view of a court. ${hits.map((h) => `Speed ${h.speed} lands ${h.hit.short >= 0 ? h.hit.short.toFixed(2) + ' m short of' : (-h.hit.short).toFixed(2) + ' m past'} the far back line after ${h.hit.time.toFixed(2)} seconds`).join('. ')}.`}>
              <rect className="speedset__zone" x={px(TEST_ZONE[0])} y={FLOOR - 14} width={px(TEST_ZONE[1] - TEST_ZONE[0])} height={14} />
              <line className="speedset__line" x1={X0} y1={FLOOR} x2={X1} y2={FLOOR} />
              <line className="speedset__line" x1={670} y1={FLOOR} x2={670} y2={FLOOR - 155} />
              <line className="speedset__line speedset__line--net" x1={670} y1={FLOOR - 155} x2={670} y2={FLOOR - 79} />
              <line className="speedset__line" x1={0} y1={FLOOR} x2={0} y2={FLOOR - 26} />
              <line className="speedset__line" x1={px(COURT_LENGTH)} y1={FLOOR} x2={px(COURT_LENGTH)} y2={FLOOR - 26} />
              {hits.map((h) => (
                <path key={h.speed} className={`speedset__arc ${h.speed === best ? 'is-best' : ''}`} d={toPath(h.hit.pts)} />
              ))}
              <path ref={arcRef} key={`${current.speed}-${hit.time}`} className="speedset__arc speedset__arc--on" d={toPath(hit.pts)} />
              {hits.map((h, i) => (
                <g key={h.speed} className={`speedset__land ${h.speed === current.speed ? 'is-on' : ''}`} transform={`translate(${px(h.hit.land)} ${FLOOR})`}>
                  <circle r="7" />
                  <text y={i % 2 ? 84 : 48} textAnchor="middle">
                    {h.speed}
                  </text>
                </g>
              ))}
              <text className="speedset__axis" x={X0 + 4} y={FLOOR + 136}>
                Your back line
              </text>
              <text className="speedset__axis" x={670} y={FLOOR + 136} textAnchor="middle">
                Net
              </text>
              {/* beside the zone, so the landed shuttle never covers it */}
              <text className="speedset__axis speedset__axis--zone" x={px(TEST_ZONE[0]) - 70} y={FLOOR - 22} textAnchor="end">
                Test zone
              </text>
              <text className="speedset__axis" x={px(COURT_LENGTH)} y={FLOOR + 136} textAnchor="middle">
                Far back line
              </text>
            </svg>
            <figcaption className="speedset__clock mono" aria-hidden="true">
              <span>Flight time</span>
              <strong ref={clockRef}>{hit.time.toFixed(2)} s</strong>
            </figcaption>
            <CourtCanvas className="speedset__gl" flight={flight} svgRef={svgRef} active={near} />
            {!flags.reduced && (
              <button type="button" className="btn btn--ghost btn--sm speedset__replay" onClick={() => setShot((n) => n + 1)}>
                Hit again
              </button>
            )}
          </figure>

          <div className="speedset__side">
            <p className="speedset__type-note">
              Tubes are numbered 75 to 79, traditionally the weight in grains.
              {stock.speeds.length > 0 && ` Aerovate makes ${stock.speeds.length > 1 ? 'speeds' : 'speed'} ${listOf(stock.speeds)}.`}
            </p>

            <fieldset className="speedset__picks" style={{ '--n': hits.length }}>
              <legend className="sr-only">Speed number</legend>
              {hits.map((h) => (
                <label key={h.speed} className={h.speed === current.speed ? 'is-on' : ''}>
                  <input
                    type="radio"
                    name="speeds-pick"
                    checked={h.speed === current.speed}
                    onChange={() => {
                      setPicked(h.speed)
                      setPickedFor(hallKey)
                    }}
                  />
                  <span className="speedset__pick-num">{h.label}</span>
                  <span className="speedset__pick-word">{h.word}</span>
                  {h.speed === best && <span className="speedset__pick-best mono">Yours</span>}
                </label>
              ))}
            </fieldset>

            <div className="speedset__read" aria-live="polite">
              <p className={`speedset__verdict is-${hit.verdict}`}>
                <strong>{name}.</strong> {verdict}
              </p>
              <dl className="speedset__stats">
                <div>
                  <dt>Flight time</dt>
                  <dd>{hit.time.toFixed(2)} s</dd>
                </div>
                <div>
                  <dt>Lands</dt>
                  <dd>{lands}</dd>
                </div>
                <div>
                  <dt>Top of the arc</dt>
                  <dd>{hit.peak.toFixed(1)} m up</dd>
                </div>
                <div>
                  <dt>Off the racket</dt>
                  <dd>
                    {Math.round(hit.launch * 3.6)} km/h, lands at {Math.round(hit.landing * 3.6)}
                  </dd>
                </div>
                <div>
                  <dt>Weight</dt>
                  <dd>{grams(current.speed).toFixed(2)} g</dd>
                </div>
                <div>
                  <dt>Suits halls at</dt>
                  <dd>
                    {suits}
                    {high ? ', above 1,000 m' : ''}
                  </dd>
                </div>
              </dl>
            </div>

            {stockNote.length > 0 && <p className="speedset__stock">{stockNote.join(' ')}</p>}
            {closest !== null ? (
              <a href="#shop" className="btn btn--primary" onClick={buy(closest)}>
                Shop speed {closest} shuttles
              </a>
            ) : (
              <Link className="btn btn--primary" href="/categories/feather-shuttlecocks">
                Shop feather shuttles
              </Link>
            )}
          </div>
        </div>
        <p className="speedset__note">
          Modelled flight: a full underhand hit from the back line, with air drag for a shuttle that falls at about 6.8 m/s at most. It turns cork-first a split second after the hit, and the drag of the skirt makes it fall almost straight down. Check it on court: hit a full underhand from your back line, and the right speed lands 530 to 990 mm short of the far back line.
        </p>
      </div>
    </section>
  )
}
