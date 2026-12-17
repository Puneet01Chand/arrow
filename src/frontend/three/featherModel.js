import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// The Aerovate feather shuttle's geometry, modelled on photos of the real one:
// wide cream quills, petal-cut vanes that close to a point at the tip, and two
// rows of cord laced in and out of the quills. Every part is built once, for the
// feather at angle 0 (pointing along +x), and instanced round the cork.

const TURN = 0.25 // how far each feather is twisted about its quill, radians
const VANE_FROM = 0.355 // where the vane starts, as a fraction of the feather

export const THREAD_AT = [0.13, 0.32] // the two cord rows, same fractions
export const VANE_HALF = 1.06 // the texture's half-width, cm

// Half-widths of the vane either side of the quill, from its base to the tip.
// `lead` is the edge that lies over the next feather, `trail` the one tucked under.
const T = [0, 0.04, 0.1, 0.2, 0.35, 0.5, 0.65, 0.75, 0.83, 0.91, 1]
const LEAD = [0.03, 0.22, 0.44, 0.7, 0.88, 0.98, 1.02, 0.99, 0.86, 0.55, 0.09]
const TRAIL = [0.03, 0.2, 0.4, 0.6, 0.76, 0.87, 0.94, 0.92, 0.8, 0.51, 0.09]

function along(table, t) {
  let i = 0
  while (i < T.length - 2 && t > T[i + 1]) i++
  const k = (t - T[i]) / (T[i + 1] - T[i])
  const p0 = table[Math.max(0, i - 1)], p1 = table[i], p2 = table[i + 1], p3 = table[Math.min(T.length - 1, i + 2)]
  return Math.max(0.02, 0.5 * (2 * p1 + (p2 - p0) * k + (2 * p0 - 5 * p1 + 4 * p2 - p3) * k * k + (3 * p1 - p0 - 3 * p2 + p3) * k * k * k))
}

const fraction = (t) => VANE_FROM + (1 - VANE_FROM) * t
const radiusAt = (dim, s) => dim.baseR + (dim.tipR - dim.baseR) * s

// Where the neighbours' edges cross a vane, as a position across its texture:
// on the outside the next feather's leading edge, on the inside the trailing one.
export const coverEdge = (dim, outside) => (t) => {
  const spacing = (radiusAt(dim, fraction(t)) * Math.PI * 2) / dim.count
  const w = outside ? spacing - along(LEAD, t) : -(spacing - along(TRAIL, t))
  return 0.5 + w / (2 * VANE_HALF)
}

// The quill's frame at a point along the feather: its axis position relative to
// the cork socket, the direction across the vane, and the outward normal.
function frame(dim, s) {
  const slope = (dim.tipR - dim.baseR) / dim.len, rise = dim.height / dim.len
  const turn = TURN * Math.min(1, Math.max(0, s / 0.4))
  const n = new THREE.Vector3(rise, -slope, 0)
  const z = new THREE.Vector3(0, 0, 1)
  return {
    at: new THREE.Vector3(slope * dim.len * s, dim.height * s, 0),
    across: z.clone().multiplyScalar(Math.cos(turn)).addScaledVector(n, -Math.sin(turn)),
    out: n.clone().multiplyScalar(Math.cos(turn)).addScaledVector(z, Math.sin(turn)),
  }
}

