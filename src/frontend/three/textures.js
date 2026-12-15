import * as THREE from 'three'
import { MARK_PATH, MARK_VIEWBOX } from '@/data/brand-mark'

// All surface detail is drawn on canvases at load, so the page needs no image files.

const cache = new Map()
const memo = (key, make) => {
  if (!cache.has(key)) cache.set(key, make())
  return cache.get(key)
}

function rng(seed) {
  let s = seed >>> 0 || 1
  return () => {
    s ^= s << 13
    s ^= s >>> 17
    s ^= s << 5
    return ((s >>> 0) % 100000) / 100000
  }
}

function tex(canvas, { repeat = false, srgb = true } = {}) {
  const t = new THREE.CanvasTexture(canvas)
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.needsUpdate = true
  return t
}

// The vane's surface: fine barbs sweeping from the quill out towards the tip.
// The outline itself is cut in geometry (see featherModel.js), so this is an
// opaque sheet with x across the vane (the quill at 0.5) and y = 0 at its base.
// `edge(t)` gives where the neighbouring feather's edge crosses this one, as a
// 0..1 position across the sheet, and `side` which way it covers it: the vane
// sits in its soft shadow there.
export function vaneTexture(key, edge, side) {
  return memo('vane-' + key, () => {
    const w = 512, h = 1024
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    const g = c.getContext('2d')
    g.fillStyle = '#f6f6f2'
    g.fillRect(0, 0, w, h)
    barbs(g, w, h, 'rgba(112,116,116,0.2)', 'rgba(255,255,255,0.5)')
    // warmer beside the quill, where the barbs are thickest
    const warm = g.createLinearGradient(0, 0, w, 0)
    warm.addColorStop(0.4, 'rgba(226,222,196,0)')
    warm.addColorStop(0.5, 'rgba(226,222,196,0.55)')
    warm.addColorStop(0.6, 'rgba(226,222,196,0)')
    g.fillStyle = warm
    g.fillRect(0, 0, w, h)
    for (let y = 0; y < h; y += 4) {
      const x = edge(1 - y / h) * w
      const soft = g.createLinearGradient(x - side * 70, 0, x, 0)
      soft.addColorStop(0, 'rgba(86,92,90,0)')
      soft.addColorStop(1, 'rgba(86,92,90,0.42)')
      g.fillStyle = soft
      if (side > 0) g.fillRect(x - 70, y, w - x + 70, 4)
      else g.fillRect(0, y, x + 70, 4)
    }
    return tex(c)
  })
}

// The same barbs as a height map, so they catch the light as the shuttle turns.
export function vaneBump() {
  return memo('vane-bump', () => {
    const w = 512, h = 1024
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    const g = c.getContext('2d')
    g.fillStyle = '#808080'
    g.fillRect(0, 0, w, h)
    barbs(g, w, h, 'rgba(0,0,0,0.6)', 'rgba(255,255,255,0.6)')
    return tex(c, { srgb: false })
  })
}

function barbs(g, w, h, dark, light) {
  const r = rng(7)
  const rise = w * 0.36
  for (let y = -rise; y < h + rise; y += 8) {
    const j = (r() - 0.5) * 1.6
    for (const [ink, dy] of [[dark, 0], [light, 3.4]]) {
      g.strokeStyle = ink
      g.lineWidth = 2.6
      g.beginPath()
      g.moveTo(0, y + j + dy - rise)
      g.quadraticCurveTo(w * 0.28, y + j + dy - rise * 0.62, w / 2, y + j + dy)
      g.quadraticCurveTo(w * 0.72, y + j + dy - rise * 0.62, w, y + j + dy - rise)
      g.stroke()
    }
  }
}

export function corkTexture() {
  return memo('cork', () => {
    const s = 256
    const c = document.createElement('canvas')
    c.width = c.height = s
    const g = c.getContext('2d')
    g.fillStyle = '#b98d64'
    g.fillRect(0, 0, s, s)
    const r = rng(3)
    for (let i = 0; i < 2600; i++) {
      const x = r() * s, y = r() * s, rad = 0.4 + r() * 2.2
      const l = r()
      g.fillStyle = l > 0.6 ? `rgba(90,58,34,${0.25 + r() * 0.4})` : `rgba(226,190,150,${0.18 + r() * 0.3})`
      g.beginPath()
      g.arc(x, y, rad, 0, Math.PI * 2)
      g.fill()
    }
    return tex(c, { repeat: true })
  })
}

