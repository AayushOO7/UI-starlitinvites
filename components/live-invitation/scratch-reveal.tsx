'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { CalendarPlus } from 'lucide-react'
import { Sparkle } from '@/components/motifs'
import type { InvitationConfig } from '@/lib/invitations'
import { googleCalendarUrl } from '@/lib/invitations'
import { cn } from '@/lib/utils'
import { ConfettiBurst, Eyebrow, serifDisplay } from './motion'

// Scratch the gold heart (B2 §2, FR-53), redesigned 2026-12-01 (founder): it reveals something
// NEW, the date, instead of repeating the name. Under the foil is a date card inside a heart frame.
// Scratch with a finger or mouse (gold dust flies); at ~60% the foil lifts away, a gold ring bursts,
// sparkles fly out, confetti pops, the date pops in piece by piece, the heart frame keeps a gentle
// beat, and "add to calendar" appears. The canvas is drawn only near the screen. "reveal it for me"
// is the no-scratch path; reduced motion starts revealed.

// Canvas can't read oklch() in older in-app browsers, so the foil tokens are given as hex here.
const FOIL = '#c5944f' // --foil, oklch(0.7 0.105 74)
const FOIL_LIGHT = '#dec088'
const FOIL_DEEP = '#a77438'

const HEART = 'M50 88 C20 66 0 48 0 26 C0 11 11 0 25 0 C36 0 45 6 50 16 C55 6 64 0 75 0 C89 0 100 11 100 26 C100 48 80 66 50 88 Z'
const REVEAL_AT = 0.6
const SAMPLE_STEP = 6 // check every 6th pixel when measuring

const star = '[clip-path:polygon(50%_0,61%_39%,100%_50%,61%_61%,50%_100%,39%_61%,0_50%,39%_39%)]'

const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

const burstStars = Array.from({ length: 12 }, (_, i) => {
  const a = (i / 12) * Math.PI * 2
  const r = 70 + (i % 3) * 22
  return { dx: Math.round(Math.cos(a) * r), dy: Math.round(Math.sin(a) * r * 0.85), delay: (i % 4) * 50, big: i % 3 === 0 }
})

