'use client'

import React, { useRef } from 'react'
import * as THREE from 'three'
import { Canvas, useFrame } from '@react-three/fiber'
import { PerspectiveCamera } from '@react-three/drei'
import { Shuttle, MODEL_HEIGHT, PIVOT_Y } from './Shuttle.jsx'
import { Lights } from './Scene.jsx'

// The speed guide's shuttle, on a canvas of its own inside the court figure.
// It scrolls with the page like the court drawing under it; the page-wide
// canvas is fixed and redrawn a frame after a scroll, so a shuttle drawn there
// trails the court when the page moves fast.
//
// `flight` is a ref the section writes: where the shuttle is on the court
// (x, y in the court SVG's units), which way the cork points (rz), its spin,
// and, while a hit is in the air, update(now, dt), called here each frame just
// before drawing so the line, the stopwatch and the shuttle move together.

const TILT = 0.15

function Rig({ flight, svgRef }) {
  const outer = useRef()
  const body = useRef()
  useFrame((state, dt) => {
    const f = flight.current
    f.update?.(performance.now(), Math.min(dt, 0.05))
    const g = outer.current
    const svg = svgRef.current
    const ctm = svg?.getScreenCTM()
    const canvas = state.gl.domElement.getBoundingClientRect()
    if (!ctm || !canvas.width || !canvas.height) {
      g.visible = false
      return
    }
    // SVG point -> place on this canvas. Both rects move with the page together.
    const sx = ctm.a * f.x + ctm.c * f.y + ctm.e - canvas.left
    const sy = ctm.b * f.x + ctm.d * f.y + ctm.f - canvas.top
    const cam = state.camera
    const vh = 2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2) * cam.position.z
    const vw = vh * cam.aspect
    g.visible = true
    g.position.set((sx / canvas.width - 0.5) * vw, (0.5 - sy / canvas.height) * vh, 0)
    g.scale.setScalar(Math.min(0.13 * vh, 0.075 * vw) / MODEL_HEIGHT)
    g.rotation.set(TILT, 0, f.rz)
    body.current.rotation.y = f.spin
  })
  return (
    <>
      <PerspectiveCamera makeDefault fov={30} position={[0, 0, 10]} />
      <Lights />
      <group ref={outer} visible={false}>
        {/* the cork's tip sits on the flight path, so it leads and lands on the floor */}
        <group position={[0, -PIVOT_Y - 0.2, 0]}>
          <group ref={body}>
            <Shuttle variant="tournament" option="77" />
          </group>
        </group>
      </group>
    </>
  )
}

export default function CourtCanvas({ flight, svgRef, active, className }) {
  return (
    <Canvas
      className={className}
      dpr={[1, 1.75]}
      frameloop={active ? 'always' : 'never'}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      aria-hidden="true"
    >
      <Rig flight={flight} svgRef={svgRef} />
    </Canvas>
  )
}
