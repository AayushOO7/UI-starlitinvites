'use client'

import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { ExternalLink, Film, Heart, Image as ImageIcon, PartyPopper, Pencil, Printer, Smartphone, Sparkles } from 'lucide-react'
import { ConfettiBurst } from '@/components/live-invitation/motion'
import { QrCode } from '@/components/qr-code'
import { Sparkle } from '@/components/motifs'
import { themeStyle } from '@/lib/invitations'
import type { Draft, FieldKey, Template } from '@/lib/templates'
import { eventWords, noteTopics } from '@/lib/event'
import { dateLabel, hostNames, paletteOf, secondStop, timeRange, initialsOf } from '@/lib/templates'
import { cn } from '@/lib/utils'
import { ShapedPhoto } from './photo-frame'
import { Art } from '@/components/art'
import { NameText, Ornament } from '@/components/look'
import type { HeroLayout } from '@/lib/invitations'

// The editor's live preview (FR-16, FR-17). Tabs: Live Invitation (with a PREVIEW ribbon, RSVP
// off) · Image · Reel · Print (watermark across the centre). Tap any text to edit it (FR-9).

export type PreviewTab = 'live' | 'image' | 'reel' | 'print'

export const previewTabs: { id: PreviewTab; label: string; icon: typeof Smartphone }[] = [
  { id: 'live', label: 'Live Invitation', icon: Smartphone },
  { id: 'image', label: 'Image', icon: ImageIcon },
  { id: 'reel', label: 'Reel', icon: Film },
  { id: 'print', label: 'Print', icon: Printer },
]

type EditTarget = FieldKey | 'photos' | 'extras' | 'look' | 'dressColors' | 'program' | 'notes'

type PreviewProps = {
  template: Template
  draft: Draft
  tab: PreviewTab
  activeField: string | null
  onEdit: (target: EditTarget) => void
  fullPreviewHref: string
  /** Landing pages: the Live Invitation scrolls by itself (stops when touched; off with reduced motion). */
  autoplay?: boolean
}

/** A piece of text on the preview that opens its field when tapped. */
function Editable({
  field,
  activeField,
  onEdit,
  label,
  className,
  children,
}: {
  field: EditTarget
  activeField: string | null
  onEdit: (t: EditTarget) => void
  label: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={() => onEdit(field)}
      aria-label={`Edit ${label}`}
      className={cn(
        'group/edit relative rounded-lg px-1.5 outline-none transition-shadow',
        'hover:outline-1 hover:outline-dashed hover:outline-primary/60 focus-visible:ring-2 focus-visible:ring-primary',
        activeField === field && 'ring-2 ring-primary ring-offset-2 ring-offset-paper',
        className,
      )}
    >
      {children}
    </button>
  )
}

function Watermark() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex select-none items-center justify-center overflow-hidden">
      <div className="flex -rotate-[24deg] flex-col items-center gap-3">
        {[0, 1, 2].map((i) => (
          <span key={i} className="whitespace-nowrap text-[clamp(1rem,7cqw,2.4rem)] font-semibold uppercase tracking-[0.35em] text-ink/20 mix-blend-multiply">
            preview · starlit invites
          </span>
        ))}
      </div>
    </div>
  )
}

function Ribbon() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute right-0 top-0 z-20 size-28 overflow-hidden">
      <div className="absolute right-[-2.6rem] top-[1.4rem] w-44 rotate-45 bg-primary py-1 text-center text-[0.65rem] font-semibold uppercase tracking-[0.3em] text-primary-foreground shadow-md">
        preview
      </div>
    </div>
  )
}

