'use client'

import { useEffect, useState } from 'react'
import { Envelope } from '@/components/envelope'
import type { InvitationConfig } from '@/lib/invitations'
import { cn } from '@/lib/utils'
import { serifDisplay, useAutoOpen } from './motion'

// The one-tap opener (B2 §1): a wax-seal envelope on a starry night. The tap starts the music,
// cracks the seal and lifts the card out (the shared <Envelope>), then the whole layer fades into
// the page. "skip" goes straight in. Reduced motion opens without the sequence.

const OPEN_MS = 2700 // Envelope's sequence ends ~2.45 s after `open`
const FADE_MS = 650

const stars = [
  [8, 12, 1], [24, 6, 0.6], [44, 14, 0.8], [62, 5, 1], [80, 12, 0.7], [92, 26, 1], [6, 34, 0.6],
  [88, 52, 0.5], [12, 64, 0.8], [26, 86, 1], [50, 92, 0.6], [74, 84, 0.9], [94, 74, 0.6],
] as const

export function Opener({
  config,
  reduced,
  afterEvent,
  dateSecret,
  auto,
  onStart,
  onDone,
}: {
  config: InvitationConfig
  reduced: boolean
  afterEvent: boolean
  /** Keep the date for the scratch reveal further down. */
  dateSecret: boolean
  /** Opens by itself after a moment (our samples). */
  auto?: boolean
  /** Fires on the tap (start the music here: browsers need a user gesture). */
  onStart: () => void
  /** Fires once the opener has faded out. */
  onDone: () => void
}) {
  const [phase, setPhase] = useState<'closed' | 'opening' | 'leaving'>('closed')
  const { firstName, initial, title, cardLine } = config.celebrant

  // No page scroll behind the opener.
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
      const t = setTimeout(() => setPhase('leaving'), reduced ? 400 : OPEN_MS)
      return () => clearTimeout(t)
    }
    if (phase === 'leaving') {
      const t = setTimeout(onDone, reduced ? 0 : FADE_MS)
      return () => clearTimeout(t)
    }
  }, [phase, reduced, onDone])

  const open = () => {
    if (phase !== 'closed') return
    onStart()
    setPhase('opening')
  }

  useAutoOpen(auto, open)

  const skip = () => {
    onStart()
    onDone()
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${title} invitation`}
      className={cn(
        'fixed inset-0 z-[60] flex flex-col items-center overflow-hidden bg-ink text-paper transition-opacity motion-reduce:transition-none',
        phase === 'leaving' ? 'opacity-0' : 'opacity-100',
      )}
      style={{ transitionDuration: `${FADE_MS}ms` }}
    >
      {stars.map(([x, y, o], i) => (
        <span
          key={i}
          aria-hidden="true"
          className="animate-twinkle absolute size-1.5 rounded-full bg-foil"
          style={{ left: `${x}%`, top: `${y}%`, opacity: o, animationDelay: `${-i * 0.45}s` }}
        />
      ))}

      <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-center px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(2rem,env(safe-area-inset-top))]">
        <div
          className={cn(
            'text-center transition-opacity duration-500 motion-reduce:transition-none',
            phase === 'closed' ? 'opacity-100' : 'opacity-0',
          )}
        >
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-foil">
            {afterEvent ? 'with love and thanks' : 'you’re invited'}
          </p>
          <p className="mt-3 font-serif text-5xl italic leading-none" style={serifDisplay}>
            {title}
          </p>
        </div>

        {/* headroom: the card rises ~85% of the envelope's height. Measured from the envelope's own
            width (a % here would be of the screen, which pushed it off the page on desktop). */}
        <div className="relative mt-2 w-[min(78vw,22rem)] pt-[calc(min(78vw,22rem)*0.63)]">
          <Envelope open={phase !== 'closed'} initial={initial} hint={phase === 'closed'}>
            <p className="text-[length:3cqw] font-semibold uppercase tracking-[0.3em] text-foil">
              {afterEvent ? 'thank you' : 'you’re invited'}
            </p>
            <p className="mt-[1.5cqw] font-serif text-[length:12cqw] italic leading-none" style={serifDisplay}>
              {firstName}
            </p>
            <p className="mt-[1cqw] font-serif text-[length:5cqw]">{cardLine}</p>
            <span className="my-[2.5cqw] block h-px w-1/4 bg-foil/60" />
            {!dateSecret && <p className="text-[length:3.2cqw] capitalize text-muted-foreground">{config.event.dateLabel}</p>}
          </Envelope>
          {/* the envelope is a big tap target; this button carries the label and focus */}
          <button
            type="button"
            onClick={open}
            disabled={phase !== 'closed'}
            className="absolute inset-x-0 bottom-0 top-[30%] z-[70] rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-foil"
          >
            <span className="sr-only">Open the invitation (starts music)</span>
          </button>
        </div>

        <p
          aria-hidden="true"
          className={cn(
            'mt-10 text-sm text-paper/80 transition-opacity duration-300',
            phase === 'closed' ? 'opacity-100 motion-safe:animate-pulse' : 'opacity-0',
          )}
        >
          {auto ? 'opening…' : 'tap to open · music on'}
        </p>
      </div>

      <button
        type="button"
        onClick={skip}
        className={cn(
          'absolute right-3 top-[max(0.75rem,env(safe-area-inset-top))] inline-flex min-h-11 items-center rounded-full px-4 text-sm text-paper/70 underline-offset-4 transition-opacity hover:text-paper hover:underline',
          phase === 'closed' ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
      >
        skip opening
      </button>
    </div>
  )
}