export function leatherTexture() {
  return memo('leather', () => {
    const s = 256
    const c = document.createElement('canvas')
    c.width = c.height = s
    const g = c.getContext('2d')
    g.fillStyle = '#f1efe8'
    g.fillRect(0, 0, s, s)
    const r = rng(11)
    for (let i = 0; i < 900; i++) {
      g.strokeStyle = `rgba(150,140,120,${0.04 + r() * 0.07})`
      g.lineWidth = 0.6
      const x = r() * s, y = r() * s
      g.beginPath()
      g.moveTo(x, y)
      g.lineTo(x + (r() - 0.5) * 18, y + (r() - 0.5) * 6)
      g.stroke()
    }
    return tex(c, { repeat: true })
  })
}

// The white cover on the cork: short broken creases that flow round the nose
// like a fingerprint. Mapped from below (see coverGeometry), so nothing pinches
// at the tip.
export function coverTexture(kind = 'map') {
  return memo('cover-' + kind, () => {
    const s = 1024
    const c = document.createElement('canvas')
    c.width = c.height = s
    const g = c.getContext('2d')
    const bump = kind === 'bump'
    g.fillStyle = bump ? '#909090' : '#f5f5f3'
    g.fillRect(0, 0, s, s)
    g.lineCap = 'round'
    const r = rng(23)
    const step = 11
    for (let gy = 0; gy < s; gy += step * 0.72)
      for (let gx = 0; gx < s; gx += step * 1.5) {
        const x = gx + r() * step * 1.5, y = gy + r() * step * 0.7
        const a = 0.35 + 0.7 * Math.sin(x * 0.0046 + 0.6) + 0.6 * Math.cos(y * 0.0052 + x * 0.0016)
        const L = 6 + r() * 12
        const dx = Math.cos(a) * L, dy = Math.sin(a) * L
        const bx = -Math.sin(a) * 2.4, by = Math.cos(a) * 2.4
        const k = 0.45 + r() * 0.55
        for (const [ink, o] of bump
          ? [[`rgba(0,0,0,${0.62 * k})`, 0], [`rgba(255,255,255,${0.5 * k})`, 1.3]]
          : [[`rgba(120,122,124,${0.26 * k})`, 0], [`rgba(255,255,255,${0.5 * k})`, 1.3]]) {
          g.strokeStyle = ink
          g.lineWidth = 2.1
          g.beginPath()
          g.moveTo(x - dx / 2 + bx * o, y - dy / 2 + by * o)
          g.quadraticCurveTo(x + bx * (o + 0.5), y + by * (o + 0.5), x + dx / 2 + bx * o, y + dy / 2 + by * o)
          g.stroke()
        }
      }
    return tex(c, { srgb: !bump })
  })
}

// The round sticker inside the skirt. Each range has its own colour, taken from
// product photos: AR No. 3 grey, No. 7 navy, No. 9 green. A range without a
// photo yet gets the navy one.
const STICKER = { 3: '#4a484b', 7: '#1a1e7c', 9: '#04764c' }

// The sticker's squared lettering, as strokes in a 10 x 10 box (y down).
const GLYPH = {
  A: [[0, 10, 5, 0, 10, 10]],
  E: [[10, 0, 1, 0, 0, 1, 0, 9, 1, 10, 10, 10], [0, 5, 8, 5]],
  N: [[0, 10, 0, 0, 10, 10, 10, 0]],
  O: [[1.5, 0, 8.5, 0, 10, 1.5, 10, 8.5, 8.5, 10, 1.5, 10, 0, 8.5, 0, 1.5, 1.5, 0]],
  R: [[0, 10, 0, 0, 8.5, 0, 10, 1.5, 10, 4.5, 8.5, 6, 0, 6], [5, 6, 10, 10]],
  T: [[0, 0, 10, 0], [5, 0, 5, 10]],
  V: [[0, 0, 5, 10, 10, 0]],
  0: [[1.5, 0, 8.5, 0, 10, 1.5, 10, 8.5, 8.5, 10, 1.5, 10, 0, 8.5, 0, 1.5, 1.5, 0]],
  1: [[2, 2, 5, 0, 5, 10]],
  2: [[0, 0, 8.5, 0, 10, 1.5, 10, 3.5, 8.5, 5, 1.5, 5, 0, 6.5, 0, 10, 10, 10]],
  3: [[0, 0, 8.5, 0, 10, 1.5, 10, 8.5, 8.5, 10, 0, 10], [2, 5, 10, 5]],
  4: [[8, 10, 8, 0, 0, 7, 10, 7]],
  5: [[10, 0, 0, 0, 0, 4.5, 8.5, 4.5, 10, 6, 10, 8.5, 8.5, 10, 0, 10]],
  6: [[9, 0, 1.5, 0, 0, 1.5, 0, 8.5, 1.5, 10, 8.5, 10, 10, 8.5, 10, 6, 8.5, 4.5, 0, 4.5]],
  7: [[0, 0, 10, 0, 4, 10]],
  8: [[1.5, 0, 8.5, 0, 10, 1.5, 10, 8.5, 8.5, 10, 1.5, 10, 0, 8.5, 0, 1.5, 1.5, 0], [0, 5, 10, 5]],
  9: [[1, 10, 8.5, 10, 10, 8.5, 10, 1.5, 8.5, 0, 1.5, 0, 0, 1.5, 0, 4, 1.5, 5.5, 10, 5.5]],
}