/** Who's inviting, on every format: "together with their parents / Rey & Lorna · Dante & Mila". */
function Hosts({ template, draft, className, nameClass, ...common }: { template: Template; draft: Draft; className?: string; nameClass?: string } & Pick<PreviewProps, 'activeField' | 'onEdit'>) {
  const names = hostNames(draft)
  if (!names.length) return null
  return (
    <Editable field="hosts" label="who’s inviting" {...common} className={className}>
      <span className="block opacity-70">{eventWords[template.occasion].hostsLine}</span>
      {names.map((n) => (
        <span key={n} className={cn('block font-serif italic', nameClass)}>
          {n}
        </span>
      ))}
    </Editable>
  )
}

/* ─── Live Invitation: a short, tappable version of the guest page ─────── */

/* The preview scrolls inside its own frame, so "in view" is measured against that frame. */
const ScrollRoot = createContext<React.RefObject<HTMLDivElement | null> | null>(null)

/** Rises in when it scrolls into view inside the preview frame (transform + opacity). */
function PRise({ children, className, delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const root = useContext(ScrollRoot)
  const ref = useRef<HTMLDivElement>(null)
  const [shown, setShown] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || shown) return
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setShown(true)
          io.disconnect()
        }
      },
      { root: root?.current ?? null, rootMargin: '0px 0px -8% 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [root, shown])
  return (
    <div
      ref={ref}
      className={cn(
        'transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.2,0.7,0.2,1)] motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none',
        shown ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0',
        className,
      )}
      style={{ transitionDelay: shown ? `${delay}ms` : '0ms' }}
    >
      {children}
    </div>
  )
}

/** Letters ink in one by one (opacity + a small lift), replayed when the text changes. */
/** Words with the index of their first letter (for staggered letter animations). */
function byWord(text: string) {
  let start = 0
  return text.split(' ').map((word) => {
    const item = { word, start }
    start += word.length + 1
    return item
  })
}

function WriteIn({ text }: { text: string }) {
  return (
    <span aria-label={text}>
      {/* letters grouped per word, so long names wrap between words, never mid-word */}
      {byWord(text).map(({ word, start }, w) => (
        <span key={`${text}-${w}`} aria-hidden="true">
          {w > 0 && ' '}
          <span className="inline-block whitespace-nowrap">
            {Array.from(word).map((ch, i) => (
              <span
                key={i}
                className="animate-rise inline-block"
                style={{ animationDelay: `${150 + (start + i) * 45}ms`, animationDuration: '0.6s' }}
              >
                {ch}
              </span>
            ))}
          </span>
        </span>
      ))}
    </span>
  )
}

const twinkles = [
  [8, 14], [22, 6], [78, 10], [90, 22], [12, 40], [86, 44], [6, 70], [94, 74],
] as const

const heroShape: Record<HeroLayout, 'arch' | 'circle' | 'rect'> = { arch: 'arch', oval: 'circle', moon: 'circle', cinema: 'rect', framed: 'rect', polaroid: 'rect' }