export function ScratchReveal({ config, reduced }: { config: InvitationConfig; reduced: boolean }) {
  const [y, m, d] = config.event.start.slice(0, 10).split('-').map(Number)
  const weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]
  const daysAway = Math.max(0, Math.ceil((new Date(config.event.start).getTime() - Date.now()) / 86400000))
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const dustRef = useRef<HTMLDivElement>(null)
  const totalRef = useRef(0)
  const lastRef = useRef<{ x: number; y: number } | null>(null)
  const lastDustRef = useRef(0)
  const measureRef = useRef(0)
  const [near, setNear] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const [burst, setBurst] = useState(0)
  const [touched, setTouched] = useState(false)

  useEffect(() => {
    if (reduced) {
      setRevealed(true)
      window.dispatchEvent(new Event('starlit:date-revealed'))
    }
  }, [reduced])

  // Lazy: only paint the canvas when the section comes near.
  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '200px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const countOpaque = useCallback((ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const data = ctx.getImageData(0, 0, w, h).data
    let n = 0
    for (let y = 0; y < h; y += SAMPLE_STEP) {
      for (let x = 0; x < w; x += SAMPLE_STEP) {
        if (data[(y * w + x) * 4 + 3] > 64) n++
      }
    }
    return n
  }, [])

  useEffect(() => {
    if (!near || revealed) return
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d', { willReadFrequently: true })
    if (!canvas || !ctx) return
    const rect = canvas.getBoundingClientRect()
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(rect.width * dpr)
    canvas.height = Math.round(rect.height * dpr)
    const w = canvas.width
    const h = canvas.height

    // the foil heart
    ctx.save()
    ctx.scale(w / 100, h / 90)
    const heart = new Path2D(HEART)
    const grad = ctx.createLinearGradient(0, 0, 100, 90)
    grad.addColorStop(0, FOIL_LIGHT)
    grad.addColorStop(0.45, FOIL)
    grad.addColorStop(0.7, FOIL_LIGHT)
    grad.addColorStop(1, FOIL_DEEP)
    ctx.fillStyle = grad
    ctx.fill(heart)
    ctx.clip(heart)
    // a little foil grain (fixed pattern, no randomness)
    for (let i = 0; i < 140; i++) {
      const x = (i * 37) % 100
      const y = (i * 53) % 90
      ctx.fillStyle = i % 2 ? 'rgba(255,248,225,0.35)' : 'rgba(120,80,30,0.18)'
      ctx.fillRect(x, y, 0.8, 0.8)
    }
    ctx.restore()

    // a quiet hint pressed into the foil
    ctx.fillStyle = 'rgba(90,60,20,0.35)'
    ctx.font = `600 ${Math.round(w * 0.045)}px system-ui, sans-serif`
    ctx.textAlign = 'center'
    ctx.fillText('S C R A T C H   M E', w / 2, h * 0.42)

    totalRef.current = countOpaque(ctx, w, h)
  }, [near, revealed, countOpaque])

  const finish = useCallback(() => {
    setRevealed(true)
    window.dispatchEvent(new Event('starlit:date-revealed'))
    setBurst((b) => b + 1)
    navigator.vibrate?.(20)
  }, [])

  const dust = (x: number, y: number) => {
    const now = performance.now()
    const layer = dustRef.current
    if (!layer || reduced || now - lastDustRef.current < 45 || layer.childElementCount > 14) return
    lastDustRef.current = now
    const s = document.createElement('span')
    const dx = Math.round((Math.sin(now) * 18))
    s.className = cn('animate-drift absolute size-1.5 bg-foil', star)
    s.style.left = `${x}px`
    s.style.top = `${y}px`
    s.style.setProperty('--dx', `${dx}px`)
    s.style.setProperty('--dy', `${-24 - (now % 20)}px`)
    layer.appendChild(s)
    setTimeout(() => s.remove(), 1700)
  }

  const scratchTo = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const rect = canvas.getBoundingClientRect()
    const sx = canvas.width / rect.width
    const x = (clientX - rect.left) * sx
    const y = (clientY - rect.top) * sx
    ctx.globalCompositeOperation = 'destination-out'
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.lineWidth = canvas.width * 0.12
    ctx.beginPath()
    const last = lastRef.current ?? { x, y }
    ctx.moveTo(last.x, last.y)
    ctx.lineTo(x, y)
    ctx.stroke()
    ctx.globalCompositeOperation = 'source-over'
    lastRef.current = { x, y }
    dust(clientX - rect.left, clientY - rect.top)

    // measure at most every 150 ms
    const now = performance.now()
    if (now - measureRef.current > 150 && totalRef.current > 0) {
      measureRef.current = now
      const left = countOpaque(ctx, canvas.width, canvas.height)
      if (1 - left / totalRef.current >= REVEAL_AT) finish()
    }
  }

  const rise = (delay: number) =>
    cn('transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none', revealed ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-2 scale-90 opacity-0')

  return (
    <section aria-label="Scratch to reveal the date" className="relative overflow-hidden px-6 pb-10 pt-12 text-center">
      <Eyebrow className="justify-center">{revealed ? 'save the date' : 'a little secret'}</Eyebrow>
      <h2 className="mt-3 font-serif text-3xl leading-tight" style={serifDisplay}>
        {revealed ? (
          <>
            it’s a <em className="text-primary">date!</em>
          </>
        ) : (
          <>
            scratch the heart to <em className="text-primary">reveal the date</em>
          </>
        )}
      </h2>

      <div ref={wrapRef} className="relative mx-auto mt-6 aspect-[10/9] w-[86%] max-w-80">
        {/* the heart frame that holds the date (stays after the foil lifts) */}
        <svg
          viewBox="0 0 100 90"
          aria-hidden="true"
          className={cn('absolute inset-0 size-full overflow-visible', revealed && !reduced && 'animate-heartbeat')}
        >
          <path d={HEART} fill="var(--card)" stroke="var(--foil)" strokeWidth="0.9" />
          <path d={HEART} fill="none" stroke="var(--foil)" strokeOpacity="0.45" strokeWidth="0.5" strokeDasharray="1.2 1.6" transform="translate(6 5.6) scale(0.88)" />
        </svg>

        {/* the date, under the foil */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pb-[16%]" aria-live="polite">
          <p className={cn('text-[0.8125rem] font-semibold uppercase tracking-[0.26em] text-primary', rise(0))} style={{ transitionDelay: revealed ? '350ms' : '0ms' }}>
            {weekday}
          </p>
          <p className={cn('mt-1 font-serif text-[4.5rem] leading-none tabular-nums', rise(0))} style={{ ...serifDisplay, transitionDelay: revealed ? '480ms' : '0ms' }}>
            {d}
          </p>
          <p className={cn('-mt-1 font-script text-[2.1rem] leading-tight', rise(0))} style={{ transitionDelay: revealed ? '620ms' : '0ms' }}>
            {MONTHS[m - 1]}
          </p>
          <p className={cn('mt-0.5 text-[0.8125rem] uppercase tracking-[0.16em] text-muted-foreground', rise(0))} style={{ transitionDelay: revealed ? '760ms' : '0ms' }}>
            {y} · {config.event.timeLabel}
          </p>
        </div>

        {!reduced && (
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className={cn(
              'absolute inset-0 size-full touch-none transition-[opacity,transform] duration-700 ease-out',
              revealed ? 'pointer-events-none scale-110 opacity-0' : 'cursor-grab opacity-100',
            )}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId)
              lastRef.current = null
              if (!touched) {
                setTouched(true)
                navigator.vibrate?.(8)
              }
              scratchTo(e.clientX, e.clientY)
            }}
            onPointerMove={(e) => {
              if (e.buttons === 0 && e.pointerType === 'mouse') return
              if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
              scratchTo(e.clientX, e.clientY)
            }}
            onPointerUp={() => (lastRef.current = null)}
          />
        )}
        <div ref={dustRef} aria-hidden="true" className="pointer-events-none absolute inset-0" />

        {/* the reveal moment: a gold ring, sparkles flying out, confetti */}
        {revealed && burst > 0 && (
          <div key={burst} aria-hidden="true" className="pointer-events-none absolute inset-0">
            <span className="animate-burst absolute left-1/2 top-[42%] size-28 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-foil" />
            {burstStars.map((b, i) => (
              <span
                key={i}
                className="animate-drift absolute left-1/2 top-[42%] text-foil"
                style={{ '--dx': `${b.dx}px`, '--dy': `${b.dy}px`, animationDelay: `${b.delay}ms` } as React.CSSProperties}
              >
                <Sparkle className={b.big ? 'size-4' : 'size-2.5'} />
              </span>
            ))}
          </div>
        )}
        <ConfettiBurst burst={burst} className="top-[40%]" />
      </div>

      {!revealed ? (
        <button
          type="button"
          onClick={finish}
          className="mt-4 inline-flex min-h-11 items-center px-3 text-sm text-muted-foreground underline decoration-foil decoration-2 underline-offset-[6px] hover:text-ink"
        >
          reveal it for me
        </button>
      ) : (
        <div className={cn('mt-5 flex flex-col items-center gap-2', rise(0))} style={{ transitionDelay: revealed ? '900ms' : '0ms' }}>
          {daysAway > 0 && (
            <p className="text-sm text-muted-foreground">
              only <span className="font-serif text-lg text-ink">{daysAway}</span> {daysAway === 1 ? 'day' : 'days'} to go
            </p>
          )}
          <a
            href={googleCalendarUrl(config)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-ink px-5 text-sm font-semibold transition-colors hover:bg-ink hover:text-paper"
          >
            <CalendarPlus className="size-4" aria-hidden="true" /> add it to my calendar
          </a>
        </div>
      )}
    </section>
  )
}
