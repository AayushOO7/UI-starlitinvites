'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { ConfettiBurst, Eyebrow, serifDisplay } from './motion'

// Scratch the gold heart (B2 §2, FR-53). A canvas foil heart over the celebrant's name: scratch it
// with a finger or mouse, gold dust flies, and at ~60% the rest fades away with confetti.
// The canvas is only drawn once the section is near the screen. "reveal it for me" is the
// keyboard / no-scratch path, and reduced motion starts revealed.

// Canvas can't read oklch() in older in-app browsers, so the foil tokens are given as hex here.
const FOIL = '#c5944f' // --foil, oklch(0.7 0.105 74)
const FOIL_LIGHT = '#dec088'
const FOIL_DEEP = '#a77438'

const HEART = 'M50 88 C20 66 0 48 0 26 C0 11 11 0 25 0 C36 0 45 6 50 16 C55 6 64 0 75 0 C89 0 100 11 100 26 C100 48 80 66 50 88 Z'
const REVEAL_AT = 0.6
const SAMPLE_STEP = 6 // check every 6th pixel when measuring

const star = '[clip-path:polygon(50%_0,61%_39%,100%_50%,61%_61%,50%_100%,39%_61%,0_50%,39%_39%)]'

export function ScratchReveal({ name, line, reduced }: { name: string; line: string; reduced: boolean }) {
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
    if (reduced) setRevealed(true)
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

  return (
    <section aria-label="Scratch the gold heart" className="px-6 pb-6 pt-12 text-center">
      <Eyebrow className="justify-center">{revealed ? 'say hello to' : 'scratch the gold heart'}</Eyebrow>
      <div ref={wrapRef} className="relative mx-auto mt-6 aspect-[10/9] w-[82%] max-w-80">
        <div className="absolute inset-0 flex flex-col items-center justify-center pb-[10%]">
          <p className="font-serif text-5xl italic leading-[0.95]" style={serifDisplay}>
            {name}
          </p>
          <p
            className={cn(
              'mt-2 font-serif text-xl transition-opacity duration-700 motion-reduce:transition-none',
              revealed ? 'opacity-100' : 'opacity-0',
            )}
          >
            {line}
          </p>
        </div>

        {!reduced && (
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className={cn(
              'absolute inset-0 size-full touch-none transition-opacity duration-700',
              revealed ? 'pointer-events-none opacity-0' : 'cursor-grab opacity-100',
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
        <ConfettiBurst burst={burst} />
      </div>

      {!revealed ? (
        <button
          type="button"
          onClick={finish}
          className="mt-3 inline-flex min-h-11 items-center px-3 text-sm text-muted-foreground underline decoration-foil decoration-2 underline-offset-[6px] hover:text-ink"
        >
          reveal it for me
        </button>
      ) : (
        <p className="sr-only" aria-live="polite">
          {name} {line}
        </p>
      )}
    </section>
  )
}
