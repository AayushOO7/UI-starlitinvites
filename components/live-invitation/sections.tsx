'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { Armchair, Baby, CalendarPlus, Car, Check, Flame, Flower2, Gem, Gift, Heart, Info, MapPin, Navigation, Plus, ShoppingBag, X } from 'lucide-react'
import type { HeroLayout, InvitationConfig, PhotoShape, Venue as VenueInfo } from '@/lib/invitations'
import { defaultLook, downloadIcs, googleCalendarUrl, mapsUrls, occasionWords, timeAbroad } from '@/lib/invitations'
import { cn } from '@/lib/utils'
import { Art } from '@/components/art'
import { NameText, Ornament } from '@/components/look'
import { Banderitas, flagColors } from '@/components/motifs'
import { ConfettiBurst, Eyebrow, Rise, serifDisplay, useInView } from './motion'

// The scroll sections of a Live Invitation (B2 §3–11, §13). Each takes the config and renders one
// block; LiveInvitation decides which ones show and in what order.

function SectionTitle({ eyebrow, children, tone = 'light' }: { eyebrow: string; children: React.ReactNode; tone?: 'light' | 'dark' }) {
  return (
    <Rise className="text-center">
      <Eyebrow tone={tone} className="justify-center">
        {eyebrow}
      </Eyebrow>
      <h2 className="mt-3 font-serif text-4xl leading-[1.02] tracking-tight text-balance" style={serifDisplay}>
        {children}
      </h2>
    </Rise>
  )
}

/* ─── 3 · hero ─────────────────────────────────────────────────────────── */

function WriteOn({ text, play }: { text: string; play: boolean }) {
  // A calligraphy-style write-on: letters ink in one after another (opacity + a tiny lift).
  return (
    <span aria-label={text} className="inline-block">
      {/* letters grouped per word, so long names wrap between words, never mid-word */}
      {text.split(' ').map((word, w, words) => {
        const start = words.slice(0, w).join(' ').length + (w > 0 ? 1 : 0)
        return (
          <span key={w} aria-hidden="true">
            {w > 0 && ' '}
            <span className="inline-block whitespace-nowrap">
              {Array.from(word).map((ch, i) => (
                <span
                  key={i}
                  className={cn(
                    'inline-block transition-[opacity,transform] duration-500 motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none',
                    play ? 'translate-y-0 opacity-100' : 'translate-y-1 opacity-0',
                  )}
                  style={{ transitionDelay: play ? `${200 + (start + i) * 70}ms` : '0ms' }}
                >
                  {ch}
                </span>
              ))}
            </span>
          </span>
        )
      })}
    </span>
  )
}

/** How the hero picture is framed, per design (`Look.hero`). */
function HeroFrame({ layout, children }: { layout: HeroLayout; children: React.ReactNode }) {
  if (layout === 'cinema') {
    return (
      <div className="relative aspect-[4/5] overflow-hidden bg-kraft">
        {children}
        <div className="absolute inset-0 bg-gradient-to-b from-ink/25 via-transparent to-paper" />
      </div>
    )
  }
  if (layout === 'arch') {
    return (
      <div className="px-10 pt-10">
        <div className="rounded-t-full p-2 ring-1 ring-foil/70">
          <div className="relative aspect-[3/4] overflow-hidden rounded-t-full bg-kraft shadow-[0_20px_40px_-24px_oklch(0.23_0.028_20/0.6)]">{children}</div>
        </div>
      </div>
    )
  }
  if (layout === 'oval') {
    return (
      <div className="flex justify-center pt-10">
        <div className="relative w-[72%] rounded-[50%] p-2.5 ring-1 ring-foil/70">
          <span aria-hidden="true" className="absolute -inset-2 rounded-[50%] border border-dashed border-foil/40" />
          <div className="relative aspect-[4/5] overflow-hidden rounded-[50%] bg-kraft">{children}</div>
        </div>
      </div>
    )
  }
  if (layout === 'framed') {
    // piña: an embroidered double border with little leaf corners
    return (
      <div className="px-7 pt-9">
        <div className="relative border border-foil/60 p-3">
          <span aria-hidden="true" className="absolute inset-1.5 border border-dashed border-leaf/50" />
          {['-left-2 -top-2', '-right-2 -top-2 rotate-90', '-bottom-2 -right-2 rotate-180', '-bottom-2 -left-2 -rotate-90'].map((pos) => (
            <span key={pos} aria-hidden="true" className={cn('absolute size-4 rounded-[0_100%] bg-leaf/60', pos)} />
          ))}
          <div className="relative aspect-[4/5] overflow-hidden bg-kraft">{children}</div>
        </div>
      </div>
    )
  }
  if (layout === 'moon') {
    return (
      <div className="flex justify-center pt-10">
        <div className="relative w-[80%]">
          <span aria-hidden="true" className="absolute -inset-3 rounded-full border-2 border-dotted border-foil/50" />
          <div className="relative aspect-square overflow-hidden rounded-full bg-kraft shadow-[0_0_60px_-10px_var(--foil)]">{children}</div>
        </div>
      </div>
    )
  }
  // polaroid: a tilted snapshot with tape, confetti dots around it
  return (
    <div className="relative px-10 pt-12">
      {Array.from({ length: 14 }, (_, i) => (
        <span
          key={i}
          aria-hidden="true"
          className={cn('absolute size-2 rounded-full opacity-60', flagColors[i % flagColors.length])}
          style={{ left: `${(i * 41) % 94}%`, top: `${(i * 29) % 90}%` }}
        />
      ))}
      <div className="relative -rotate-3 bg-card p-3 pb-14 shadow-[0_18px_30px_-16px_oklch(0.23_0.028_20/0.55)]">
        <span aria-hidden="true" className="absolute -top-3 left-1/2 h-6 w-24 -translate-x-1/2 rotate-2 bg-kraft/80 shadow-sm" />
        <div className="relative aspect-square overflow-hidden bg-kraft">{children}</div>
      </div>
    </div>
  )
}