function LivePreview({ template, draft, activeField, onEdit, fullPreviewHref, autoplay }: Omit<PreviewProps, 'tab'>) {
  const f = draft.fields
  const look = template.look
  const initial = initialsOf(f.name)
  const heading = template.wording.listsHeading
  const second = secondStop(template, draft)
  const program = draft.schedule.filter((x) => x.title.trim())
  const notes = draft.notes.filter((n) => n.text.trim())
  const gallery = template.frames.filter((fr) => fr.id !== 'hero' && draft.photos[fr.id])
  const lists = template.lists.map((l) => ({ def: l, item: draft.lists[l.key] })).filter((x) => x.item.on)
  const common = { activeField, onEdit }
  const scrollRef = useRef<HTMLDivElement>(null)

  // Autoplay: a slow scroll down the invitation, a pause, back to the top. Any touch stops it for a while.
  useEffect(() => {
    const el = scrollRef.current
    if (!autoplay || !el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let hold = Date.now() + 2500
    const stop = () => (hold = Date.now() + 8000)
    const t = setInterval(() => {
      if (Date.now() < hold || document.hidden) return
      if (el.scrollTop + el.clientHeight >= el.scrollHeight - 2) {
        hold = Date.now() + 2500
        el.scrollTo({ top: 0, behavior: 'smooth' })
        return
      }
      el.scrollTop += 1
    }, 28)
    el.addEventListener('pointerdown', stop)
    el.addEventListener('wheel', stop, { passive: true })
    el.addEventListener('touchstart', stop, { passive: true })
    return () => {
      clearInterval(t)
      el.removeEventListener('pointerdown', stop)
      el.removeEventListener('wheel', stop)
      el.removeEventListener('touchstart', stop)
    }
  }, [autoplay])
  // A little celebration when the preview opens, and again whenever the colours change.
  const [burst, setBurst] = useState(0)
  useEffect(() => {
    const t = setTimeout(() => setBurst((b) => b + 1), 350)
    return () => clearTimeout(t)
  }, [draft.palette])

  return (
    <ScrollRoot.Provider value={scrollRef}>
      <div ref={scrollRef} className="relative h-full overflow-y-auto overscroll-contain bg-paper text-ink">
        <Ribbon />
        <div className="sticky top-0 z-10 flex h-11 items-center border-b border-foil/25 bg-paper/90 px-4 backdrop-blur-sm">
          <span className="font-script text-2xl leading-none">{initial}</span>
        </div>

        <section className="relative overflow-hidden px-6 pb-8 pt-6 text-center">
          {twinkles.map(([x, y], i) => (
            <span
              key={i}
              aria-hidden="true"
              className="animate-twinkle pointer-events-none absolute text-foil"
              style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${-i * 0.5}s` } as React.CSSProperties}
            >
              <Sparkle className={i % 3 === 0 ? 'size-3' : 'size-2'} />
            </span>
          ))}
          <ConfettiBurst burst={burst} className="top-[35%]" />
          <p className="animate-rise text-[0.65rem] font-semibold uppercase tracking-[0.3em] text-primary">you’re invited</p>
          <Editable
            field="photos"
            label="the main photo"
            {...common}
            className={cn('mx-auto mt-4 block px-0', look.hero === 'cinema' || look.hero === 'framed' ? 'w-[80%]' : look.hero === 'polaroid' ? 'w-[66%]' : 'w-[62%]')}
          >
            <span className={cn('block', look.hero === 'polaroid' && '-rotate-3 bg-card p-2 pb-8 shadow-md', look.hero === 'framed' && 'border border-dashed border-leaf/60 p-1.5')}>
              <ShapedPhoto
                shape={heroShape[look.hero]}
                photo={draft.photos.hero}
                initial={initial}
                className={cn('animate-rise w-full [animation-delay:120ms]', look.hero !== 'polaroid' && 'border-4 border-card shadow-md')}
              />
            </span>
          </Editable>
          <Editable field="name" label="the name" {...common} className="mt-4 block w-full">
            <span
              className={cn(
                'block text-balance leading-[1.05]',
                look.name === 'script' ? (f.name.length > 14 ? 'text-[2.2rem]' : 'text-[2.9rem]') : f.name.length > 14 ? 'text-[1.8rem]' : 'text-[2.4rem]',
              )}
            >
              {look.name === 'party' ? (
                <NameText name={f.name || 'Your Name'} style="party" />
              ) : (
                <span className={look.name === 'script' ? 'font-script' : 'font-serif italic tracking-tight'}>
                  <WriteIn text={f.name || 'Your Name'} />
                </span>
              )}
            </span>
          </Editable>
          <Editable field="line" label="the line under the name" {...common} className="mt-1">
            <span className="font-serif text-lg">{f.line || template.wording.cardLine}</span>
          </Editable>
          <Hosts template={template} draft={draft} {...common} className="mx-auto mt-2 block text-xs" nameClass="text-base leading-snug" />
          <div className="mt-4 flex flex-col items-center gap-0.5">
            <Editable field="date" label="the date" {...common}>
              <span className="text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground">{dateLabel(f.date)}</span>
            </Editable>
            <span className="flex flex-wrap items-center justify-center font-serif italic">
              <Editable field="time" label="the time" {...common}>
                {timeRange(f) || 'time'}
              </Editable>
              <span aria-hidden="true">·</span>
              <Editable field="venue" label="the venue" {...common}>
                {f.venue || 'venue'}
              </Editable>
            </span>
            {second && (
              <Editable field="secondVenue" label="the second place" {...common} className="text-sm">
                <span className="text-muted-foreground">then {second.label}</span>
                <span className="block font-serif italic">{[second.time, second.venue].filter(Boolean).join(' · ')}</span>
              </Editable>
            )}
          </div>
        </section>
        <Ornament kind={look.ornament} className="pb-2" />

        {f.message.trim() && (
          <PRise>
            <section className="bg-kraft/50 px-6 py-7 text-center">
              <p className="inline-flex items-center gap-2 text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-primary">
                <Sparkle /> a note from the family
              </p>
              <Editable field="message" label="the message" {...common} className="mt-2 block w-full">
                <span className="font-serif text-lg italic leading-snug">“{f.message}”</span>
              </Editable>
            </section>
          </PRise>
        )}

        {gallery.length > 0 && (
          <PRise>
            <section className="py-7">
              <p className="mb-3 text-center text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-primary">{template.wording.galleryEyebrow}</p>
              {/* centred rows that always fit the screen (no clipped photos) */}
              <div className="px-6">
                <Editable field="photos" label="the photos" {...common} className="mx-auto flex w-full flex-wrap items-center justify-center gap-3 px-0">
                  {gallery.map((fr, i) => (
                    <ShapedPhoto
                      key={fr.id}
                      shape={fr.shape}
                      photo={draft.photos[fr.id]}
                      initial={initial}
                      className="animate-rise w-[calc(50%-0.375rem)] max-w-[8.5rem]"
                      style={{ animationDelay: `${i * 90}ms` } as React.CSSProperties}
                    />
                  ))}
                </Editable>
              </div>
            </section>
          </PRise>
        )}

        {draft.listsOn && lists.length > 0 && (
          <PRise>
            <section className="px-6 py-6 text-center">
              <p className="inline-flex items-center gap-2 text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-primary">
                <Sparkle /> {heading?.eyebrow ?? 'the lists'}
              </p>
              <Editable field="extras" label={heading?.title ?? 'the lists'} {...common} className="mt-3 block w-full">
                <span className="grid gap-2 text-left" style={{ gridTemplateColumns: `repeat(${lists.length}, minmax(0, 1fr))` }}>
                  {lists.map(({ def, item }) => {
                    const names = item.names.filter(Boolean)
                    return (
                      <span key={def.key} className="rounded-xl bg-card p-2.5 ring-1 ring-ink/10">
                        <span className="block truncate text-[0.65rem] font-semibold uppercase tracking-[0.12em] text-primary">{item.label || def.label}</span>
                        {names.length ? (
                          <>
                            <span className="mt-1 block font-serif text-2xl leading-none">{names.length}</span>
                            <span className="block truncate text-[0.7rem] text-muted-foreground">{names[0]}</span>
                          </>
                        ) : (
                          <span className="mt-1 block font-serif text-sm italic leading-tight text-muted-foreground">names on the night</span>
                        )}
                      </span>
                    )
                  })}
                </span>
              </Editable>
            </section>
          </PRise>
        )}

        {program.length > 0 && (
          <PRise>
            <section className="px-6 py-6 text-center">
              <p className="text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-primary">the program</p>
              <Editable field="program" label="the program" {...common} className="mt-3 block w-full">
                {program.map((x, i) => (
                  <span key={i} className="flex gap-3 border-b border-ink/10 py-1.5 text-left text-sm last:border-0">
                    <span className="w-16 shrink-0 font-serif italic text-primary">{x.time}</span>
                    <span className="min-w-0">{x.title}</span>
                  </span>
                ))}
              </Editable>
            </section>
          </PRise>
        )}

        {(f.dressCode.trim() || draft.dressColors.length > 0) && (
          <PRise>
            <section className="px-6 py-6 text-center">
              <p className="text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-muted-foreground">dress code</p>
              <Editable field="dressCode" label="the dress code" {...common} className="mt-1">
                <span className="font-serif text-2xl italic text-primary">{f.dressCode || 'any colour you love'}</span>
              </Editable>
              {draft.dressColors.length > 0 && (
                <Editable field="dressColors" label="the dress code colours" {...common} className="mx-auto mt-3 flex w-fit flex-wrap justify-center gap-2 py-1">
                  {draft.dressColors.map((c, i) => (
                    <span
                      key={`${c.color}-${i}`}
                      title={c.label}
                      className="animate-pop size-8 rounded-full border-2 border-card shadow"
                      style={{ background: c.color, animationDelay: `${i * 70}ms` }}
                    />
                  ))}
                </Editable>
              )}
            </section>
          </PRise>
        )}

        {notes.length > 0 && (
          <PRise>
            <section className="bg-kraft/50 px-6 py-6 text-center">
              <p className="text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-primary">good to know</p>
              <Editable field="notes" label="the good-to-know notes" {...common} className="mt-2 block w-full">
                {notes.map((n) => (
                  <span key={n.key} className="block py-1.5 text-sm">
                    <span className="block text-xs text-muted-foreground">{noteTopics(template.occasion).find((t) => t.key === n.key)?.label}</span>
                    {n.text}
                  </span>
                ))}
              </Editable>
            </section>
          </PRise>
        )}

        <PRise>
          <section className="px-6 pb-10 pt-4 text-center">
            <p className="text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-primary">RSVP</p>
            <p className="mt-1 font-serif text-3xl">
              save you <em className="text-primary">a seat?</em>
            </p>
            <div className="mt-4 rounded-2xl bg-card p-3 text-left ring-1 ring-ink/10" aria-hidden="true">
              <p className="text-[0.6rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground">first, who’s replying?</p>
              <p className="mt-1.5 rounded-lg border border-ink/15 px-3 py-2 text-sm text-muted-foreground">your name</p>
            </div>
            <div className="mt-2 flex flex-col gap-2 opacity-70" aria-hidden="true">
              {[
                { icon: PartyPopper, label: 'count me in!' },
                { icon: Sparkles, label: 'I’ll try my best' },
                { icon: Heart, label: 'sending love' },
              ].map((r) => (
                <span key={r.label} className="flex items-center gap-3 rounded-2xl border-2 border-ink/10 bg-card px-3 py-2 text-left">
                  <span className="flex size-8 items-center justify-center rounded-full bg-kraft">
                    <r.icon className="size-4" />
                  </span>
                  <span className="font-serif text-base">{r.label}</span>
                </span>
              ))}
            </div>
            <p className="mt-3 text-xs text-muted-foreground">RSVP turns on once your order is confirmed.</p>
            <Editable field="rsvpBy" label="the RSVP deadline" {...common} className="mt-1">
              <span className="text-xs">kindly reply by {dateLabel(f.rsvpBy).split(' · ')[1] ?? '…'}</span>
            </Editable>
          </section>
        </PRise>

        {fullPreviewHref && (
        <div className="sticky bottom-0 border-t border-foil/25 bg-paper/90 p-3 backdrop-blur-sm">
          <a
            href={fullPreviewHref}
            target="_blank"
            rel="noopener"
            className="flex min-h-11 items-center justify-center gap-2 rounded-full bg-ink text-sm font-semibold text-paper"
          >
            open the full animated preview
            <ExternalLink className="size-4" aria-hidden="true" />
          </a>
        </div>
        )}
      </div>
    </ScrollRoot.Provider>
  )
}

/* ─── the files ────────────────────────────────────────────────────────── */

/** The name's size on a file (in % of its width): long names get smaller, so everything always fits. */
function nameSize(template: Template, name: string, script: number, other: number) {
  const long = name.length > 24 ? 0.72 : name.length > 16 ? 0.82 : 1
  const size = (template.look.name === 'script' ? script : other) * long
  return SIZES.reduce((a, b) => (Math.abs(b[0] - size) < Math.abs(a[0] - size) ? b : a))[1]
}
const SIZES: [number, string][] = [
  [5.5, 'text-[5.5cqw]'], [6.5, 'text-[6.5cqw]'], [7.5, 'text-[7.5cqw]'], [9, 'text-[9cqw]'], [10, 'text-[10cqw]'], [11, 'text-[11cqw]'], [12, 'text-[12cqw]'], [15, 'text-[15cqw]'],
]

function ImagePreview({ template, draft, activeField, onEdit }: Omit<PreviewProps, 'tab' | 'fullPreviewHref'>) {
  const f = draft.fields
  const second = secondStop(template, draft)
  const full = Boolean(second) || hostNames(draft).length > 1
  const common = { activeField, onEdit }
  return (
    <div className="@container relative aspect-[4/5] h-full max-h-full max-w-full overflow-hidden rounded-xl bg-paper text-center text-ink shadow-[0_20px_40px_-20px_oklch(0.23_0.028_20/0.5)]">
      <span className="pointer-events-none absolute inset-[3cqw] rounded-lg border border-foil/60" />
      <div className={cn('flex h-full flex-col items-center px-[8cqw]', full ? 'justify-start pt-[8cqw]' : 'justify-center')}>
        <p className="text-[2.4cqw] font-semibold uppercase tracking-[0.3em] text-primary">you’re invited</p>
        <Editable field="photos" label="the main photo" {...common} className={cn('px-0', full ? 'mt-[1.5cqw] w-[27%]' : 'mt-[3cqw] w-[36%]')}>
          <ShapedPhoto shape="arch" photo={draft.photos.hero} initial={initialsOf(f.name)} className="w-full" />
        </Editable>
        <Editable field="name" label="the name" {...common} className="mt-[2cqw]">
          <span className={cn('block text-balance leading-[1.05]', nameSize(template, f.name, full ? 9 : 11, full ? 7.5 : 9))}>
            <NameText name={f.name || 'Your Name'} style={template.look.name} />
          </span>
        </Editable>
        <Editable field="line" label="the line" {...common}>
          <span className="block text-balance leading-tight font-serif text-[4.4cqw]">{f.line}</span>
        </Editable>
        <Hosts template={template} draft={draft} {...common} className="mt-[1cqw] text-[2.6cqw]" nameClass="text-[3.2cqw] leading-tight" />
        <span className={cn('h-px w-[15%] bg-foil/70', full ? 'my-[1.8cqw]' : 'my-[2.5cqw]')} />
        <Editable field="date" label="the date" {...common}>
          <span className="block text-balance leading-tight text-[2.6cqw] uppercase tracking-[0.2em] text-muted-foreground">{dateLabel(f.date)}</span>
        </Editable>
        <Editable field="venue" label="the venue" {...common}>
          <span className="block text-balance leading-tight font-serif text-[3.6cqw] italic">{[timeRange(f), f.venue].filter(Boolean).join(' · ')}</span>
        </Editable>
        {second && (
          <Editable field="secondVenue" label="the second place" {...common} className="mt-[1.5cqw]">
            <span className="block text-[2.6cqw] text-muted-foreground">then {second.label}</span>
            <span className="block text-balance leading-tight font-serif text-[3.6cqw] italic">{[second.time, second.venue].filter(Boolean).join(' · ')}</span>
          </Editable>
        )}
      </div>
      <div className="absolute bottom-[4.5cqw] right-[4.5cqw] flex items-center gap-[1.5cqw] text-[2cqw] text-muted-foreground">
        {!full && 'starlitinvites.com/…'}
        <span className="size-[10cqw] rounded bg-card p-[0.8cqw] text-ink">
          <QrCode />
        </span>
      </div>
      <span className="absolute left-[5cqw] top-[5cqw] text-[2cqw] uppercase tracking-[0.2em] text-muted-foreground">{template.name}</span>
      <Watermark />
    </div>
  )
}

function ReelPreview({ template, draft, activeField, onEdit }: Omit<PreviewProps, 'tab' | 'fullPreviewHref'>) {
  const f = draft.fields
  const common = { activeField, onEdit }
  const hero = draft.photos.hero
  const second = secondStop(template, draft)
  return (
    <div className="@container relative aspect-[9/16] h-full max-h-full max-w-full overflow-hidden rounded-[1.5rem] bg-ink text-paper shadow-[0_20px_40px_-20px_oklch(0.23_0.028_20/0.6)]">
      {hero?.src ? (
        // eslint-disable-next-line @next/next/no-img-element -- device photos are data URLs
        <img src={hero.src} alt="" className="animate-kenburns absolute inset-0 size-full object-cover" />
      ) : hero?.art ? (
        <Art kind={hero.art} initial={initialsOf(f.name)} />
      ) : null}
      <div className="absolute inset-0 bg-[linear-gradient(to_bottom,color-mix(in_oklab,var(--ink)_40%,transparent),transparent_30%,color-mix(in_oklab,var(--ink)_70%,transparent)_62%,color-mix(in_oklab,var(--ink)_90%,transparent))]" />
      <div className="absolute inset-x-[4cqw] top-[4cqw] flex gap-[1.5cqw]">
        {[0, 1, 2].map((i) => (
          <span key={i} className="h-[0.8cqw] flex-1 overflow-hidden rounded-full bg-paper/35">
            {i === 0 && <span className="animate-reel-progress block h-full bg-paper" />}
          </span>
        ))}
      </div>
      <div className="absolute inset-x-[7cqw] bottom-[10cqw] text-left">
        <p className="text-[3cqw] font-semibold uppercase tracking-[0.3em] text-foil">you’re invited</p>
        <Editable field="name" label="the name" {...common} className="-mx-1.5 block">
          <span className={cn('block leading-[1.05]', nameSize(template, f.name, 15, 9))}>
            <NameText name={f.name || 'Your Name'} style={template.look.name} />
          </span>
        </Editable>
        <Editable field="date" label="the date" {...common} className="-mx-1.5 mt-[2cqw]">
          <span className="block text-balance leading-tight text-[3.4cqw] uppercase tracking-[0.2em] text-paper/80">{dateLabel(f.date)}</span>
        </Editable>
        <Editable field="venue" label="the time and venue" {...common} className="-mx-1.5 mt-[1cqw] block text-left">
          <span className="block font-serif text-[4.2cqw] italic leading-snug">{[timeRange(f), f.venue].filter(Boolean).join(' · ')}</span>
          {second && <span className="mt-[1cqw] block font-serif text-[3.8cqw] italic leading-snug text-paper/80">then {[second.label, second.time, second.venue].filter(Boolean).join(' · ')}</span>}
        </Editable>
        <p className="mt-[3cqw] text-[2.6cqw] text-paper/60">15–30 s with music · plays in Messenger</p>
      </div>
      <Watermark />
    </div>
  )
}

function PrintPreview({ template, draft, activeField, onEdit }: Omit<PreviewProps, 'tab' | 'fullPreviewHref'>) {
  const f = draft.fields
  const second = secondStop(template, draft)
  const common = { activeField, onEdit }
  return (
    <div className="flex h-full max-h-full items-center justify-center rounded-2xl bg-kraft/70 p-[4%]">
      <div className="@container relative aspect-[5/7] h-full max-h-full max-w-full bg-card text-center text-ink shadow-[0_18px_30px_-16px_oklch(0.23_0.028_20/0.55)]">
        {/* crop marks */}
        {['left-0 top-0', 'right-0 top-0', 'left-0 bottom-0', 'right-0 bottom-0'].map((pos) => (
          <span key={pos} aria-hidden="true" className={cn('absolute size-[4cqw] border-ink/30', pos, pos.includes('left') ? 'border-l' : 'border-r', pos.includes('top') ? 'border-t' : 'border-b')} />
        ))}
        <div className="absolute inset-[6cqw] flex flex-col items-center justify-center border border-foil/60 px-[6cqw]">
          <p className="text-[2.4cqw] font-semibold uppercase tracking-[0.3em] text-primary">{template.occasion === 'wedding' && hostNames(draft).length ? 'you’re invited' : template.wording.kicker}</p>
          <Editable field="name" label="the name" {...common} className="mt-[3cqw]">
            <span className={cn('block text-balance leading-[1.05]', nameSize(template, f.name, 12, 9))}>
            <NameText name={f.name || 'Your Name'} style={template.look.name} />
          </span>
          </Editable>
          <Editable field="line" label="the line" {...common}>
            <span className="block text-balance leading-tight font-serif text-[4.6cqw]">{f.line}</span>
          </Editable>
          <Hosts template={template} draft={draft} {...common} className="mt-[2.5cqw] text-[2.6cqw]" nameClass="text-[3.8cqw] leading-tight" />
          <Editable field="date" label="the date" {...common} className="mt-[4cqw]">
            <span className="block text-balance leading-tight text-[2.8cqw] uppercase tracking-[0.18em]">{dateLabel(f.date)}</span>
          </Editable>
          <Editable field="time" label="the time and venue" {...common}>
            <span className="block text-balance leading-tight font-serif text-[3.8cqw] italic">
              {[timeRange(f), f.venue].filter(Boolean).join(' · ')}
            </span>
          </Editable>
          {second && (
            <Editable field="secondVenue" label="the second place" {...common} className="mt-[1.5cqw]">
              <span className="block text-[2.6cqw] text-muted-foreground">then {second.label}</span>
              <span className="block text-balance leading-tight font-serif text-[3.8cqw] italic">{[second.time, second.venue].filter(Boolean).join(' · ')}</span>
            </Editable>
          )}
          <span className="mt-[5cqw] size-[14cqw] text-ink">
            <QrCode />
          </span>
          <p className="mt-[1.5cqw] text-[2cqw] text-muted-foreground">scan for the map{draft.schedule.some((x) => x.title.trim()) ? ', the program' : ''} and to RSVP</p>
        </div>
        <span className="absolute bottom-[1.5cqw] left-0 right-0 text-[1.8cqw] text-muted-foreground">5×7 in · 300 DPI · with bleed · {template.name}</span>
        <Watermark />
      </div>
    </div>
  )
}

export function Preview(props: PreviewProps) {
  const { template, draft, tab } = props
  const theme = paletteOf(template, draft).theme
  return (
    <div className="flex h-full min-h-0 items-center justify-center" style={themeStyle(theme)}>
      {tab === 'live' && (
        <div className="relative h-full w-full max-w-[24rem] overflow-hidden rounded-[1.75rem] shadow-[0_24px_50px_-20px_oklch(0.23_0.028_20/0.5)] ring-1 ring-ink/10 lg:rounded-[2.2rem] lg:border-[6px] lg:border-[oklch(0.23_0.028_20)]">
          <LivePreview {...props} />
        </div>
      )}
      {tab === 'image' && <ImagePreview {...props} />}
      {tab === 'reel' && <ReelPreview {...props} />}
      {tab === 'print' && <PrintPreview {...props} />}
      <span className="sr-only" aria-live="polite">
        <Pencil aria-hidden="true" /> Tap any text in the preview to edit it.
      </span>
    </div>
  )
}
