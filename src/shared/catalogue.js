// Shared constants for the 3D home page: the cart's per-line cap, club tiers
// and the speed guide's temperature table. Products and prices live in the
// store catalogue (src/data/products.ts, then Firebase via Admin → Products).
// Pure JS: no React, no browser or Node APIs.

// Most tubes of one line/option a single cart line may hold (the stepper's cap).
export const MAX_QTY_PER_LINE = 20

export const CLUB_TIERS = [
  { tubes: '10 tubes', price: 1349 },
  { tubes: '25 tubes', price: 1289 },
  { tubes: '50 tubes or more', price: 1229 },
]

export const rupees = (n) => '₹' + n.toLocaleString('en-IN')

// Speed from hall temperature (°C) and altitude, after the common
// temperature grades printed on feather tubes. Hill towns take one step slower.
export function speedFor(temp, high) {
  let s
  if (temp >= 33) s = 75
  else if (temp >= 27) s = 76
  else if (temp >= 22) s = 77
  else if (temp >= 17) s = 78
  else s = 79
  if (high) s -= 1
  return Math.max(75, s)
}

export const SPEED_WORDS = { 75: 'Slow', 76: 'Quite slow', 77: 'Medium', 78: 'Quite fast', 79: 'Fast' }
