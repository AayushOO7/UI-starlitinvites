'use client'

import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'

// The editor's controls. Phones: a bottom sheet that snaps to 3 heights (peek, half, full), dragged
// by its handle (B3). Desktop (lg): the same element becomes a plain side panel. Only transform
// moves; reduced motion skips the slide.

export type Snap = 'peek' | 'half' | 'full'

const PEEK_PX = 150 // handle + step chips + the top of the first field
const HALF_RATIO = 0.5 // of the screen height

export function SnapSheet({
  snap,
  onSnap,
  header,
  children,
  className,
}: {
  snap: Snap
  onSnap: (s: Snap) => void
  header: React.ReactNode
  children: React.ReactNode
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [drag, setDrag] = useState<number | null>(null) // px the sheet is moved down while dragging
  const start = useRef<{ y: number; base: number } | null>(null)
  const [h, setH] = useState({ sheet: 0, screen: 0, desktop: false })

  useEffect(() => {
    const measure = () =>
      setH({ sheet: ref.current?.offsetHeight ?? 0, screen: window.innerHeight, desktop: window.matchMedia('(min-width: 1024px)').matches })
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [])

  /** How far down the sheet sits for each snap, in px. */
  const offset = (s: Snap) => {
    if (!h.sheet || h.desktop) return 0
    if (s === 'full') return 0
    if (s === 'half') return Math.max(0, h.sheet - h.screen * HALF_RATIO)
    return Math.max(0, h.sheet - PEEK_PX)
  }

  const y = drag ?? offset(snap)

  const end = () => {
    if (drag === null) return
    const options: Snap[] = ['full', 'half', 'peek']
    const nearest = options.reduce((best, s) => (Math.abs(offset(s) - drag) < Math.abs(offset(best) - drag) ? s : best), 'half' as Snap)
    setDrag(null)
    start.current = null
    onSnap(nearest)
  }

  return (
    <section
      ref={ref}
      aria-label="Edit your invitation"
      className={cn(
        // phones: fixed sheet above the bottom bar
        'fixed inset-x-0 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-40 flex h-[calc(100dvh-8.75rem-env(safe-area-inset-bottom))] flex-col rounded-t-[1.75rem] bg-card shadow-[0_-12px_40px_-12px_oklch(0.23_0.028_20/0.35)] ring-1 ring-ink/10',
        drag === null && 'transition-transform duration-300 ease-out motion-reduce:transition-none',
        // desktop: a normal panel
        'translate-y-[var(--sheet-y)] lg:static lg:h-auto lg:translate-y-0 lg:rounded-none lg:bg-transparent lg:shadow-none lg:ring-0',
        className,
      )}
      style={{ '--sheet-y': `${y}px` } as React.CSSProperties}
    >
      <div
        className="shrink-0 touch-none cursor-grab rounded-t-[1.75rem] px-5 pt-2 active:cursor-grabbing lg:cursor-auto lg:touch-auto lg:px-0 lg:pt-0"
        onPointerDown={(e) => {
          if (window.matchMedia('(min-width: 1024px)').matches) return
          if ((e.target as HTMLElement).closest('button, a, input')) return
          e.currentTarget.setPointerCapture(e.pointerId)
          start.current = { y: e.clientY, base: offset(snap) }
          setDrag(offset(snap))
        }}
        onPointerMove={(e) => {
          if (!start.current) return
          setDrag(Math.max(0, Math.min(offset('peek'), start.current.base + (e.clientY - start.current.y))))
        }}
        onPointerUp={end}
        onPointerCancel={end}
      >
        <button
          type="button"
          onClick={() => onSnap(snap === 'full' ? 'peek' : snap === 'half' ? 'full' : 'half')}
          className="mx-auto mb-2 flex h-6 w-24 items-center justify-center lg:hidden"
          aria-label={snap === 'full' ? 'Lower the controls' : 'Raise the controls'}
        >
          <span className="h-1.5 w-12 rounded-full bg-border" />
        </button>
        {header}
      </div>
      {/* The sheet slides down to lower it, so pad the bottom by the same amount: everything can
          still scroll up into the visible part at every height. */}
      <div
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-4 lg:overflow-visible lg:px-0"
        style={{ paddingBottom: `calc(2rem + ${y}px)` }}
      >
        {children}
      </div>
    </section>
  )
}