export function Hero({
  config,
  loaded,
  play,
  afterEvent,
  dateSecret = false,
}: {
  config: InvitationConfig
  /** Start loading the photo (on the opener tap). */
  loaded: boolean
  /** Play the write-on and Ken Burns (once the opener is gone). */
  play: boolean
  afterEvent: boolean
  /** The scratch reveal below shows the date, so the hero only teases it. */
  dateSecret?: boolean
}) {
  const { celebrant, event, photos } = config
  const look = config.web.look ?? defaultLook
  const media = photos.hero.art ? (
    <Art kind={photos.hero.art} initial={config.celebrant.initial} />
  ) : (
    loaded && (
      <Image
        src={photos.hero.src}
        alt={photos.hero.alt}
        fill
        sizes="(min-width: 1024px) 430px, 100vw"
        className={cn('object-cover object-top', play && 'animate-kenburns')}
      />
    )
  )
  const long = celebrant.name.length > 14
  const nameSize =
    look.name === 'script'
      ? long ? 'text-[3.4rem] leading-[1.05]' : 'text-7xl leading-[0.95]'
      : look.name === 'serif'
        ? long ? 'text-[2.7rem] leading-[1.02]' : 'text-6xl leading-[0.98]'
        : long ? 'text-[2.5rem] leading-[1.05]' : 'text-[3.6rem] leading-none'
  return (
    <section aria-labelledby="li-name" className={cn('relative', look.hero === 'polaroid' && 'overflow-hidden')}>
      <HeroFrame layout={look.hero}>{media}</HeroFrame>
      <div className={cn('relative px-6 text-center', look.hero === 'cinema' ? '-mt-28' : 'mt-6')}>
        {/* a burst of confetti as the opener fades into the page */}
        <ConfettiBurst burst={play ? 1 : 0} className="top-6" />
        <p className="font-serif text-3xl italic text-primary" style={serifDisplay}>
          <WriteOn text={afterEvent ? 'thank you for celebrating' : 'you’re invited'} play={play} />
        </p>
        <h1 id="li-name" className={cn('mt-1 text-balance', nameSize)}>
          <NameText name={celebrant.name} style={look.name} />
        </h1>
        <p className="mt-2 font-serif text-2xl">{afterEvent ? celebrant.pastLine : celebrant.line}</p>
        {config.hosts && !afterEvent && (
          <p className="mt-3 text-sm text-muted-foreground">
            {config.hosts.line}
            {config.hosts.names.map((n) => (
              <span key={n} className="block font-serif text-lg italic leading-snug text-ink">
                {n}
              </span>
            ))}
          </p>
        )}
        <Rise className="mt-6 flex flex-col items-center gap-1">
          {dateSecret ? (
            <>
              <p className="font-serif text-xl italic">{event.venue.name}</p>
              <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                the date? scratch the heart below
                <span aria-hidden="true" className="inline-block motion-safe:animate-bounce">↓</span>
              </p>
            </>
          ) : (
            <>
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-muted-foreground">{event.dateLabel}</p>
              <p className="font-serif text-xl italic">
                {event.timeLabel}
                {event.endLabel && ` – ${event.endLabel}`} · {event.venue.name}
              </p>
              <TimeAbroad config={config} />
              {event.second && (
                <p className="mt-2 text-sm">
                  then {event.second.label}
                  <span className="block font-serif text-lg italic">
                    {event.second.timeLabel} · {event.second.venue.name}
                  </span>
                </p>
              )}
              <span className="h-5" />
            </>
          )}
        </Rise>
      </div>
    </section>
  )
}

