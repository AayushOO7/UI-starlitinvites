'use client'

import { NameText } from '@/components/look'
import { useEffect, useState } from 'react'
import { isDark, occasionWords, type InvitationConfig } from '@/lib/invitations'
import { cn } from '@/lib/utils'
import { serifDisplay, useAutoOpen } from './motion'

// Full-screen openers (B2 §1, FR-53), after InviteReel's best: the screen IS the invitation.
//   LetterOpener: a wax-sealed letter. Tap → seal cracks → flap swings up (liner shows) →
//                 the card rises out → fades into the page.
//   DoorsOpener:  arched capiz doors. Tap → the medallion lifts → doors swing open with petals →
//                 the names behind → fades into the page.
// Both: one tap starts the music, "skip opening" goes straight in, reduced motion skips the
// sequence, no page scroll behind, transform/opacity only. Colours come from the template theme.

type Phase = 'closed' | 'opening' | 'leaving'

type OpenerProps = {
  config: InvitationConfig
  reduced: boolean
  afterEvent: boolean
  /** Keep the date for the scratch reveal further down. */
  dateSecret: boolean
  /** Opens by itself after a moment (our samples). */
  auto?: boolean
  onStart: () => void
  onDone: () => void
}

const EASE = 'cubic-bezier(0.6, 0, 0.2, 1)'
const FADE_MS = 700

function useOpener({ reduced, auto, onStart, onDone, openMs }: Pick<OpenerProps, 'reduced' | 'auto' | 'onStart' | 'onDone'> & { openMs: number }) {
  const [phase, setPhase] = useState<Phase>('closed')

  useEffect(() => {
    const html = document.documentElement
    const previous = html.style.overflow
    html.style.overflow = 'hidden'
    return () => {
      html.style.overflow = previous
    }
  }, [])

  useEffect(() => {
    if (phase === 'opening') {
      const t = setTimeout(() => setPhase('leaving'), reduced ? 300 : openMs)
      return () => clearTimeout(t)
    }
    if (phase === 'leaving') {
      const t = setTimeout(onDone, reduced ? 0 : FADE_MS)
      return () => clearTimeout(t)
    }
  }, [phase, reduced, onDone, openMs])

  const open = () => {
    if (phase !== 'closed') return
    onStart()
    if (!auto) navigator.vibrate?.(10)
    setPhase('opening')
  }
  useAutoOpen(auto, open)
  const skip = () => {
    onStart()
    onDone()
  }
  return { phase, open, skip, closed: phase === 'closed', opened: phase !== 'closed' }
}

function SkipButton({ show, onClick, tone }: { show: boolean; onClick: () => void; tone: 'light' | 'dark' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'absolute right-3 top-[max(0.75rem,env(safe-area-inset-top))] z-[70] inline-flex min-h-11 items-center rounded-full border px-4 text-xs font-semibold backdrop-blur-sm transition-opacity',
        tone === 'light' ? 'border-ink/15 bg-paper/40 text-ink/80' : 'border-paper/25 bg-ink/20 text-paper/85',
        show ? 'opacity-100' : 'pointer-events-none opacity-0',
      )}
    >
      skip opening
    </button>
  )
}

function Shell({ phase, children, label, background }: { phase: Phase; children: React.ReactNode; label: string; background: string }) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={label}
      className={cn(
        'paper-grain fixed inset-0 z-[60] overflow-hidden [perspective:1400px] transition-opacity motion-reduce:transition-none',
        phase === 'leaving' ? 'opacity-0' : 'opacity-100',
      )}
      style={{ transitionDuration: `${FADE_MS}ms`, backgroundColor: background }}
    >
      {children}
    </div>
  )
}

