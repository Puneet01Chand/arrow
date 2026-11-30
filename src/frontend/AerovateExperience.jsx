'use client'

import dynamic from 'next/dynamic'

// The page is one WebGL canvas plus scroll-measured sections; its modules read
// window, document and matchMedia as they load. So it renders in the browser
// only. Until it mounts, a dark screen holds the space so the footer does not
// flash up under the nav.
const AerovateApp = dynamic(() => import('./AerovateApp.jsx'), {
  ssr: false,
  loading: () => <div className="home-boot" aria-busy="true" />,
})

export default function AerovateExperience() {
  return <AerovateApp />
}
