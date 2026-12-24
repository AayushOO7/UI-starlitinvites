'use client'

import { beaDate, dottedDate } from '@/lib/dates'
import { useEffect, useState } from 'react'
import Image from 'next/image'
import { Pause, Play } from 'lucide-react'
import { cn } from '@/lib/utils'

const SCENE_MS = 3800

const scenes = [
  {
    src: '/images/reel-1.png',
    alt: 'A debutante in a blush gown under glowing capiz chandeliers',
    kicker: 'you’re invited',
    title: 'Bea at eighteen',
    note: 'a debut in blush & gold',
  },
  {
    src: '/images/reel-2.png',
    alt: 'Eighteen roses tied with ribbon beside a sampaguita garland',
    kicker: '18 roses · 18 candles',
    title: 'be one of my eighteen',
    note: 'save your dance, tito',
  },
  {
    src: '/images/reel-3.png',
    alt: 'A garden party at dusk with banderitas and parol lanterns',
    kicker: '', // the date: see below
    title: 'see you in the garden',
    note: 'scan the QR to RSVP',
  },
]

export function ReelPlayer({ className }: { className?: string }) {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (paused) return
    const t = setTimeout(() => setIndex((i) => (i + 1) % scenes.length), SCENE_MS)
    return () => clearTimeout(t)
  }, [index, paused])

  const scene = scenes[index]

  return (
    <figure className={cn('rounded-[2rem] bg-ink p-1.5 shadow-[0_24px_50px_-12px_oklch(0.23_0.028_20/0.55)]', className)}>
      <div className="relative aspect-[9/16] overflow-hidden rounded-[1.6rem] bg-ink">
        {scenes.map((s, i) => (
          <div
            key={s.src}
            className={cn('absolute inset-0 transition-opacity duration-700', i === index ? 'opacity-100' : 'opacity-0')}
            aria-hidden={i !== index}
          >
            <Image
              src={s.src || '/placeholder.svg'}
              alt={s.alt}
              fill
              sizes="(min-width: 1024px) 240px, 45vw"
              className={cn('object-cover', i === index && !paused && 'animate-kenburns')}
              priority={i === 0}
            />
          </div>
        ))}
        <div className="absolute inset-0 bg-gradient-to-b from-ink/60 via-transparent to-ink/75" aria-hidden="true" />

        <div className="absolute inset-x-2.5 top-2.5 flex gap-1" aria-hidden="true">
          {scenes.map((s, i) => (
            <span key={s.src} className="h-[3px] flex-1 overflow-hidden rounded-full bg-paper/35">
              <span
                key={`${index}-${i}`}
                className={cn(
                  'block h-full bg-paper',
                  i < index && 'w-full',
                  i > index && 'w-0',
                  i === index && 'animate-reel-progress',
                )}
                style={
                  i === index
                    ? ({ '--reel-duration': `${SCENE_MS}ms`, animationPlayState: paused ? 'paused' : 'running' } as React.CSSProperties)
                    : undefined
                }
              />
            </span>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          className="absolute right-0.5 top-3 inline-flex size-11 items-center justify-center rounded-full text-paper"
        >
          {paused ? <Play className="size-4 fill-current" aria-hidden="true" /> : <Pause className="size-4 fill-current" aria-hidden="true" />}
          <span className="sr-only">{paused ? 'Play invitation reel' : 'Pause invitation reel'}</span>
        </button>

        <div key={index} className="absolute inset-x-0 bottom-0 p-3.5 text-paper" aria-live="polite">
          <p className="animate-rise text-[0.6rem] font-semibold uppercase tracking-[0.2em] text-foil">{scene.kicker || `sunday · ${dottedDate(beaDate())}`}</p>
          <p
            className="animate-rise mt-1 font-serif text-[1.35rem] italic leading-[1.02] [animation-delay:120ms] md:text-2xl"
            style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}
          >
            {scene.title}
          </p>
          <p className="animate-rise mt-1.5 text-[0.7rem] text-paper/80 [animation-delay:240ms]">{scene.note}</p>
        </div>
      </div>
      <figcaption className="sr-only">An example invitation reel for a debut, shown as it plays on Messenger</figcaption>
    </figure>
  )
}
