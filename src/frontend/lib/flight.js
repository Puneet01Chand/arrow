// A modelled test hit: a full underhand clear from one back line, flown with
// quadratic air drag. It explains the speed numbers; it is not a lab measurement.
//
// A feather shuttle falls at about 6.8 m/s at most (its terminal speed). The
// speed number on a tube is traditionally its weight in grains, so a higher
// number is a slightly heavier shuttle with a slightly higher terminal speed,
// and it carries further. Warm or thin air drags less and does the same.
//
// The model takes the hall's air as a whole speed band, so the number the speed
// guide picks always lands in the test zone (530 to 990 mm short of the far
// back line) and each step either side lands about 0.4 m long or short.

const G = 9.81
const COURT = 13.4 // m, back line to back line
const ZONE = [COURT - 0.99, COURT - 0.53]
const TARGET = (ZONE[0] + ZONE[1]) / 2
const ANGLE = (40 * Math.PI) / 180
const HEIGHT = 1.0 // m, contact height of an underhand hit
const VT = 6.8 // m/s, terminal speed of a medium feather shuttle
const STEP = 0.018 // share of terminal speed one speed number adds
const DT = 0.002
const EVERY = 5 // keep every fifth step: a point each 10 ms of flight

// Seconds between the kept points of a flight (the last one is the landing,
// which comes sooner).
export const SAMPLE_DT = DT * EVERY

export const SPEEDS = [75, 76, 77, 78, 79]
export const GRAIN = 0.06479891 // g
export const grams = (speed) => speed * GRAIN

// Hall temperature bands (°C) behind speedFor in src/shared/catalogue.js.
const BANDS = [
  [-Infinity, 17, 79],
  [17, 22, 78],
  [22, 27, 77],
  [27, 33, 76],
  [33, Infinity, 75],
]

// The speed the hall's air calls for, as a decimal: its band's number, nudged
// by where the temperature sits inside the band. A hill town is a band slower.
export function idealSpeed(temp, high) {
  const [lo0, hi0, speed] = BANDS.find(([lo, hi]) => temp >= lo && temp < hi)
  const lo = Number.isFinite(lo0) ? lo0 : hi0 - 5
  const hi = Number.isFinite(hi0) ? hi0 : lo0 + 6
  const frac = Math.min(1, Math.max(0, (temp - lo) / (hi - lo)))
  return speed + 0.45 - 0.9 * frac - (high ? 1 : 0)
}

function fly(vt, launch, keep) {
  let x = 0
  let y = HEIGHT
  let vx = launch * Math.cos(ANGLE)
  let vy = launch * Math.sin(ANGLE)
  let t = 0
  let peak = y
  const pts = keep ? [[x, y]] : null
  let n = 0
  while (y > 0 && t < 8) {
    const v = Math.hypot(vx, vy)
    const k = G / (vt * vt)
    vx -= k * v * vx * DT
    vy -= (G + k * v * vy) * DT
    // step back to the floor on the last step
    const nx = x + vx * DT
    const ny = y + vy * DT
    if (ny <= 0) {
      const f = y / (y - ny)
      x += (nx - x) * f
      t += DT * f
      y = 0
    } else {
      x = nx
      y = ny
      t += DT
    }
    peak = Math.max(peak, y)
    if (keep && (++n % EVERY === 0 || y === 0)) pts.push([x, y])
  }
  return { land: x, time: t, peak, pts, landing: Math.hypot(vx, vy) }
}

// The racket speed that puts a medium shuttle in the middle of the test zone.
// Found once.
let launched = 0
function launchFor() {
  if (launched) return launched
  let lo = 10
  let hi = 200
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2
    if (fly(VT, mid, false).land < TARGET) lo = mid
    else hi = mid
  }
  return (launched = (lo + hi) / 2)
}

const cache = new Map()

// The test hit for a shuttle of `speed` in a hall whose air calls for `ideal`.
// Distances in metres, times in seconds, speeds in m/s.
export function testHit(speed, ideal) {
  const off = Math.round((speed - ideal) * 100) / 100
  if (cache.has(off)) return cache.get(off)
  const launch = launchFor()
  const hit = fly(VT * (1 + STEP * off), launch, true)
  const short = COURT - hit.land // how far short of the far back line it lands
  const result = {
    ...hit,
    launch,
    short,
    verdict: hit.land < ZONE[0] ? 'short' : hit.land > ZONE[1] ? 'long' : 'in',
    miss: hit.land < ZONE[0] ? ZONE[0] - hit.land : hit.land > ZONE[1] ? hit.land - ZONE[1] : 0,
  }
  cache.set(off, result)
  return result
}

export const COURT_LENGTH = COURT
export const TEST_ZONE = ZONE