function surface(rows, cols, point, extra) {
  const pos = [], uv = [], col = [], idx = []
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const p = point(i / cols, j / rows)
      pos.push(p.x, p.y, p.z)
      const e = extra(i / cols, j / rows)
      if (e.uv) uv.push(...e.uv)
      if (e.col) col.push(...e.col)
    }
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const a = j * (cols + 1) + i, b = a + 1, c = a + cols + 1, d = c + 1
      idx.push(a, b, c, b, d, c)
    }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  if (uv.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  if (col.length) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

export function vaneGeometry(dim) {
  const across = (u, t) => (u < 0.5 ? along(TRAIL, t) * (1 - u * 2) : -along(LEAD, t) * (u * 2 - 1))
  return surface(
    36,
    10,
    (u, t) => {
      const f = frame(dim, fraction(t))
      const w = across(u, t)
      // barbs rise a little off the quill, then curl back towards the skirt
      const cup = 0.05 * Math.min(1, Math.abs(w) / 0.3) - 0.1 * w * w
      return f.at.addScaledVector(f.across, w).addScaledVector(f.out, cup)
    },
    (u, t) => ({ uv: [0.5 + across(u, t) / (2 * VANE_HALF), t] })
  )
}

// Cross-section of a quill: flat-sided, with a groove down its outer face.
const SECTION = [
  [0.0, 0.62], [0.3, 0.98], [0.72, 0.92], [1, 0.45], [1, -0.45], [0.66, -0.95],
  [0, -1], [-0.66, -0.95], [-1, -0.45], [-1, 0.45], [-0.72, 0.92], [-0.3, 0.98], [0.0, 0.62],
]
// [fraction, half-width, half-thickness]; the last rows are the clear glue bead
const QUILL = [
  [-0.04, 0.14, 0.12], [0.05, 0.155, 0.125], [0.2, 0.15, 0.12], [0.34, 0.135, 0.11], [0.5, 0.1, 0.092],
  [0.75, 0.066, 0.07], [0.97, 0.04, 0.046], [0.985, 0.05, 0.055], [1.0, 0.046, 0.05], [1.007, 0.004, 0.004],
]

export function quillGeometry(dim) {
  const base = new THREE.Color('#d9d09c'), tip = new THREE.Color('#f3f0de'), bead = new THREE.Color('#ffffff')
  const c = new THREE.Color()
  const rows = QUILL.length - 1
  return surface(
    rows,
    SECTION.length - 1,
    (u, v) => {
      const [s, a, b] = QUILL[Math.round(v * rows)]
      const [x, y] = SECTION[Math.round(u * (SECTION.length - 1))]
      const f = frame(dim, s)
      return f.at.addScaledVector(f.across, -x * a).addScaledVector(f.out, y * b)
    },
    (u, v) => {
      const s = QUILL[Math.round(v * rows)][0]
      const groove = Math.round(u * (SECTION.length - 1)) % (SECTION.length - 1) === 0 && s < 0.97
      if (s > 0.97) c.copy(bead)
      else c.lerpColors(base, tip, Math.min(1, Math.max(0, s) / 0.8)).multiplyScalar(groove ? 0.72 : 1)
      return { col: [c.r, c.g, c.b] }
    }
  )
}

// The quill's half-width and half-thickness at a point along the feather.
function quillSize(s) {
  let i = 0
  while (i < QUILL.length - 2 && s > QUILL[i + 1][0]) i++
  const [s0, a0, b0] = QUILL[i], [s1, a1, b1] = QUILL[i + 1]
  const k = Math.min(1, Math.max(0, (s - s0) / (s1 - s0)))
  return [a0 + (a1 - a0) * k, b0 + (b1 - b0) * k]
}

const CORD_R = 0.046 // the finished cord, cm
const PLY_R = 0.032 // each of its two strands
const PLY_OFF = CORD_R - PLY_R // strands pressed well into each other, as the glue sets them
const PLY_PITCH = 0.17 // cm of cord per full twist of the two strands

// One cord row, as the real one is tied: a two-ply twisted cord that runs
// straight from quill to quill and takes one full wrap round each quill on the
// way (over the face, round the back, over the face again), so it shows a
// doubled bump outside and a collar on every quill inside. It sits at y = 0.
export function cordGeometry(dim, s) {
  const r = radiusAt(dim, s)
  const [a, b] = quillSize(s)
  const f = frame(dim, s)
  const axis = new THREE.Vector3(dim.tipR - dim.baseR, dim.height, 0).normalize()
  const hug = CORD_R * 0.8 // the cord bites into the quill and its glue a little
  const lift = CORD_R * 1.1 // how far the two outside passes sit apart along the quill
  const round = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.6) // flat-sided quill, rounded corners

  const core = []
  const WRAP = 30
  for (let i = 0; i < dim.count; i++) {
    const phi = (i / dim.count) * Math.PI * 2
    const c = Math.cos(phi), sn = Math.sin(phi)
    const turn = (v) => new THREE.Vector3(v.x * c - v.z * sn, v.y, v.x * sn + v.z * c)
    const centre = turn(new THREE.Vector3(r, 0, 0))
    const across = turn(f.across), out = turn(f.out), up = turn(axis)
    const jitter = 0.008 * Math.sin(i * 7.3 + s * 31) // hand-tied: no two wraps sit quite level
    // θ from the near edge (-π/2), over the face, round the back and over the
    // face again to the far edge (5π/2); u runs 0..1 along it.
    for (let j = 0; j <= WRAP; j++) {
      const u = j / WRAP
      const th = -Math.PI / 2 + u * 3 * Math.PI
      const h = -lift * Math.sin(2 * Math.PI * u) / Math.sin(Math.PI / 3) / 2 + jitter
      core.push(
        centre.clone()
          .addScaledVector(across, (a + hug) * round(Math.sin(th)))
          .addScaledVector(out, (b + hug) * round(Math.cos(th)))
          .addScaledVector(up, h)
      )
    }
  }
  // Drop the doubled points where one wrap's end meets the next one's start, then
  // add the straight runs across each gap.
  const path = []
  const per = WRAP + 1
  for (let i = 0; i < dim.count; i++) {
    for (let j = 0; j < per; j++) path.push(core[i * per + j])
    const from = core[i * per + WRAP], to = core[((i + 1) % dim.count) * per]
    for (const k of [0.25, 0.5, 0.75]) path.push(from.clone().lerp(to, k))
  }
  const curve = new THREE.CatmullRomCurve3(path, true, 'centripetal')

  // Twist two strands round the cord's centre line.
  const length = curve.getLength()
  const twists = Math.round(length / PLY_PITCH)
  const steps = twists * 10
  const { normals, binormals } = curve.computeFrenetFrames(steps, true)
  const strand = (start) => {
    const pts = []
    for (let k = 0; k < steps; k++) {
      const ang = start + (k / steps) * twists * Math.PI * 2
      pts.push(
        curve.getPointAt(k / steps)
          .addScaledVector(normals[k], PLY_OFF * Math.cos(ang))
          .addScaledVector(binormals[k], PLY_OFF * Math.sin(ang))
      )
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), steps, PLY_R, 6, true)
  }
  return mergeGeometries([strand(0), strand(Math.PI)])
}