/** Two halves of a gold seal that crack apart. */
function Seal({
  monogram,
  cracked,
  hint,
  className,
  style,
}: {
  monogram: string
  cracked: boolean
  hint: boolean
  className?: string
  style?: React.CSSProperties
}) {
  const face = (
    <span className="absolute inset-0 flex items-center justify-center rounded-full bg-[radial-gradient(circle_at_35%_30%,oklch(0.86_0.08_85),var(--foil)_55%,oklch(0.55_0.1_66))] shadow-[0_6px_14px_oklch(0.23_0.028_20/0.35),inset_0_-3px_6px_oklch(0.45_0.08_60/0.5)]">
      <span className="absolute inset-[9%] rounded-full border border-[oklch(0.5_0.09_62/0.45)]" />
      <span className="absolute inset-[15%] rounded-full border border-dashed border-[oklch(0.95_0.04_88/0.45)]" />
      <span className="font-script text-[1.9rem] leading-none text-[oklch(0.38_0.07_58)] drop-shadow-[0_1px_0_oklch(0.92_0.05_86/0.7)]">
        {monogram}
      </span>
    </span>
  )
  const half = (side: 'l' | 'r') => (
    <span
      className={cn(
        'absolute inset-0 transition-[transform,opacity] motion-reduce:transition-none',
        side === 'l'
          ? '[clip-path:polygon(-25%_-25%,54%_-25%,54%_0,47%_30%,56%_55%,46%_78%,52%_100%,52%_130%,-25%_130%)]'
          : '[clip-path:polygon(54%_-25%,125%_-25%,125%_130%,52%_130%,52%_100%,46%_78%,56%_55%,47%_30%,54%_0)]',
      )}
      style={{
        transform: cracked ? (side === 'l' ? 'translate(-38%, 20%) rotate(-24deg)' : 'translate(38%, 22%) rotate(20deg)') : 'none',
        opacity: cracked ? 0 : 1,
        transitionDuration: '550ms, 450ms',
        transitionDelay: '0ms, 120ms',
      }}
    >
      {face}
    </span>
  )
  return (
    <span className={cn('absolute size-[5.5rem] -translate-x-1/2 -translate-y-1/2', className)} style={style}>
      {hint && <span className="absolute -inset-2 rounded-full ring-2 ring-foil/50 motion-safe:animate-ping" />}
      {cracked && <span className="animate-burst absolute -inset-3 rounded-full border-4 border-foil" />}
      {half('l')}
      {half('r')}
    </span>
  )
}

/* ─── the wax-sealed letter ────────────────────────────────────────────── */

const V = 56 // where the flap's point sits, in % of the screen height

