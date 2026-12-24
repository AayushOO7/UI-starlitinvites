'use client'

import { useCallback, useRef, useState } from 'react'
import dynamic from 'next/dynamic'

// The viewer (and everything it draws) is only downloaded when somebody asks for a look.
const QuickLook = dynamic(() => import('./viewer').then((m) => m.QuickLook), { ssr: false })

/**
 * One tap shows a design's finished sample, playing, over the page they're on. On a phone the back
 * button closes it, like any full-screen thing.
 */
export function QuickLookButton({ slug, label, className, children }: { slug: string; label: string; className?: string; children?: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  // However it was closed (cross, Escape, the phone's back button), the visitor is back on the same card.
  const close = useCallback(() => {
    setOpen(false)
    requestAnimationFrame(() => button.current?.focus({ preventScroll: true }))
  }, [])
  return (
    <>
      <button
        ref={button}
        type="button"
        aria-label={label}
        aria-haspopup="dialog"
        className={className}
        onClick={() => {
          window.history.pushState({ ...window.history.state, look: true }, '')
          setOpen(true)
        }}
      >
        {children}
      </button>
      {open && <QuickLook slug={slug} onClose={close} />}
    </>
  )
}
