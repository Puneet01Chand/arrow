import React, { forwardRef, useImperativeHandle, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { bandTexture, corkTexture, coverTexture, leatherTexture, nylonTexture, stickerTexture, vaneBump, vaneTexture } from './textures.js'
import { THREAD_AT, cordGeometry, coverEdge, coverGeometry, glueGeometry, quillGeometry, vaneGeometry } from './featherModel.js'

// A shuttlecock built to the Laws of Badminton, in centimetres:
// 16 feathers 6.6 cm long, tips on a 6.6 cm circle, cork base 2.64 cm across.
// The feather shuttle copies the real Aerovate one: plain black tape round a
// white cork, cream quills, white cord and the range's sticker inside the skirt.
export const DIM = {
  corkR: 1.32,
  corkTop: 2.48,
  capTop: 1.42, // nylon: the cap stops lower, under a printed band
  tapeFrom: 1.8, // feather: the white cover runs up to the black tape
  baseR: 1.1,
  tipR: 3.3,
  len: 6.6,
  count: 16,
}
DIM.height = Math.sqrt(DIM.len ** 2 - (DIM.tipR - DIM.baseR) ** 2)
export const MODEL_HEIGHT = DIM.corkTop + DIM.height // about 8.7
export const PIVOT_Y = -3.9 // turns about a point a little below the middle, like the real thing

const CAP_INK = { Green: '#2a9a55', Blue: '#2f6fd6', Red: '#d8432f' }
const SKIRT = { Yellow: '#e9f43c', White: '#f3f3ee' }

const UP = new THREE.Vector3(0, 1, 0)
export const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

function corkProfile(r, top, steps = 18) {
  const pts = []
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * (Math.PI / 2)
    pts.push(new THREE.Vector2(Math.max(0.0001, r * Math.sin(a)), r - r * Math.cos(a)))
  }
  pts.push(new THREE.Vector2(r * 0.99, top - 0.06))
  pts.push(new THREE.Vector2(r * 0.95, top))
  pts.push(new THREE.Vector2(0.0001, top - 0.03))
  return pts
}

function capProfile(r, top, steps = 18) {
  const pts = []
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * (Math.PI / 2)
    const y = r - r * Math.cos(a)
    if (y > top) break
    pts.push(new THREE.Vector2(Math.max(0.0001, (r + 0.025) * Math.sin(a)), y - 0.02))
  }
  // short steps up the straight side keep the cover's grain even
  for (let y = r + 0.12; y < top; y += 0.12) pts.push(new THREE.Vector2(r + 0.025, y))
  pts.push(new THREE.Vector2(r + 0.025, top))
  return pts
}