// Beads of glue where the quills enter the cork.
export function glueGeometry(dim) {
  const drops = []
  for (let i = 0; i < dim.count * 2; i++) {
    const phi = (i / (dim.count * 2)) * Math.PI * 2
    const j = Math.sin(i * 12.9) * 0.5 + 0.5
    const g = new THREE.SphereGeometry(1, 8, 6)
    g.scale(0.1 + j * 0.05, 0.05 + j * 0.05, 0.13)
    g.rotateY(-phi)
    const r = dim.baseR + (i % 2 ? 0.02 : -0.13)
    g.translate(r * Math.cos(phi), dim.corkTop, r * Math.sin(phi))
    drops.push(g)
  }
  return mergeGeometries(drops)
}

// The white cover over the cork's nose, mapped as if seen from below.
export function coverGeometry(profile) {
  const g = new THREE.LatheGeometry(profile, 72)
  const p = g.attributes.position, uv = g.attributes.uv
  const run = [0]
  for (let i = 1; i < profile.length; i++) run.push(run[i - 1] + profile[i].distanceTo(profile[i - 1]))
  const max = run[run.length - 1] * 2
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i))
    const d = run[i % profile.length] / max
    uv.setXY(i, 0.5 + d * Math.cos(a), 0.5 + d * Math.sin(a))
  }
  return g
}