export function LetterOpener({ config, reduced, afterEvent, dateSecret, auto, onStart, onDone }: OpenerProps) {
  const { phase, open, skip, closed, opened } = useOpener({ reduced, auto, onStart, onDone, openMs: 2600 })
  const { celebrant, event, theme } = config
  const words = occasionWords[config.occasion]
  // dark envelopes (Christmas red, midnight, sage…) need light writing
  const onEnvelope = isDark(theme.envelope) ? 'text-paper' : 'text-ink'

  return (
    <Shell phase={phase} label={`${celebrant.title} invitation`} background={theme.envelopeDeep}>
      {/* inside of the envelope, with its liner */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[60%] opacity-70"
        style={{
          backgroundImage: `repeating-linear-gradient(45deg, ${theme.envelope} 0 10px, transparent 10px 20px), linear-gradient(180deg, oklch(0.23 0.028 20 / 0.25), transparent)`,
        }}
      />

      {/* the letter: rises out of the pocket, then comes forward */}
      <div
        aria-hidden="true"
        className="absolute inset-x-[8%] top-[11%] h-[66%] motion-reduce:transition-none"
        style={{
          transform: opened ? 'translateY(-4%) scale(1.03)' : 'translateY(14%)',
          zIndex: opened ? 40 : 10,
          transition: opened ? `transform 900ms ${EASE} 1000ms, z-index 1ms linear 1500ms` : 'none',
        }}
      >
        <div className="relative flex size-full flex-col items-center justify-center rounded-xl bg-card px-6 text-center text-ink shadow-[0_24px_60px_-20px_oklch(0.23_0.028_20/0.6)]">
          <span className="pointer-events-none absolute inset-3 rounded-lg border border-foil/60" />
          <span className="pointer-events-none absolute inset-[1.15rem] rounded-md border border-foil/30" />
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.32em] text-primary">
            {afterEvent ? 'with love and thanks' : 'you’re invited'}
          </p>
          <p className="mt-4 text-6xl leading-[0.9]"><NameText name={celebrant.firstName} style={config.web.look?.name} /></p>
          <p className="mt-3 font-serif text-xl">{config.occasion === 'parties' && !afterEvent ? celebrant.line : celebrant.cardLine}</p>
          <span className="my-5 h-px w-16 bg-foil/70" />
          {!dateSecret && <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">{event.dateLabel}</p>}
          <p className="mt-1 font-serif italic">{event.venue.name}</p>
        </div>
      </div>

      {/* front pocket. Drawn as an SVG shape, not a clip-path: Chromium can paint a clip-path
          layer unclipped while a sibling flips in 3D, which hid the letter. */}
      <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 z-20 size-full">
        <polygon points={`0,0 50,${V} 100,0 100,100 0,100`} fill={theme.envelope} />
        <polyline
          points={`0,100 50,${V + 14} 100,100`}
          fill="none"
          stroke="oklch(0.23 0.028 20 / 0.12)"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <div
        aria-hidden="true"
        className={cn('absolute inset-x-0 bottom-[max(7%,env(safe-area-inset-bottom))] z-20 px-6 text-center', onEnvelope)}
      >
        <p className="text-[0.65rem] font-semibold uppercase tracking-[0.3em] opacity-80">{words.from}</p>
        <p className="mt-2 text-5xl leading-none"><NameText name={celebrant.title} style={config.web.look?.name} /></p>
        {!dateSecret && <p className="mt-2 text-xs uppercase tracking-[0.22em] opacity-80">{event.dateLabel}</p>}
      </div>
      {/* paper grain over everything */}
      <span aria-hidden="true" className="paper-grain pointer-events-none absolute inset-0 z-[45]" />

      {/* the flap */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 origin-top [transform-style:preserve-3d] motion-reduce:transition-none"
        style={{
          height: `${V}%`,
          transform: opened ? 'rotateX(180deg)' : 'rotateX(0deg)',
          zIndex: opened ? 0 : 30,
          transition: opened ? `transform 1000ms ${EASE} 300ms, z-index 1ms linear 800ms` : 'none',
        }}
      >
        <div
          className="paper-grain absolute inset-0 [backface-visibility:hidden] [clip-path:polygon(0_0,100%_0,50%_100%)]"
          style={{ backgroundColor: theme.envelope, filter: 'brightness(1.04)' }}
        >
          <span className="absolute inset-0 bg-[linear-gradient(180deg,transparent_60%,oklch(0.23_0.028_20/0.12))]" />
          <div className={cn('mx-auto mt-[max(14%,4.25rem)] max-w-[58%] text-center', onEnvelope)}>
            <p className="font-serif text-lg italic leading-snug text-balance" style={serifDisplay}>
              {afterEvent ? 'a thank-you, with all our love' : words.flap}
            </p>
          </div>
        </div>
        {/* foil hairline along the flap's edges */}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full [backface-visibility:hidden]">
          <polyline points="0,0 50,100 100,0" fill="none" stroke="var(--foil)" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
        </svg>
        {/* inside of the flap (shows once it's up): liner pointing up */}
        <div
          className="absolute inset-0 [backface-visibility:hidden] [transform:rotateX(180deg)] [clip-path:polygon(0_100%,100%_100%,50%_0)]"
          style={{
            backgroundColor: theme.envelopeDeep,
            backgroundImage: `repeating-linear-gradient(-45deg, ${theme.envelope} 0 10px, transparent 10px 20px)`,
          }}
        />
      </div>

      <Seal monogram={celebrant.initial} cracked={opened} hint={closed} className="left-1/2 z-50" style={{ top: `${V}%` }} />

      <p
        aria-hidden="true"
        className={cn(
          'absolute inset-x-0 z-50 text-center text-sm font-medium transition-opacity duration-300',
          onEnvelope,
          closed ? 'opacity-100 motion-safe:animate-pulse' : 'opacity-0',
        )}
        style={{ top: `calc(${V}% + 3.6rem)` }}
      >
        {auto ? 'opening…' : 'tap the seal to open'}
      </p>

      <button type="button" onClick={open} disabled={!closed} className="absolute inset-0 z-[55] cursor-pointer">
        <span className="sr-only">Open the invitation (starts music)</span>
      </button>
      <SkipButton show={closed} onClick={skip} tone="light" />
    </Shell>
  )
}

/* ─── the capiz doors ──────────────────────────────────────────────────── */

const petals = Array.from({ length: 12 }, (_, i) => ({
  x: 8 + ((i * 37) % 84),
  delay: (i % 6) * 120,
  dur: 1800 + (i % 4) * 350,
  sway: (i % 2 ? 1 : -1) * (20 + (i % 3) * 12),
}))

function Door({ side, opened, theme }: { side: 'left' | 'right'; opened: boolean; theme: InvitationConfig['theme'] }) {
  return (
    <DoorLeaf
      side={side}
      theme={theme}
      className="motion-reduce:transition-none"
      style={{
        transform: opened ? `rotateY(${side === 'left' ? -112 : 112}deg)` : 'rotateY(0deg)',
        transition: opened ? `transform 1600ms ${EASE} 350ms` : 'none',
      }}
    />
  )
}

/** One arched capiz door. The opener and the reel each bring their own movement. */
export function DoorLeaf({ side, theme, className, style }: { side: 'left' | 'right'; theme: InvitationConfig['theme']; className?: string; style?: React.CSSProperties }) {
  return (
    <div
      aria-hidden="true"
      className={cn('paper-grain absolute inset-y-0 w-1/2 [backface-visibility:hidden]', side === 'left' ? 'left-0 origin-left' : 'right-0 origin-right', className)}
      style={{
        ...style,
        backgroundColor: theme.envelope,
        boxShadow: side === 'left' ? 'inset -10px 0 24px -12px oklch(0.15 0.02 160 / 0.6)' : 'inset 10px 0 24px -12px oklch(0.15 0.02 160 / 0.6)',
      }}
    >
      {/* the arched frame with capiz panes */}
      <div className={cn('absolute bottom-[6%] top-[7%] flex flex-col gap-3', side === 'left' ? 'left-[14%] right-[8%]' : 'left-[8%] right-[14%]')}>
        <div className="relative flex-[3] overflow-hidden rounded-t-full border border-foil/60 p-2.5">
          <div
            className="grid size-full grid-cols-3 grid-rows-6 gap-[3px] overflow-hidden rounded-t-full p-[3px]"
            style={{ backgroundColor: theme.envelopeDeep }}
          >
            {Array.from({ length: 18 }, (_, i) => (
              <span
                key={i}
                className="rounded-[2px] bg-[radial-gradient(circle_at_30%_25%,oklch(0.99_0.01_90),oklch(0.92_0.025_85)_55%,oklch(0.84_0.035_75))] opacity-90"
              />
            ))}
          </div>
        </div>
        <div className="relative flex-[1.1] rounded-md border border-foil/60">
          <span className="absolute inset-2.5 rounded-sm border border-foil/30" />
        </div>
      </div>
      {/* handle */}
      <span
        className={cn('absolute top-1/2 h-14 w-1.5 -translate-y-1/2 rounded-full bg-foil shadow-sm', side === 'left' ? 'right-3' : 'left-3')}
      />
    </div>
  )
}

export function DoorsOpener({ config, reduced, afterEvent, dateSecret, auto, onStart, onDone }: OpenerProps) {
  const { phase, open, skip, closed, opened } = useOpener({ reduced, auto, onStart, onDone, openMs: 2900 })
  const { celebrant, event, theme } = config

  return (
    <Shell phase={phase} label={`${celebrant.title} invitation`} background={theme.paper}>
      {/* what's behind the doors */}
      <div aria-hidden="true" className="absolute inset-0 flex flex-col items-center justify-center px-8 text-center text-ink">
        <p className="text-[0.65rem] font-semibold uppercase tracking-[0.32em] text-primary">
          {afterEvent ? 'with love and thanks' : occasionWords[config.occasion].behindDoors}
        </p>
        <p className="mt-5 text-balance text-6xl leading-[0.95]"><NameText name={celebrant.title} style={config.web.look?.name} /></p>
        <p className="mt-4 font-serif text-2xl">{afterEvent ? celebrant.pastLine : celebrant.line}</p>
        <span className="my-6 h-px w-16 bg-foil/70" />
        {!dateSecret && <p className="text-xs uppercase tracking-[0.22em] text-muted-foreground">{event.dateLabel}</p>}
      </div>

      {opened && !reduced &&
        petals.map((p, i) => (
          <span
            key={i}
            aria-hidden="true"
            className="animate-fall absolute -top-6 z-30 h-3.5 w-2.5 rounded-[70%_0_70%_0] bg-[oklch(0.86_0.05_20)]"
            style={
              {
                left: `${p.x}%`,
                animationDelay: `${500 + p.delay}ms`,
                animationIterationCount: 1,
                '--fall-duration': `${p.dur}ms`,
                '--sway': `${p.sway}px`,
                '--spin': '260deg',
              } as React.CSSProperties
            }
          />
        ))}

      <Door side="left" opened={opened} theme={theme} />
      <Door side="right" opened={opened} theme={theme} />

      {/* medallion over the seam */}
      <div
        aria-hidden="true"
        className="absolute left-1/2 top-[44%] z-40 flex flex-col items-center transition-[opacity,transform] duration-500 motion-reduce:transition-none"
        style={{ opacity: closed ? 1 : 0, transform: `translate(-50%, -50%) scale(${closed ? 1 : 1.15})` }}
      >
        <span
          className="relative flex size-28 items-center justify-center rounded-full border border-foil shadow-[0_10px_30px_-10px_oklch(0.1_0.02_160/0.8)]"
          style={{ backgroundColor: theme.envelopeDeep }}
        >
          <span className="absolute inset-1.5 rounded-full border border-foil/50" />
          <span className="font-script text-4xl text-foil">{celebrant.initial}</span>
          {closed && <span className="absolute -inset-2 rounded-full ring-2 ring-foil/40 motion-safe:animate-ping" />}
        </span>
        <p
          className="mt-4 whitespace-nowrap rounded-full border border-foil/50 px-4 py-2 text-center text-[0.65rem] font-semibold uppercase tracking-[0.3em] text-[oklch(0.95_0.02_90)]"
          style={{ backgroundColor: theme.envelopeDeep }}
        >
          {afterEvent ? 'with love and thanks' : 'you’re invited'}
        </p>
      </div>

      <p
        aria-hidden="true"
        className={cn(
          'absolute inset-x-0 bottom-[max(8%,env(safe-area-inset-bottom))] z-40 text-center text-sm text-paper/85 transition-opacity duration-300',
          closed ? 'opacity-100 motion-safe:animate-pulse' : 'opacity-0',
        )}
      >
        {auto ? 'opening…' : 'tap to open the doors'}
      </p>

      <button type="button" onClick={open} disabled={!closed} className="absolute inset-0 z-[55] cursor-pointer">
        <span className="sr-only">Open the invitation (starts music)</span>
      </button>
      <SkipButton show={closed} onClick={skip} tone="dark" />
    </Shell>
  )
}
