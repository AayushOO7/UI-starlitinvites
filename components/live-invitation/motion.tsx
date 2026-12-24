'use client'

import { useEffect, useRef, useState } from 'react'
import { flagColors, Sparkle } from '@/components/motifs'
import { cn } from '@/lib/utils'

export function useReducedMotion() {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(mq.matches)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])
  return reduced
}

/** True once the element has scrolled into view (stays true). */
export function useInView<T extends Element>(rootMargin = '0px 0px -12% 0px') {
  const ref = useRef<T>(null)
  const [inView, setInView] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || inView) return
    if (!('IntersectionObserver' in window)) return setInView(true)
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true)
          io.disconnect()
        }
      },
      { rootMargin },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [inView, rootMargin])
  return [ref, inView] as const
}

/** Rises in (opacity + 12 px) when scrolled into view. Reduced motion shows it at once. */
export function Rise({
  children,
  className,
  delay = 0,
}: {
  children: React.ReactNode
  className?: string
  delay?: number
}) {
  const [ref, inView] = useInView<HTMLDivElement>()
  return (
    <div
      ref={ref}
      className={cn(
        'transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.2,0.7,0.2,1)] motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none',
        inView ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0',
        className,
      )}
      style={{ transitionDelay: inView ? `${delay}ms` : '0ms' }}
    >
      {children}
    </div>
  )
}

/** Eyebrow in the site style: tiny uppercase, rotated-square bullet. */
export function Eyebrow({ children, tone = 'light', className }: { children: React.ReactNode; tone?: 'light' | 'dark'; className?: string }) {
  return (
    <p
      className={cn(
        'inline-flex items-center gap-2 text-[0.8125rem] font-semibold uppercase tracking-[0.2em]',
        tone === 'light' ? 'text-primary' : 'text-foil',
        className,
      )}
    >
      <Sparkle />
      {children}
    </p>
  )
}

export const serifDisplay = { fontVariationSettings: '"SOFT" 100, "WONK" 1' } as const

// 20 pieces, fixed angles so the server and client agree.
const PIECES = Array.from({ length: 20 }, (_, i) => {
  const angle = (i / 20) * Math.PI * 2 + (i % 2) * 0.2
  const dist = 70 + (i % 4) * 28
  return {
    dx: Math.round(Math.cos(angle) * dist),
    dy: Math.round(Math.sin(angle) * dist * 0.85 - 40),
    r: 90 + ((i * 53) % 270),
    w: i % 3 === 0 ? 'w-1.5' : 'w-2',
    color: flagColors[i % flagColors.length],
    delay: (i % 5) * 30,
  }
})

/** A capped confetti burst in the banderitas colors. Change `burst` (a counter) to fire again. */
export function ConfettiBurst({ burst, className }: { burst: number; className?: string }) {
  if (burst === 0) return null
  return (
    <div key={burst} aria-hidden="true" className={cn('pointer-events-none absolute left-1/2 top-1/2 z-20', className)}>
      {PIECES.map((p, i) => (
        <span
          key={i}
          className={cn('animate-confetti absolute h-3 rounded-[2px]', p.w, p.color)}
          style={
            {
              '--dx': `${p.dx}px`,
              '--dy': `${p.dy}px`,
              '--r': `${p.r}deg`,
              animationDelay: `${p.delay}ms`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  )
}

/** Our samples open by themselves, so a visitor sees the opening without another tap. */
export function useAutoOpen(auto: boolean | undefined, open: () => void) {
  const latest = useRef(open)
  useEffect(() => {
    latest.current = open
  })
  useEffect(() => {
    if (!auto) return
    const t = setTimeout(() => latest.current(), 1100)
    return () => clearTimeout(t)
  }, [auto])
}