function lettering(g, text, cx, y, { w, h, gap, line }) {
  const widths = [...text].map((ch) => (ch === ' ' ? w * 0.4 : ch === '.' ? line : w))
  const total = widths.reduce((a, b) => a + b, 0) + gap * (text.length - 1)
  let x = cx - total / 2
  g.lineWidth = line
  g.lineJoin = 'round'
  g.lineCap = 'butt'
  ;[...text].forEach((ch, i) => {
    if (ch === '.') g.fillRect(x, y + h - line * 0.5, line * 1.1, line * 1.1)
    for (const p of GLYPH[ch] ?? []) {
      g.beginPath()
      for (let k = 0; k < p.length; k += 2) g.lineTo(x + (p[k] / 10) * w, y + (p[k + 1] / 10) * h)
      g.stroke()
    }
    x += widths[i] + gap
  })
}

export function stickerTexture(label) {
  return memo('sticker-' + label, () => {
    const s = 512
    const c = document.createElement('canvas')
    c.width = c.height = s
    const g = c.getContext('2d')
    const number = label.match(/NO\.?\s*(\d+)/i)?.[1]
    g.fillStyle = STICKER[number] ?? STICKER[7]
    g.fillRect(0, 0, s, s)
    g.fillStyle = g.strokeStyle = '#ffffff'
    const k = 160 / MARK_VIEWBOX.width
    g.save()
    g.translate(s / 2 - 84, 52)
    g.scale(k, k)
    g.fill(new Path2D(MARK_PATH), 'evenodd')
    g.restore()
    lettering(g, 'AEROVATE', s / 2, 226, { w: 15, h: 17, gap: 7, line: 3.4 })
    if (number) {
      lettering(g, 'AR NO.', s / 2, 282, { w: 50, h: 52, gap: 15, line: 12 })
      lettering(g, number, s / 2, 372, { w: 46, h: 62, gap: 14, line: 16 })
    } else {
      g.font = '800 46px Archivo, system-ui, sans-serif'
      g.textAlign = 'center'
      g.fillText(label, s / 2, 330, s * 0.8)
    }
    return tex(c)
  })
}

// The printed band round the nylon shuttle's cork.
export function bandTexture(text, ink = '#1f6e4b', paper = '#f4f3ee') {
  return memo('band-' + text + ink + paper, () => {
    const w = 1024, h = 96
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    const g = c.getContext('2d')
    g.fillStyle = paper
    g.fillRect(0, 0, w, h)
    g.fillStyle = ink
    g.fillRect(0, 6, w, 7)
    g.fillRect(0, h - 13, w, 7)
    g.font = '800 40px Archivo, system-ui, sans-serif'
    g.textBaseline = 'middle'
    const unit = text + '   ·   '
    const uw = g.measureText(unit).width
    for (let x = 0; x < w + uw; x += uw) g.fillText(unit, x, h / 2 + 1)
    const t = tex(c)
    t.wrapS = THREE.RepeatWrapping
    return t
  })
}

// Nylon skirt: ribs low down, an open diamond mesh above, a solid rim at the top.
export function nylonTexture() {
  return memo('nylon', () => {
    const w = 1024, h = 512
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    const g = c.getContext('2d')
    g.clearRect(0, 0, w, h)
    g.fillStyle = '#ffffff'
    // canvas top = skirt rim
    g.fillRect(0, 0, w, 34)
    // diamond mesh between rim and ribs
    g.lineWidth = 7
    g.strokeStyle = '#ffffff'
    const cells = 32
    const cw = w / cells
    const top = 34, bottom = h * 0.62
    for (let i = -cells; i < cells * 2; i++) {
      g.beginPath()
      g.moveTo(i * cw, top)
      g.lineTo(i * cw + (bottom - top) * 0.55, bottom)
      g.stroke()
      g.beginPath()
      g.moveTo(i * cw, top)
      g.lineTo(i * cw - (bottom - top) * 0.55, bottom)
      g.stroke()
    }
    g.fillRect(0, bottom - 8, w, 22)
    // ribs down to the cork
    const ribs = 16
    for (let i = 0; i < ribs; i++) {
      const x = (i + 0.5) * (w / ribs)
      g.fillRect(x - 9, bottom, 18, h - bottom)
    }
    g.fillRect(0, h - 40, w, 40)
    const t = tex(c)
    t.wrapS = THREE.RepeatWrapping
    return t
  })
}
