'use client'

import { usePathname } from 'next/navigation'

// Store pages (products, cart, checkout, help…) use the storefront page styles,
// scoped under .storefront-theme and recoloured to Night Court in
// src/app/(store)/night-court.css. The 3D home page keeps its own styles only.
export default function StoreScope({ children }) {
  const home = usePathname() === '/'
  return home ? children : <div className="storefront-theme">{children}</div>
}
