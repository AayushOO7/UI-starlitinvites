'use client'

import { beaDate, dateLabel } from '@/lib/dates'
import { useEffect, useId, useRef, useState } from 'react'
import Image from 'next/image'
import { Music, Pause, Play } from 'lucide-react'
import { Envelope } from '@/components/envelope'
import { flagColors } from '@/components/motifs'
import { cn } from '@/lib/utils'

// A looping phone mockup of a Live Invitation: opener → scratch reveal → scrolling page → RSVP.
// Everything is sized in cqw (1cqw = 1% of the phone screen width) so it scales to any width.
// Only transform and opacity animate. Reduced motion shows a still page. Pauses when offscreen.

type Phase = 'opener' | 'opening' | 'scratch' | 'page' | 'rsvp'

const timeline: { phase: Phase; ms: number }[] = [
  { phase: 'opener', ms: 2400 },
  { phase: 'opening', ms: 2800 },
  { phase: 'scratch', ms: 3400 },
  { phase: 'page', ms: 6400 },
  { phase: 'rsvp', ms: 3400 },
]

// Screen is 9:19, so its height is 211.1cqw.
const SCREEN_HEIGHT = '211.1cqw'

const stars = [
  [12, 8, 1], [30, 14, 0.6], [55, 6, 1], [78, 12, 0.7], [90, 24, 1], [8, 30, 0.7],
  [70, 32, 0.5], [22, 72, 0.8], [85, 70, 1], [48, 82, 0.6], [12, 90, 1], [66, 92, 0.7],
] as const

const confetti = Array.from({ length: 12 }, (_, i) => {
  const angle = (i / 12) * Math.PI * 2
  const dist = 16 + (i % 3) * 7
  return {
    x: Math.round(Math.cos(angle) * dist),
    y: Math.round(Math.sin(angle) * dist * 0.8 - 8),
    r: (i * 47) % 180,
    color: flagColors[i % flagColors.length],
  }
})

// The gold heart is a grid of foil cells that fade out along a diagonal "scratch".
const COLS = 10
const ROWS = 9
const cells = Array.from({ length: COLS * ROWS }, (_, i) => {
  const c = i % COLS
  const r = Math.floor(i / COLS)
  return { c, r, delay: 250 + (c + r) * 85 + ((c * 7 + r * 3) % 5) * 30 }
})

const roses = ['Lolo Ramon', 'Tito Ben', 'Kuya Migs', 'Ninong Rey', 'Tito Jun', 'Paolo']

const schedule = [
  ['5:00pm', 'arrival'],
  ['6:00pm', 'grand entrance'],
  ['8:00pm', '18 roses'],
] as const

type LiveInvitationDemoProps = {
  className?: string
  name?: string
  initial?: string
  line?: string
  date?: string
  venue?: string
  image?: string
}