/** Guests abroad see the start on their own clock too (worked out on their phone, so only there). */
function TimeAbroad({ config, className }: { config: InvitationConfig; className?: string }) {
  const [note, setNote] = useState<string | null>(null)
  useEffect(() => setNote(timeAbroad(config.event.start)), [config.event.start])
  return note ? <p className={cn('mt-1 text-sm text-muted-foreground', className)}>{note}</p> : null
}

/* ─── 4 · countdown ────────────────────────────────────────────────────── */

function remaining(target: number, now: number) {
  const s = Math.max(0, Math.floor((target - now) / 1000))
  return [
    [Math.floor(s / 86400), 'days'],
    [Math.floor((s % 86400) / 3600), 'hours'],
    [Math.floor((s % 3600) / 60), 'min'],
    [s % 60, 'sec'],
  ] as const
}

export function Countdown({ config }: { config: InvitationConfig }) {
  const target = new Date(config.event.start).getTime()
  const [now, setNow] = useState<number | null>(null)
  const [ref, inView] = useInView<HTMLElement>('0px')

  useEffect(() => {
    setNow(Date.now())
    if (!inView) return
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [inView])

  return (
    <section ref={ref} aria-label="Countdown to the party" className="px-6 py-12">
      <SectionTitle eyebrow="counting down">the big night is almost here.</SectionTitle>
      <Rise delay={120} className="mt-7 grid grid-cols-4 gap-2">
        {remaining(target, now ?? target).map(([n, label]) => (
          <div key={label} className="rounded-2xl bg-kraft px-1 py-4 text-center">
            <p className="font-serif text-4xl leading-none tabular-nums">{now === null ? '–' : String(n).padStart(2, '0')}</p>
            <p className="mt-2 text-[0.8125rem] text-muted-foreground">{label}</p>
          </div>
        ))}
      </Rise>
    </section>
  )
}

/* ─── 5 · message ──────────────────────────────────────────────────────── */

function Garland() {
  // A sampaguita garland hanging in a soft curve, swaying gently.
  const flowers = Array.from({ length: 13 }, (_, i) => {
    const t = i / 12
    return { x: 6 + t * 88, y: 8 + Math.sin(t * Math.PI) * 26 }
  })
  return (
    <div aria-hidden="true" className="animate-sway mx-auto w-64">
      <svg viewBox="0 0 100 44" className="w-full overflow-visible">
        <path d="M6 8 Q50 60 94 8" fill="none" stroke="currentColor" strokeWidth="0.6" className="text-leaf/70" />
        {flowers.map((f, i) => (
          <g key={i} transform={`translate(${f.x} ${f.y})`}>
            {i % 2 === 0 && <ellipse cx="-2.6" cy="1.4" rx="2" ry="1" transform="rotate(30)" className="fill-leaf/70" />}
            {[0, 72, 144, 216, 288].map((r) => (
              <ellipse key={r} cx="0" cy="-1.9" rx="1.3" ry="2" transform={`rotate(${r})`} className="fill-card stroke-ink/15" strokeWidth="0.2" />
            ))}
            <circle r="0.8" className="fill-foil" />
          </g>
        ))}
        <path d="M50 34 L48 44 M50 34 L52 44" stroke="currentColor" strokeWidth="0.6" className="text-leaf/70" />
      </svg>
    </div>
  )
}

export function Message({ config, afterEvent }: { config: InvitationConfig; afterEvent: boolean }) {
  const m = afterEvent ? config.content.afterEvent : config.content.message
  return (
    <section aria-label={`A note from ${occasionWords[config.occasion].hosts}`} className="bg-kraft/60 px-6 pb-14 pt-10 text-center">
      {(() => {
        const o = config.web.look?.ornament ?? 'sampaguita'
        if (o === 'sampaguita' || o === 'leaf' || o === 'star') return <Garland />
        if (o === 'flags') return <Banderitas count={16} className="justify-center" />
        return <Ornament kind={o} className="scale-150 py-3" />
      })()}
      <Rise className="mt-6">
        <Eyebrow className="justify-center">
          {afterEvent ? 'from all of us' : config.occasion === 'wedding' ? 'a note from the two of us' : config.occasion === 'parties' ? 'a note from the hosts' : 'a note from the family'}
        </Eyebrow>
        <p className="mt-4 font-serif text-2xl italic leading-snug text-balance" style={serifDisplay}>
          “{m.text}”
        </p>
        <p className="mt-5 text-sm text-muted-foreground">with love, {m.from}</p>
      </Rise>
    </section>
  )
}

/* ─── 6 · gallery ──────────────────────────────────────────────────────── */

function Shaped({ shape, children }: { shape: PhotoShape; children: React.ReactNode }) {
  if (shape === 'capiz') {
    return (
      <div className="relative aspect-[4/5] overflow-hidden rounded-md bg-[oklch(0.42_0.06_45)] p-[5px]">
        <div className="relative size-full overflow-hidden rounded-[3px]">
          {children}
          {/* capiz window: pearly panes in a wooden grid */}
          <span className="absolute inset-0 bg-[radial-gradient(circle_at_30%_25%,oklch(0.99_0.01_90/0.25),transparent_60%)]" />
          <span className="absolute inset-0 bg-[linear-gradient(90deg,oklch(0.42_0.06_45)_4px,transparent_4px),linear-gradient(0deg,oklch(0.42_0.06_45)_4px,transparent_4px)] bg-[length:33.4%_25%] bg-[position:-2px_-2px]" />
        </div>
      </div>
    )
  }
  return (
    <div
      className={cn(
        'relative overflow-hidden border-4 border-card shadow-[0_10px_24px_-12px_oklch(0.23_0.028_20/0.45)]',
        shape === 'arch' ? 'aspect-[4/5] rounded-t-full rounded-b-2xl' : 'mx-auto aspect-square w-[92%] rounded-full',
      )}
    >
      {children}
    </div>
  )
}

export function Gallery({ config }: { config: InvitationConfig }) {
  // Drawings aren't memories: only call them "our favorite moments" when there are real photos.
  const ownPhotos = config.photos.gallery.some((p) => !p.art)
  const [ref, inView] = useInView<HTMLDivElement>()
  // Native lazy-loading starts far ahead of the screen; only load the photos once we're close.
  const [nearRef, near] = useInView<HTMLElement>('600px 0px')
  return (
    <section ref={nearRef} aria-label="Photos" className="py-12">
      <div className="px-6">
        <SectionTitle eyebrow={ownPhotos ? config.content.galleryEyebrow : 'made with love'}>
          {ownPhotos ? <>a few of our <em className="text-primary">favorite</em> moments.</> : <>a little something, <em className="text-primary">just for you.</em></>}
        </SectionTitle>
      </div>
      <div
        ref={ref}
        className="no-scrollbar mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-6 px-6 pb-2"
      >
        {config.photos.gallery.map((p, i) => (
          <figure key={`${p.src}-${i}`} className="w-[70%] shrink-0 snap-start self-center">
            <Shaped shape={p.shape}>
              {p.art ? (
                <Art kind={p.art} initial={config.celebrant.initial} />
              ) : near && (
                <Image
                  src={p.src}
                  alt={p.alt}
                  fill
                  sizes="300px"
                  loading="lazy"
                  className={cn(
                    'object-cover transition-[opacity,transform] duration-1000 ease-out motion-reduce:scale-100 motion-reduce:opacity-100 motion-reduce:transition-none',
                    inView ? 'scale-100 opacity-100' : 'scale-110 opacity-0',
                  )}
                  style={{ transitionDelay: inView ? `${i * 120}ms` : '0ms' }}
                />
              )}
            </Shaped>
          </figure>
        ))}
      </div>
      <p className="mt-3 text-center text-[0.8125rem] text-muted-foreground">swipe for more →</p>
    </section>
  )
}

/* ─── 7 · 18 roses / candles / treasures ───────────────────────────────── */

const listIcons: Record<string, typeof Flower2> = { roses: Flower2, candles: Flame, treasures: Gem }

export function DebutLists({ config }: { config: InvitationConfig }) {
  const lists = config.content.lists ?? []
  const [active, setActive] = useState(0)
  const list = lists[active]
  if (!list) return null
  const Icon = listIcons[list.key] ?? Heart
  const heading = config.content.listsHeading ?? { eyebrow: 'the eighteens', title: 'the people who made her who she is.' }
  const words = heading.title.split(' ')

  return (
    <section aria-label={heading.eyebrow} className="px-6 py-12">
      <SectionTitle eyebrow={heading.eyebrow}>
        {words.slice(0, -2).join(' ')} <em className="text-primary">{words.slice(-2).join(' ')}</em>
      </SectionTitle>
      {lists.length > 1 && (
      <div
        role="tablist"
        aria-label="Lists"
        className="mt-7 grid gap-1.5 rounded-full border border-ink/15 bg-card p-1"
        style={{ gridTemplateColumns: `repeat(${lists.length}, minmax(0, 1fr))` }}
      >
        {lists.map((l, i) => (
          <button
            key={l.key}
            type="button"
            role="tab"
            id={`tab-${l.key}`}
            aria-selected={i === active}
            aria-controls={`panel-${l.key}`}
            onClick={() => setActive(i)}
            className={cn(
              'min-h-11 rounded-full px-2 text-sm font-semibold transition-colors',
              i === active ? 'bg-ink text-paper' : 'text-ink/70 hover:text-ink',
            )}
          >
            {l.label}
          </button>
        ))}
      </div>
      )}
      <div key={list.key} role="tabpanel" id={`panel-${list.key}`} aria-labelledby={`tab-${list.key}`} className="mt-6">
        {lists.length === 1 && <p className="mt-6 text-center font-serif text-2xl">{list.label}</p>}
        <p className="text-center font-serif text-lg italic text-muted-foreground">{list.intro}</p>
        {list.names.length === 0 ? (
          <div className="animate-rise mx-auto mt-5 max-w-xs rounded-[1.25rem] border border-dashed border-foil/60 bg-card px-5 py-6 text-center">
            <Icon className="mx-auto size-6 text-primary" aria-hidden="true" />
            <p className="mt-2 font-serif text-lg italic">names revealed on the night</p>
            <p className="mt-1 text-[0.8125rem] text-muted-foreground">a little surprise for the program</p>
          </div>
        ) : (
        <ol className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5">
          {list.names.map((n, i) => (
            <li
              key={n}
              className="animate-rise flex items-center gap-2 border-b border-ink/10 pb-2 text-[0.95rem]"
              style={{ animationDelay: `${i * 35}ms` }}
            >
              <Icon className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
              <span className="min-w-0">{n}</span>
            </li>
          ))}
        </ol>
        )}
      </div>
    </section>
  )
}

/* ─── 8 · schedule ─────────────────────────────────────────────────────── */

/** "5:30pm" fits its little circle on two lines; "5:00pm" is just "5pm". */
const timeParts = (time: string) => {
  const m = /^(\d{1,2})(:\d\d)\s?(am|pm)$/.exec(time.trim())
  return !m ? [time] : m[2] === ':00' ? [m[1] + m[3]] : [m[1] + m[2], m[3]]
}

export function Schedule({ config }: { config: InvitationConfig }) {
  const items = config.content.schedule
  return (
    <section aria-label="The program" className="bg-kraft/60 px-6 py-12">
      <SectionTitle eyebrow="the program">how the {occasionWords[config.occasion].day} unfolds.</SectionTitle>
      <ol className="mt-8 flex flex-col">
        {items.map((s, i) => (
          <li key={i} className="relative flex gap-4 pb-6 last:pb-0">
            {i < items.length - 1 && (
              <span aria-hidden="true" className="absolute bottom-0 left-[1.4rem] top-12 w-px border-l-2 border-dotted border-ink/25" />
            )}
            <Rise delay={i * 80} className="flex gap-4">
              <span
                className="flex size-12 shrink-0 flex-col items-center justify-center rounded-full border-2 border-ink bg-paper text-center font-serif text-[0.8125rem] italic leading-[1.05]"
              >
                {s.time ? timeParts(s.time).map((p) => <span key={p}>{p}</span>) : <Heart className="size-4 text-primary" aria-hidden="true" />}
              </span>
              <div className="pt-2.5">
                <h3 className="font-serif text-xl leading-tight">{s.title}</h3>
                {s.detail && <p className="mt-0.5 text-sm text-muted-foreground">{s.detail}</p>}
              </div>
            </Rise>
          </li>
        ))}
      </ol>
    </section>
  )
}

/* ─── 9 · venue ────────────────────────────────────────────────────────── */

/** One place: a drawn map with a pin, the name, and buttons to get there. */
function Place({ venue, title, time, delay }: { venue: VenueInfo; title?: string; time?: string; delay: number }) {
  const urls = mapsUrls(venue)
  const which = title ? ` to ${title}` : ''
  return (
    <Rise delay={delay} className="overflow-hidden rounded-[1.25rem] border border-ink/10 bg-card">
      {/* a drawn map: light streets on kraft with a pin (no map API needed) */}
      <div aria-hidden="true" className={cn('relative bg-kraft', title ? 'h-28' : 'h-40')}>
        <span className="absolute inset-0 bg-[linear-gradient(90deg,oklch(0.978_0.011_85/0.8)_6px,transparent_6px),linear-gradient(0deg,oklch(0.978_0.011_85/0.8)_6px,transparent_6px)] bg-[length:72px_56px] bg-[position:18px_10px]" />
        <span className="absolute -left-6 top-1/2 h-4 w-[130%] -rotate-12 bg-card/90" />
        <span className="absolute bottom-0 right-0 h-16 w-28 rounded-tl-[3rem] bg-[oklch(0.62_0.12_250)]/25" />
        <span className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center">
          <span className="flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_3px_0_0_var(--ink)]">
            <MapPin className="size-5" />
          </span>
          <span className="mt-1 h-2 w-4 rounded-[50%] bg-ink/20" />
        </span>
      </div>
      <div className="p-5">
        {title && (
          <p className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-3 text-sm font-semibold text-primary">
            <span>{title}</span>
            <span>{time}</span>
          </p>
        )}
        <h3 className="font-serif text-2xl italic leading-tight" style={serifDisplay}>
          {venue.name}
        </h3>
        {venue.address && venue.address !== venue.name && <p className="mt-1 text-sm text-muted-foreground">{venue.address}</p>}
        <div className="mt-4 grid grid-cols-2 gap-2">
          <a
            href={urls.google}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-ink px-3 text-sm font-semibold text-paper transition-transform active:scale-[0.98]"
          >
            <MapPin className="size-4" aria-hidden="true" />
            Google Maps<span className="sr-only">{which}</span>
          </a>
          <a
            href={urls.waze}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border-2 border-ink px-3 text-sm font-semibold transition-colors hover:bg-ink hover:text-paper"
          >
            <Navigation className="size-4" aria-hidden="true" />
            Waze<span className="sr-only">{which}</span>
          </a>
        </div>
      </div>
    </Rise>
  )
}

export function Venue({ config }: { config: InvitationConfig }) {
  const { venue, second, firstLabel, timeLabel } = config.event
  return (
    <section aria-label="Venue" className="px-6 py-12">
      <SectionTitle eyebrow="where">{second ? 'two stops, one celebration.' : 'find your way to us.'}</SectionTitle>
      <div className="mt-7 flex flex-col">
        <Place venue={venue} title={second && firstLabel} time={timeLabel} delay={100} />
        {second && (
          <>
            <span aria-hidden="true" className="mx-auto h-8 border-l-2 border-dotted border-ink/30" />
            <Place venue={second.venue} title={second.label} time={second.timeLabel} delay={160} />
          </>
        )}
      </div>
    </section>
  )
}

/* ─── good to know: the host's own notes ───────────────────────────────── */

const noteIcons: Record<string, typeof Gift> = { kids: Baby, seats: Armchair, gifts: Gift, bring: ShoppingBag, parking: Car }

/** Open, not folded away: these are the questions guests would otherwise ask the host. */
export function Notes({ config }: { config: InvitationConfig }) {
  return (
    <section aria-label="Good to know" className="px-6 py-12">
      <SectionTitle eyebrow="good to know">before you come.</SectionTitle>
      <Rise delay={100} className="mt-7">
        <dl className="flex flex-col divide-y divide-ink/10 rounded-[1.25rem] border border-ink/10 bg-card px-5">
          {(config.content.notes ?? []).map((n) => {
            const Icon = noteIcons[n.key] ?? Info
            return (
              <div key={n.key} className="grid grid-cols-[2.75rem_minmax(0,1fr)] gap-x-3 py-4">
                <span aria-hidden="true" className="row-span-2 flex size-11 items-center justify-center rounded-full bg-kraft text-primary">
                  <Icon className="size-5" />
                </span>
                <dt className="text-sm text-muted-foreground">{n.label}</dt>
                <dd className="whitespace-pre-line text-base leading-snug [overflow-wrap:anywhere]">{n.text}</dd>
              </div>
            )
          })}
        </dl>
      </Rise>
    </section>
  )
}

/* ─── 10 · dress code ──────────────────────────────────────────────────── */

export function DressCode({ config }: { config: InvitationConfig }) {
  const d = config.content.dressCode
  return (
    <section aria-label="Dress code" className="bg-kraft/60 px-6 py-12">
      <SectionTitle eyebrow="dress code">
        <em className="text-primary">{d.name}</em>
      </SectionTitle>
      {d.swatches.length > 0 && (
        <Rise delay={100} className="mt-7 flex flex-wrap justify-center gap-x-4 gap-y-3">
          {d.swatches.map((s, i) => (
            <div key={`${s.color}-${i}`} className="flex flex-col items-center gap-2">
              <span
                className="animate-pop size-14 rounded-full border-4 border-card shadow-[0_6px_14px_-8px_oklch(0.23_0.028_20/0.5)]"
                style={{ background: s.color, animationDelay: `${200 + i * 90}ms` }}
              />
              {s.label && <span className="text-[0.8125rem] text-muted-foreground">{s.label}</span>}
            </div>
          ))}
        </Rise>
      )}
      {(d.dos.length > 0 || d.donts.length > 0) && (
        <Rise delay={180} className="mt-8 flex flex-col gap-4">
          {d.dos.length > 0 && (
            <ul className="flex flex-wrap justify-center gap-2" aria-label="Yes, please">
              {d.dos.map((x) => (
                <li key={x} className="inline-flex items-center gap-1.5 rounded-full border border-leaf/30 bg-card px-3 py-1.5 text-sm">
                  <Check className="size-3.5 text-leaf" aria-hidden="true" />
                  {x}
                </li>
              ))}
            </ul>
          )}
          {d.donts.length > 0 && (
            <ul className="flex flex-wrap justify-center gap-2" aria-label="Please skip">
              {d.donts.map((x) => (
                <li key={x} className="inline-flex items-center gap-1.5 rounded-full border border-ink/15 px-3 py-1.5 text-sm text-muted-foreground">
                  <X className="size-3.5 text-primary" aria-hidden="true" />
                  {x}
                </li>
              ))}
            </ul>
          )}
        </Rise>
      )}
    </section>
  )
}

/* ─── 11 · gifts + FAQ ─────────────────────────────────────────────────── */

export function Gifts({ config }: { config: InvitationConfig }) {
  return (
    <section aria-label="Gift notes" className="px-6 pt-12">
      <Rise className="rounded-[1.25rem] border border-dashed border-foil/70 bg-card px-5 py-6 text-center">
        <Eyebrow className="justify-center">about gifts</Eyebrow>
        <p className="mt-3 font-serif text-lg italic leading-snug text-balance">{config.content.gifts}</p>
      </Rise>
    </section>
  )
}

export function Faq({ config }: { config: InvitationConfig }) {
  return (
    <section aria-label="Good to know" className="px-6 py-12">
      <SectionTitle eyebrow="good to know">a few quick answers.</SectionTitle>
      <Rise delay={100} className="mt-6 border-t border-ink/15">
        {config.content.faq.map((f) => (
          <details key={f.q} className="group border-b border-ink/15">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 font-serif text-lg leading-snug [&::-webkit-details-marker]:hidden">
              {f.q}
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-ink/20 transition-transform group-open:rotate-45 group-open:border-primary group-open:bg-primary group-open:text-primary-foreground">
                <Plus className="size-4" aria-hidden="true" />
              </span>
            </summary>
            <p className="pb-4 text-[0.95rem] leading-relaxed text-muted-foreground">{f.a}</p>
          </details>
        ))}
      </Rise>
    </section>
  )
}

/* ─── save the date: calendar + countdown ──────────────────────────────── */

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

export function SaveTheDate({ config }: { config: InvitationConfig }) {
  // Read the date straight from the ISO string, so it is the PH date wherever the guest is.
  const [y, m, d] = config.event.start.slice(0, 10).split('-').map(Number)
  const firstWeekday = new Date(Date.UTC(y, m - 1, 1)).getUTCDay()
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate()
  const cells = [...Array.from({ length: firstWeekday }, () => 0), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)]

  return (
    <section aria-label="Save the date" className="px-6 py-12">
      <SectionTitle eyebrow="save the date">
        mark your <em className="text-primary">calendar.</em>
      </SectionTitle>
      <Rise delay={100} className="mx-auto mt-7 max-w-sm rounded-[1.5rem] border border-foil/40 bg-card p-5 shadow-[0_20px_40px_-28px_oklch(0.23_0.028_20/0.5)]">
        <p className="text-center font-script text-5xl leading-none">{MONTHS[m - 1]}</p>
        <p className="mt-1 text-center text-[0.8125rem] uppercase tracking-[0.3em] text-muted-foreground">{y}</p>
        <TimeAbroad config={config} className="mt-2 text-center" />
        <div className="mt-4 grid grid-cols-7 gap-y-1 text-center" role="grid" aria-label={`${MONTHS[m - 1]} ${y}`}>
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((w, i) => (
            <span key={i} className="pb-1 text-[0.8125rem] font-semibold uppercase text-muted-foreground">
              {w}
            </span>
          ))}
          {cells.map((day, i) => (
            <span
              key={i}
              role="gridcell"
              aria-current={day === d ? 'date' : undefined}
              className="relative flex aspect-square items-center justify-center font-serif text-[0.95rem]"
            >
              {day === d ? (
                <>
                  <span className="absolute inset-0.5 rounded-full border-2 border-primary" />
                  <span className="relative font-semibold text-primary">{day}</span>
                  <Heart className="absolute -right-0.5 -top-0.5 size-3 fill-primary text-primary" aria-hidden="true" />
                </>
              ) : (
                day || ''
              )}
            </span>
          ))}
        </div>
      </Rise>
      <CountdownRow config={config} />
      <Rise delay={200} className="mt-5 grid grid-cols-2 gap-2">
        <a
          href={googleCalendarUrl(config)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-full border-2 border-ink px-3 text-sm font-semibold transition-colors hover:bg-ink hover:text-paper"
        >
          <CalendarPlus className="size-4" aria-hidden="true" />
          Google
        </a>
        <button
          type="button"
          onClick={() => downloadIcs(config)}
          className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-full border-2 border-ink px-3 text-sm font-semibold transition-colors hover:bg-ink hover:text-paper"
        >
          <CalendarPlus className="size-4" aria-hidden="true" />
          Apple
        </button>
      </Rise>
    </section>
  )
}

