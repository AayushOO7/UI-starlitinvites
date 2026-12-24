'use client'

import { useEffect, useState } from 'react'
import { useCatalog } from '@/components/catalog'
import { CreateButton } from '@/components/create-sheet'
import { cn } from '@/lib/utils'

// Mobile bottom bar. It stays hidden while the hero's own button (#hero-cta) or the footer is on
// screen, so the phone never shows two "create" buttons at once (founder, 2026-12-01).
export function StickyCta() {
  const { prices } = useCatalog()
  const [show, setShow] = useState(false)

  useEffect(() => {
    const hero = document.getElementById('hero-cta')
    const footer = document.querySelector('footer')
    if (!('IntersectionObserver' in window)) return setShow(true)
    let heroVisible = true
    let footerVisible = false
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.target === hero) heroVisible = e.isIntersecting
        if (e.target === footer) footerVisible = e.isIntersecting
      }
      setShow(!heroVisible && !footerVisible)
    })
    if (hero) io.observe(hero)
    else heroVisible = false
    if (footer) io.observe(footer)
    if (!hero && !footer) setShow(true)
    return () => io.disconnect()
  }, [])

  return (
    <div
      inert={!show}
      className={cn(
        'fixed inset-x-0 bottom-0 z-40 border-t border-ink/10 bg-paper/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-md transition-[transform,opacity] duration-300 motion-reduce:transition-none md:hidden',
        show ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-full opacity-0',
      )}
    >
      <div className="flex items-center gap-3">
        <p className="shrink-0 text-xs leading-tight text-muted-foreground">
          complete set
          <span className="block font-serif text-xl text-foreground">₱{prices.complete}</span>
        </p>
        <CreateButton className="flex-1">create yours</CreateButton>
      </div>
    </div>
  )
}