export function LiveInvitationDemo({
  className,
  name = 'Bea Santos',
  initial = 'B',
  line = 'is turning eighteen',
  date = dateLabel(beaDate()),
  venue = 'The Manila Hotel',
  image = '/images/reel-1.png',
}: LiveInvitationDemoProps) {
  const ref = useRef<HTMLElement>(null)
  const clipId = `heart-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const [step, setStep] = useState(0)
  const [paused, setPaused] = useState(false)
  const [inView, setInView] = useState(false)
  const [reduced, setReduced] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(mq.matches)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.2 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const running = inView && !paused && !reduced
  useEffect(() => {
    if (!running) return
    const t = setTimeout(() => setStep((s) => (s + 1) % timeline.length), timeline[step].ms)
    return () => clearTimeout(t)
  }, [step, running])

  const phase: Phase = reduced ? 'page' : timeline[step].phase
  const at = (...phases: Phase[]) => phases.includes(phase)
  const firstName = name.split(' ')[0]

  return (
    <figure
      ref={ref}
      className={cn('rounded-[2rem] bg-ink p-1.5 shadow-[0_24px_50px_-12px_oklch(0.23_0.028_20/0.55)]', className)}
    >
      <div className="@container relative aspect-[9/19] overflow-hidden rounded-[1.6rem] bg-paper">
        <div aria-hidden="true" className="absolute inset-0">
          {/* 1 · opener: wax-seal envelope on a starry night */}
          <div
            className={cn(
              'absolute inset-0 bg-ink transition-opacity duration-500',
              at('opener', 'opening') ? 'opacity-100' : 'opacity-0',
            )}
          >
            {stars.map(([x, y, o], i) => (
              <span
                key={i}
                className="absolute size-[1.4cqw] rounded-full bg-foil motion-safe:animate-pulse"
                style={{ left: `${x}%`, top: `${y}%`, opacity: o, animationDelay: `${i * 180}ms` }}
              />
            ))}
            <div
              className={cn(
                'absolute inset-x-0 top-[22%] text-center transition-opacity duration-500',
                at('opener') ? 'opacity-100' : 'opacity-0 delay-500',
              )}
            >
              <p className="text-[length:3cqw] font-semibold uppercase tracking-[0.3em] text-foil">you’re invited</p>
              <p
                className="mt-[2cqw] font-serif text-[length:9cqw] italic leading-none text-paper"
                style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}
              >
                {firstName}’s debut
              </p>
            </div>

            <div className="absolute left-[12%] top-[45%] w-[76%]">
              <Envelope open={at('opening', 'scratch')} initial={initial} hint={at('opener')}>
                <p
                  className="font-serif text-[length:13cqw] italic leading-none"
                  style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}
                >
                  {firstName}
                </p>
                <p className="mt-[1.5cqw] font-serif text-[length:5cqw]">at eighteen</p>
              </Envelope>
            </div>

            <p
              className={cn(
                'absolute inset-x-0 top-[78%] text-center text-[length:3.4cqw] text-paper/80 transition-opacity',
                at('opener') ? 'opacity-100 motion-safe:animate-pulse' : 'opacity-0',
              )}
            >
              tap to open
            </p>
          </div>

          {/* 2 · scratch the gold heart */}
          <div
            className={cn(
              'absolute inset-0 flex flex-col items-center justify-center bg-paper transition-opacity duration-500',
              at('scratch') ? 'opacity-100' : 'opacity-0',
            )}
          >
            <p className="flex items-center gap-[1.5cqw] text-[length:3cqw] font-semibold uppercase tracking-[0.22em] text-primary">
              <span className="inline-block size-[1.4cqw] rotate-45 bg-current" />
              scratch the gold heart
            </p>
            <div className="relative mt-[6cqw] h-[63cqw] w-[70cqw]">
              <div className="absolute inset-0 flex flex-col items-center justify-center pb-[6cqw] text-center">
                <p
                  className="font-serif text-[length:13cqw] italic leading-none"
                  style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}
                >
                  {firstName}
                </p>
              </div>
              <svg viewBox="0 0 100 90" className="absolute inset-0 size-full overflow-visible">
                <defs>
                  <clipPath id={clipId}>
                    <path d="M50 88 C20 66 0 48 0 26 C0 11 11 0 25 0 C36 0 45 6 50 16 C55 6 64 0 75 0 C89 0 100 11 100 26 C100 48 80 66 50 88 Z" />
                  </clipPath>
                </defs>
                <g clipPath={`url(#${clipId})`}>
                  {cells.map((cell) => (
                    <rect
                      key={`${cell.c}-${cell.r}`}
                      x={cell.c * 10}
                      y={cell.r * 10}
                      width="10.4"
                      height="10.4"
                      className={(cell.c + cell.r) % 3 === 0 ? 'fill-[oklch(0.78_0.09_80)]' : 'fill-foil'}
                      style={
                        at('scratch')
                          ? { opacity: 0, transition: `opacity 220ms ease ${cell.delay}ms` }
                          : { opacity: 1, transition: 'none' }
                      }
                    />
                  ))}
                </g>
              </svg>
              <span
                className="absolute left-0 top-0 size-[8cqw] rounded-full bg-paper/80 shadow-md ring-2 ring-ink/20"
                style={
                  at('scratch')
                    ? {
                        transform: 'translate(56cqw, 48cqw)',
                        opacity: 0,
                        transition: 'transform 1900ms ease-in-out 200ms, opacity 300ms ease 2100ms',
                      }
                    : { transform: 'translate(6cqw, 6cqw)', opacity: 1, transition: 'none' }
                }
              />
              {confetti.map((p, i) => (
                <span
                  key={i}
                  className={cn('absolute left-1/2 top-[40%] h-[3cqw] w-[1.8cqw] rounded-[0.3cqw]', p.color)}
                  style={
                    at('scratch')
                      ? {
                          transform: `translate(${p.x * 1.3}cqw, ${p.y * 1.3}cqw) rotate(${p.r}deg) scale(1)`,
                          opacity: 0,
                          transition: `transform 900ms cubic-bezier(0.2,0.7,0.2,1) 2200ms, opacity 400ms ease 2900ms`,
                        }
                      : { transform: 'translate(0, 0) scale(0)', opacity: 1, transition: 'none' }
                  }
                />
              ))}
            </div>
            <p
              className="mt-[3cqw] font-serif text-[length:5cqw] transition-opacity duration-500"
              style={{ opacity: at('scratch') ? 1 : 0, transitionDelay: at('scratch') ? '2200ms' : '0ms' }}
            >
              {line}
            </p>
          </div>

          {/* 3 · the scrolling invitation page */}
          <div
            className={cn(
              'absolute inset-0 bg-paper transition-opacity duration-500',
              at('page', 'rsvp') ? 'opacity-100' : 'opacity-0',
            )}
          >
            <div
              className="flex flex-col text-ink"
              style={
                at('page', 'rsvp') && !reduced
                  ? {
                      transform: `translateY(calc(-100% + ${SCREEN_HEIGHT}))`,
                      transition: at('page') ? 'transform 5600ms cubic-bezier(0.45,0,0.3,1) 500ms' : 'none',
                    }
                  : { transform: 'translateY(0)', transition: 'none' }
              }
            >
              <div className="relative h-[118cqw]">
                <Image src={image} alt="" fill sizes="240px" className="object-cover" />
                <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-paper" />
                <div className="absolute inset-x-0 bottom-0 px-[6cqw] pb-[2cqw] text-center">
                  <p className="text-[length:2.8cqw] font-semibold uppercase tracking-[0.3em] text-primary">
                    you’re invited
                  </p>
                  <p
                    className="mt-[1.5cqw] font-serif text-[length:12cqw] italic leading-[0.95]"
                    style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}
                  >
                    {name}
                  </p>
                  <p className="mt-[1cqw] font-serif text-[length:5cqw]">{line}</p>
                </div>
              </div>

              <div className="px-[6cqw] pb-[6cqw] pt-[3cqw] text-center">
                <p className="text-[length:3.4cqw] text-muted-foreground">{date}</p>
                <p className="font-serif text-[length:4.6cqw] italic">{venue}</p>
                <div className="mt-[5cqw] grid grid-cols-4 gap-[2cqw]">
                  {[
                    ['76', 'days'],
                    ['08', 'hrs'],
                    ['21', 'min'],
                    ['09', 'sec'],
                  ].map(([n, l]) => (
                    <div key={l} className="rounded-[2cqw] bg-kraft py-[2.5cqw]">
                      <p className="font-serif text-[length:7cqw] leading-none">{n}</p>
                      <p className="mt-[1cqw] text-[length:2.6cqw] text-muted-foreground">{l}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-kraft/60 px-[6cqw] py-[7cqw] text-center">
                <p className="font-serif text-[length:5cqw] italic leading-snug">
                  eighteen years of {firstName}. come dance with us.
                </p>
                <p className="mt-[6cqw] text-[length:2.8cqw] font-semibold uppercase tracking-[0.22em] text-primary">
                  18 roses
                </p>
                <ul className="mt-[2.5cqw] flex flex-wrap justify-center gap-[1.5cqw]">
                  {roses.map((r) => (
                    <li key={r} className="rounded-full border border-ink/15 bg-paper px-[2.5cqw] py-[0.8cqw] text-[length:2.9cqw]">
                      {r}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="px-[8cqw] py-[7cqw]">
                <p className="text-center text-[length:2.8cqw] font-semibold uppercase tracking-[0.22em] text-primary">
                  the program
                </p>
                <ol className="mt-[3cqw] flex flex-col gap-[3.5cqw]">
                  {schedule.map(([time, what]) => (
                    <li key={time} className="flex items-baseline gap-[3cqw]">
                      <span className="w-[16cqw] shrink-0 font-serif text-[length:3.8cqw]">{time}</span>
                      <span className="h-px flex-1 border-t-2 border-dotted border-ink/25" />
                      <span className="text-[length:3.4cqw]">{what}</span>
                    </li>
                  ))}
                </ol>
                <div className="mt-[6cqw] rounded-[3cqw] bg-kraft p-[4cqw]">
                  <p className="font-serif text-[length:4.4cqw] italic">{venue}</p>
                  <div className="mt-[2.5cqw] flex gap-[2cqw] text-[length:2.8cqw] font-semibold">
                    <span className="rounded-full bg-paper px-[3cqw] py-[1.2cqw]">Google Maps</span>
                    <span className="rounded-full bg-paper px-[3cqw] py-[1.2cqw]">Waze</span>
                  </div>
                </div>
              </div>

              <div className="relative px-[8cqw] pb-[10cqw] pt-[4cqw] text-center">
                <p className="font-serif text-[length:7cqw] leading-tight">will you be there?</p>
                <div className="relative mt-[4cqw] flex flex-col gap-[2cqw] text-[length:3.6cqw] font-semibold">
                  <span
                    className={cn(
                      'rounded-full py-[2.6cqw] transition-colors duration-300',
                      at('rsvp') ? 'bg-primary text-primary-foreground' : 'border border-ink/20',
                    )}
                  >
                    yes, I’ll be there
                  </span>
                  <span className="rounded-full border border-ink/20 py-[2.6cqw]">maybe</span>
                  <span className="rounded-full border border-ink/20 py-[2.6cqw]">can’t make it</span>
                  {confetti.map((p, i) => (
                    <span
                      key={i}
                      className={cn('absolute left-1/2 top-[1cqw] h-[3cqw] w-[1.8cqw] rounded-[0.3cqw]', p.color)}
                      style={
                        at('rsvp')
                          ? {
                              transform: `translate(${p.x * 1.4}cqw, ${p.y * 1.4}cqw) rotate(${p.r}deg) scale(1)`,
                              opacity: 0,
                              transition: `transform 1000ms cubic-bezier(0.2,0.7,0.2,1) 500ms, opacity 500ms ease 1300ms`,
                            }
                          : { transform: 'translate(0, 0) scale(0)', opacity: 1, transition: 'none' }
                      }
                    />
                  ))}
                </div>
                <p
                  className="mt-[4cqw] rounded-[3cqw] bg-ink px-[4cqw] py-[3cqw] font-serif text-[length:4.4cqw] italic text-paper transition-opacity duration-500"
                  style={{ opacity: at('rsvp') ? 1 : 0, transitionDelay: at('rsvp') ? '700ms' : '0ms' }}
                >
                  salamat! see you there
                </p>
                <p className="mt-[6cqw] text-[length:2.6cqw] text-muted-foreground">made with starlit invites</p>
              </div>
            </div>
          </div>

          {/* floating music button, as on the real page */}
          <span
            className={cn(
              'absolute bottom-[5cqw] right-[5cqw] flex size-[10cqw] items-center justify-center rounded-full bg-ink/85 text-paper transition-opacity duration-500',
              at('opener', 'opening') ? 'opacity-0' : 'opacity-100',
            )}
          >
            <Music className="size-[4.5cqw]" />
          </span>

          <span className="absolute left-1/2 top-[2.4cqw] z-10 h-[4.6cqw] w-[24cqw] -translate-x-1/2 rounded-full bg-ink" />
        </div>

        {!reduced && (
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="absolute right-0.5 top-[6cqw] z-20 inline-flex size-11 items-center justify-center rounded-full text-paper"
          >
            <span className="flex size-7 items-center justify-center rounded-full bg-ink/60">
              {paused ? (
                <Play className="ml-px size-3 fill-current" aria-hidden="true" />
              ) : (
                <Pause className="size-3 fill-current" aria-hidden="true" />
              )}
            </span>
            <span className="sr-only">{paused ? 'Play the Live Invitation demo' : 'Pause the Live Invitation demo'}</span>
          </button>
        )}
      </div>
      <figcaption className="sr-only">
        An example Live Invitation for {name}: the guest taps the envelope, scratches a gold heart to reveal the name, scrolls
        through the countdown, 18 roses, program and venue, then RSVPs with confetti.
      </figcaption>
    </figure>
  )
}