function CountdownRow({ config }: { config: InvitationConfig }) {
  const target = new Date(config.event.start).getTime()
  const [now, setNow] = useState<number | null>(null)
  const [ref, inView] = useInView<HTMLDivElement>('0px')
  useEffect(() => {
    setNow(Date.now())
    if (!inView) return
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [inView])
  return (
    <div ref={ref} className="mt-6 grid grid-cols-4 divide-x divide-foil/40 border-y border-foil/40 py-3" aria-label="Countdown">
      {remaining(target, now ?? target).map(([n, label]) => (
        <div key={label} className="text-center">
          <p className="font-serif text-3xl leading-none tabular-nums">{now === null ? '–' : String(n).padStart(2, '0')}</p>
          <p className="mt-1.5 text-[0.8125rem] uppercase tracking-[0.12em] text-muted-foreground">{label}</p>
        </div>
      ))}
    </div>
  )
}

/* ─── entourage (weddings) ─────────────────────────────────────────────── */

export function Entourage({ config }: { config: InvitationConfig }) {
  const groups = config.content.entourage ?? []
  if (!groups.length) return null
  return (
    <section aria-label="The entourage" className="px-6 py-12">
      <SectionTitle eyebrow="with the blessing of">
        our <em className="text-primary">entourage.</em>
      </SectionTitle>
      <div className="mt-8 flex flex-col gap-7">
        {groups.map((g, i) => (
          <Rise key={g.label} delay={i * 60} className="text-center">
            <p className="text-[0.8125rem] font-semibold uppercase tracking-[0.2em] text-primary">{g.label}</p>
            <ul className="mx-auto mt-3 grid max-w-sm grid-cols-2 gap-x-4 gap-y-1.5">
              {g.names.map((n) => (
                <li key={n} className={cn('font-serif text-[1.02rem] leading-snug', g.names.length === 1 && 'col-span-2')}>
                  {n}
                </li>
              ))}
            </ul>
          </Rise>
        ))}
      </div>
    </section>
  )
}

/* ─── 13 · closing ─────────────────────────────────────────────────────── */

const closingStars = [[10, 22], [24, 62], [40, 14], [62, 70], [76, 28], [90, 56], [52, 40]] as const

export function Closing({ config, afterEvent }: { config: InvitationConfig; afterEvent: boolean }) {
  const words = config.content.closing.split(' ')
  const last = words.pop()
  return (
    <section aria-label="Closing" className="relative">
      <div className="scallop-top" aria-hidden="true" />
      <div className="relative overflow-hidden bg-ink px-6 pb-14 pt-16 text-center text-paper">
        {closingStars.map(([x, y], i) => (
          <span
            key={i}
            aria-hidden="true"
            className="animate-twinkle absolute size-1.5 rounded-full bg-foil"
            style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${-i * 0.6}s` }}
          />
        ))}
        <Rise>
          <Eyebrow tone="dark" className="justify-center">
            {afterEvent ? 'until the next one' : config.event.dateLabel}
          </Eyebrow>
          <p className="mt-5 text-6xl leading-[1.05] text-foil">
            <NameText name={afterEvent ? 'thank you!' : `${words.join(' ')} ${last}`} style={config.web.look?.name === 'party' ? 'serif' : config.web.look?.name} />
          </p>
          <p className="mt-4 font-serif text-lg italic text-paper/70">{config.occasion === 'parties' ? 'from your hosts' : `love, ${config.celebrant.firstName}`}</p>
        </Rise>
      </div>
    </section>
  )
}