export const Shuttle = forwardRef(function Shuttle(
  { variant = 'feather', option, colour = 'Yellow', label = 'AR NO. 7', explodeRef, lagGroupRef, onAnchors },
  ref
) {
  const nylon = variant === 'training'
  const root = useRef()
  const cap = useRef()
  const cork = useRef()
  const threads = useRef([])
  const feathers = useRef([]) // instanced: quills, vane outsides, vane insides
  const featherGroup = useRef()
  const anchors = useRef({})

  useImperativeHandle(ref, () => root.current)

  const mats = useMemo(() => {
    const cm = corkTexture().clone()
    cm.needsUpdate = true
    cm.repeat.set(3, 1)
    const cork = new THREE.MeshStandardMaterial({ map: cm, roughness: 0.95 })
    if (nylon) {
      const leather = leatherTexture().clone()
      leather.needsUpdate = true
      leather.repeat.set(4, 1)
      return {
        cork,
        cap: new THREE.MeshPhysicalMaterial({ map: leather, roughness: 0.48, clearcoat: 0.35, clearcoatRoughness: 0.5 }),
        band: new THREE.MeshStandardMaterial({ map: bandTexture(label, CAP_INK[option] || '#2C8A5E'), roughness: 0.55 }),
        skirt: new THREE.MeshPhysicalMaterial({
          alphaMap: nylonTexture(),
          alphaTest: 0.5,
          alphaToCoverage: true,
          color: SKIRT[colour] || SKIRT.Yellow,
          side: THREE.DoubleSide,
          roughness: 0.38,
          clearcoat: 0.6,
        }),
      }
    }
    const vane = (outside) => {
      const map = vaneTexture(outside ? 'outside' : 'inside', coverEdge(DIM, outside), outside ? 1 : -1)
      return new THREE.MeshPhysicalMaterial({
        map,
        bumpMap: vaneBump(),
        bumpScale: outside ? 1.2 : 0.6,
        side: outside ? THREE.FrontSide : THREE.BackSide,
        roughness: 0.6,
        sheen: 0.5,
        sheenRoughness: 0.4,
        sheenColor: new THREE.Color('#ffffff'),
        // feathers let light through, so the shaded side never goes dark
        emissive: '#e9ece6',
        emissiveMap: map,
        emissiveIntensity: 0.14,
      })
    }
    return {
      cork,
      cap: new THREE.MeshPhysicalMaterial({
        map: coverTexture('map'),
        bumpMap: coverTexture('bump'),
        bumpScale: 2.2,
        roughness: 0.5,
        clearcoat: 0.2,
        clearcoatRoughness: 0.45,
      }),
      band: new THREE.MeshPhysicalMaterial({ color: '#0b0c0e', roughness: 0.34, clearcoat: 0.8, clearcoatRoughness: 0.16, envMapIntensity: 1.5 }),
      sticker: new THREE.MeshPhysicalMaterial({ map: stickerTexture(label), color: '#c4c4c4', roughness: 0.7, specularIntensity: 0.12, envMapIntensity: 0.6 }),
      glue: new THREE.MeshPhysicalMaterial({ color: '#dcc7a0', roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.1 }),
      quill: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, clearcoat: 0.3, clearcoatRoughness: 0.35 }),
      vaneOut: vane(true),
      vaneIn: vane(false),
      // white cotton cord soaked in clear glue: bright, slightly glossy
      thread: new THREE.MeshPhysicalMaterial({ color: '#f7f5ec', roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.18, sheen: 0.4, sheenRoughness: 0.5, sheenColor: new THREE.Color('#ffffff') }),
    }
  }, [nylon, option, colour, label])

  const geo = useMemo(() => {
    const { corkR, corkTop, capTop, tapeFrom, tipR, height } = DIM
    const g = { cork: new THREE.LatheGeometry(corkProfile(corkR, corkTop), 72), threads: [] }
    if (nylon) {
      const pts = []
      for (let i = 0; i <= 24; i++) {
        const t = i / 24
        pts.push(new THREE.Vector2(1.05 + (tipR - 1.05) * Math.pow(t, 0.9), corkTop - 0.1 + height * t))
      }
      g.skirt = new THREE.LatheGeometry(pts, 96)
      g.cap = new THREE.LatheGeometry(capProfile(corkR, capTop), 72)
      g.band = new THREE.CylinderGeometry(corkR + 0.012, corkR + 0.012, corkTop - capTop - 0.1, 72, 1, true)
      g.bandY = capTop + (corkTop - capTop - 0.1) / 2
      return g
    }
    const tape = corkTop - tapeFrom - 0.02
    g.cap = coverGeometry(capProfile(corkR, tapeFrom + 0.04))
    g.band = new THREE.CylinderGeometry(corkR + 0.04, corkR + 0.04, tape, 72, 1, true)
    g.lap = new THREE.CylinderGeometry(corkR + 0.05, corkR + 0.05, tape, 12, 1, true, 0, 0.6) // where the tape overlaps itself
    g.bandY = tapeFrom + tape / 2
    g.sticker = new THREE.CircleGeometry(0.86, 48).rotateX(-Math.PI / 2)
    g.glue = glueGeometry(DIM)
    g.quill = quillGeometry(DIM)
    g.vane = vaneGeometry(DIM)
    for (const s of THREAD_AT) g.threads.push({ geo: cordGeometry(DIM, s), y: corkTop - 0.06 + height * s })
    return g
  }, [nylon])

  const placed = useRef(-1)
  const tmp = useMemo(() => ({ o: new THREE.Object3D(), q: new THREE.Quaternion(), c: new THREE.Color(), tangent: new THREE.Vector3() }), [])
  // Puts every feather where it belongs with the shuttle `e` taken apart (0 to 1).
  const place = (e) => {
    const { o, q, tangent } = tmp
    for (let i = 0; i < DIM.count; i++) {
      const phi = (i / DIM.count) * Math.PI * 2
      const ei = smooth(0, 1, e * 1.3 - (i / DIM.count) * 0.3)
      const r = DIM.baseR + ei * 1.05
      o.position.set(r * Math.cos(phi), DIM.corkTop - 0.06 + ei, r * Math.sin(phi))
      o.quaternion.setFromAxisAngle(UP, -phi)
      // no two real feathers sit quite alike
      const lean = ei * -0.3 + Math.sin(i * 7.3) * 0.006
      q.setFromAxisAngle(tangent.set(-Math.sin(phi), 0, Math.cos(phi)), lean)
      o.quaternion.premultiply(q)
      o.updateMatrix()
      for (const mesh of feathers.current) mesh?.setMatrixAt(i, o.matrix)
    }
    for (const mesh of feathers.current) if (mesh) mesh.instanceMatrix.needsUpdate = true
    placed.current = e
  }

  useLayoutEffect(() => {
    if (nylon) return
    place(explodeRef ? explodeRef.current : 0)
    for (const mesh of feathers.current.slice(1)) {
      for (let i = 0; i < DIM.count; i++) mesh?.setColorAt(i, tmp.c.setScalar(0.95 + 0.05 * Math.sin(i * 5.1)))
      if (mesh?.instanceColor) mesh.instanceColor.needsUpdate = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nylon, geo, mats])

  const reported = useRef(false)

  useFrame(() => {
    const e = explodeRef ? explodeRef.current : 0
    if (cap.current) cap.current.position.y = -e * 2.3
    if (cork.current) cork.current.position.y = -e * 0.7
    if (!nylon && Math.abs(e - placed.current) > 1e-4) place(e)
    geo.threads.forEach((t, i) => {
      const node = threads.current[i]
      if (!node) return
      node.position.y = t.y + e * (1.9 + i * 0.9)
      const s = 1 + e * (0.55 + i * 0.25)
      node.scale.set(s, 1, s)
    })
    if (onAnchors && !reported.current) {
      reported.current = true
      onAnchors(anchors.current)
    }
  })

  const setAnchor = (k) => (o) => {
    if (o) anchors.current[k] = o
  }

  return (
    <group ref={root}>
      <group position={[0, PIVOT_Y, 0]}>
        <group ref={cork}>
          <mesh geometry={geo.cork} material={mats.cork} />
          <mesh geometry={geo.band} material={mats.band} position={[0, geo.bandY, 0]} />
          {!nylon && (
            <>
              <mesh geometry={geo.lap} material={mats.band} position={[0, geo.bandY, 0]} />
              <mesh geometry={geo.sticker} material={mats.sticker} position={[0, DIM.corkTop + 0.012, 0]} />
              <mesh geometry={geo.glue} material={mats.glue} />
            </>
          )}
          <object3D ref={setAnchor('cork')} position={[DIM.corkR, 1.95, 0.2]} />
        </group>
        <group ref={cap}>
          <mesh geometry={geo.cap} material={mats.cap} />
          <object3D ref={setAnchor('cap')} position={[-DIM.corkR * 0.8, 0.35, 0.3]} />
        </group>
        <group position={[0, DIM.corkTop, 0]}>
        <group
          ref={(o) => {
            featherGroup.current = o
            if (lagGroupRef) lagGroupRef.current = o
          }}
        >
        <group position={[0, -DIM.corkTop, 0]}>
          {!nylon &&
            [
              [geo.quill, mats.quill],
              [geo.vane, mats.vaneOut],
              [geo.vane, mats.vaneIn],
            ].map(([g, m], i) => (
              <instancedMesh key={i} ref={(o) => (feathers.current[i] = o)} args={[g, m, DIM.count]} frustumCulled={false} />
            ))}
          {!nylon && <object3D ref={setAnchor('feathers')} position={[2.3, 6.0, 0]} />}
          {geo.threads.map((t, i) => (
            <mesh key={i} ref={(o) => (threads.current[i] = o)} geometry={t.geo} material={mats.thread} position={[0, t.y, 0]}>
              {i === 1 && <object3D ref={setAnchor('threads')} position={[-1.6, 0, 0.8]} />}
            </mesh>
          ))}
          {geo.skirt && <mesh geometry={geo.skirt} material={mats.skirt} />}
        </group>
        </group>
        </group>
        <object3D ref={setAnchor('weight')} position={[0, MODEL_HEIGHT + 0.6, 0]} />
      </group>
    </group>
  )
})
