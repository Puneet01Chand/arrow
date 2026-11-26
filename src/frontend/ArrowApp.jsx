'use client'

import React, { useEffect, useState } from 'react'
import Scene, { TravelerView } from './three/Scene.jsx'
import Loader from './sections/Loader.jsx'
import Hero from './sections/Hero.jsx'
import Anatomy from './sections/Anatomy.jsx'
import Flight from './sections/Flight.jsx'
import Speed from './sections/Speed.jsx'
import Shop from './sections/Shop.jsx'
import Craft from './sections/Craft.jsx'
import Clubs from './sections/Clubs.jsx'
import Close from './sections/Close.jsx'
import { scrollToId } from './lib/scroll.js'

/*
  Arrow home page (client). Mounted by ArrowExperience with ssr: false.
  Kind: product (a physical product brand that sells online). Look: "Night Court".
  Effects: React Three Fiber shuttle (one canvas, drei Views), ShaderGradient
  grounds (hero, close), liquid glass (nav, chips, panels, cart), liquid-logo
  shader (loader, close), anime.js decode and line drawing, Motion for UI
  transitions. The nav, footer, cart drawer and cart live in the store layout,
  shared with every other store page.
*/

export default function App() {
  const [lifted, setLifted] = useState(false)
  // Links like /#speed from other pages land here before the sections exist.
  useEffect(() => {
    if (!lifted) return
    const id = window.location.hash.slice(1)
    if (id) requestAnimationFrame(() => scrollToId(id))
  }, [lifted])
  return (
    <>
      <Scene />
      <TravelerView />
      <Loader onLift={() => setLifted(true)} />
      <main id="main-content" className="home">
        <Hero lifted={lifted} />
        <Anatomy />
        <Flight />
        <Speed />
        <Shop />
        <Craft />
        <Clubs />
        <Close />
      </main>
    </>
  )
}
