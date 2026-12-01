'use client'

import { useEffect, useState } from 'react'

// Prototype "dev states" menus: always on with `pnpm dev`; in a production build (e.g. the Vercel
// demo) they appear after opening any page once with ?dev=1 (remembered on this device; ?dev=0 hides
// them again). Real customers never see them.
export function useDevTools() {
  const [on, setOn] = useState(process.env.NODE_ENV !== 'production')
  useEffect(() => {
    try {
      const q = new URLSearchParams(window.location.search).get('dev')
      if (q === '1') localStorage.setItem('starlit:dev', '1')
      if (q === '0') localStorage.removeItem('starlit:dev')
      if (process.env.NODE_ENV === 'production') setOn(localStorage.getItem('starlit:dev') === '1')
    } catch {}
  }, [])
  return on
}
