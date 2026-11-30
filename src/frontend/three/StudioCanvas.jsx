'use client'

import React, { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { Canvas, useFrame } from '@react-three/fiber'
import { PerspectiveCamera } from '@react-three/drei'
import { Shuttle, MODEL_HEIGHT } from './Shuttle.jsx'
import { Lights } from './Scene.jsx'

// The product page's 3D shuttle: one canvas of its own, turned by dragging or
// the arrow keys, drifting slowly when left alone. `explode` pulls it apart
// into cork, cap, threads and feathers the way the home page's anatomy does.

const TILT = 0.22
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

function Rig({ controlRef, variant, option, colour, label }) {
  const outer = useRef()
  const body = useRef()
  const explode = useRef(0)
  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    const c = controlRef.current
    if (!c.dragging) {
      c.vy *= Math.exp(-dt * 2.6)
      c.ry += c.vy * dt
      if (c.spin && !c.reduced) c.ry += dt * 0.4
      c.rx += (TILT - c.rx) * (1 - Math.exp(-dt * 1.6))
    }
    const target = c.explode ? 1 : 0
    explode.current += (target - explode.current) * (1 - Math.exp(-dt * (c.reduced ? 60 : 3.4)))
    const cam = state.camera
    const vh = 2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2) * cam.position.z
    const e = explode.current
    outer.current.scale.setScalar(((0.66 - e * 0.2) * vh) / MODEL_HEIGHT)
    outer.current.rotation.set(c.rx, 0, -0.16)
    outer.current.position.y = -0.1 + (c.reduced ? 0 : Math.sin(state.clock.elapsedTime * 1.1) * 0.05) + e * 0.12
    body.current.rotation.y = c.ry
  })
  return (
    <>
      <PerspectiveCamera makeDefault fov={30} position={[0, 0, 10]} />
      <Lights />
      <group ref={outer}>
        <group ref={body}>
          <Shuttle variant={variant} option={option} colour={colour} label={label} explodeRef={explode} />
        </group>
      </group>
    </>
  )
}

function webgl() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

export default function StudioCanvas({ variant, option, colour = 'Yellow', label, explode = false, spin = true, active = true, name, fallback }) {
  const [supported] = useState(webgl)
  const control = useRef({ ry: 0.6, rx: TILT, vy: 0, dragging: false, spin, explode, reduced: false })
  const drag = useRef(null)

  useEffect(() => {
    control.current.spin = spin
    control.current.explode = explode
  }, [spin, explode])
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const set = () => (control.current.reduced = mq.matches)
    set()
    mq.addEventListener('change', set)
    return () => mq.removeEventListener('change', set)
  }, [])

  if (!supported) return fallback ?? null

  const down = (e) => {
    if (e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { x: e.clientX, y: e.clientY, t: performance.now() }
    control.current.dragging = true
    control.current.vy = 0
  }
  const move = (e) => {
    const d = drag.current
    if (!d) return
    const now = performance.now()
    const dx = e.clientX - d.x
    const dy = e.clientY - d.y
    const c = control.current
    c.ry += dx * 0.011
    c.rx = clamp(c.rx + dy * 0.006, -0.7, 1.1)
    c.vy = (dx * 0.011) / Math.max(0.008, (now - d.t) / 1000)
    drag.current = { x: e.clientX, y: e.clientY, t: now }
  }
  const up = () => {
    drag.current = null
    control.current.dragging = false
    control.current.vy = clamp(control.current.vy, -6, 6)
  }
  const key = (e) => {
    const c = control.current
    const step = { ArrowLeft: [-0.35, 0], ArrowRight: [0.35, 0], ArrowUp: [0, -0.2], ArrowDown: [0, 0.2] }[e.key]
    if (!step) return
    e.preventDefault()
    c.ry += step[0]
    c.rx = clamp(c.rx + step[1], -0.7, 1.1)
  }

  return (
    <div
      className="studio__canvas"
      tabIndex={0}
      role="img"
      aria-roledescription="3D model"
      aria-label={`${name}, in 3D. Drag or use the arrow keys to turn it.`}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onLostPointerCapture={up}
      onKeyDown={key}
    >
      <Canvas dpr={[1, 1.75]} frameloop={active ? 'always' : 'never'} gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}>
        <Rig controlRef={control} variant={variant} option={option} colour={colour} label={label} />
      </Canvas>
    </div>
  )
}
