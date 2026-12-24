'use client'

import { useEffect, useId, useMemo, useState } from 'react'
import { ArrowRight, Check, Flame, Gem, Gift, Heart, Users } from 'lucide-react'
import { useCatalog } from '@/components/catalog'
import { Preview } from '@/components/editor/preview'
import { HowItWorks } from '@/components/how-it-works'
import { Banderitas, Sparkle, StarMark } from '@/components/motifs'
import { SectionHeading } from '@/components/section-heading'
import { TemplateCard, TemplateCover } from '@/components/template-card'
import type { Landing, MiniCard } from '@/lib/landing'
import { designCount } from '@/lib/site-data'
import { newDraft } from '@/lib/templates'
import { cn } from '@/lib/utils'

// B9 · an occasion landing page for ads (FR-01). Everything comes from lib/landing.ts. The ONLY call
// to action is "create your complete invitation set · ₱499"; it takes the visitor to this page's
// designs (picking a design is step 1). No site nav, no other buttons, a slim footer.

function Cta({ id, tone = 'light', className }: { id?: string; tone?: 'light' | 'dark'; className?: string }) {
  const { prices } = useCatalog()
  return (
    <a
      id={id}
      href="#designs"
      className={cn(
        'group inline-flex min-h-13 items-center justify-center gap-2 rounded-full px-4 text-center text-[0.92rem] font-semibold transition-transform hover:-translate-y-0.5 active:scale-[0.98] sm:px-6 sm:text-base',
        tone === 'light' ? 'bg-primary text-primary-foreground shadow-[0_3px_0_0_var(--ink)]' : 'bg-paper text-ink shadow-[0_3px_0_0_var(--foil)]',
        className,
      )}
    >
      create your complete invitation set · ₱{prices.complete}
      <ArrowRight className="hidden size-5 shrink-0 transition-transform group-hover:translate-x-0.5 sm:block" aria-hidden="true" />
    </a>
  )
}

const noop = () => {}

export function LandingPage({ data }: { data: Landing }) {
  const { saving, templatesFor, occasions } = useCatalog()
  const designs = templatesFor(data.occasion)
  // the page needs at least one design (app/…/ph/[category] sends visitors to the gallery otherwise)
  const hero = designs.find((t) => t.slug === data.hero) ?? designs[0]
  const draft = useMemo(() => newDraft(hero), [hero])
  const group = occasions.find((o) => o.slug === data.occasion)!
  const [showBar, setShowBar] = useState(false)

  // Phones: the bar appears once the hero button has scrolled away, and hides over the closing section.
  useEffect(() => {
    const heroCta = document.getElementById('landing-cta')
    const closing = document.getElementById('closing')
    if (!heroCta || !closing) return
    let heroGone = false
    let atEnd = false
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.target === heroCta) heroGone = !e.isIntersecting && e.boundingClientRect.top < 0
        if (e.target === closing) atEnd = e.isIntersecting
      }
      setShowBar(heroGone && !atEnd)
    })
    io.observe(heroCta)
    io.observe(closing)
    return () => io.disconnect()
  }, [])

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-ink/10 bg-paper/90 backdrop-blur-md">
        <Banderitas count={40} className="px-2" />
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 md:px-8">
          <a href="/" className="inline-flex items-center gap-2" aria-label="starlit invites, home">
            <LogoMark />
          </a>
          <p className="text-right text-xs text-muted-foreground md:text-sm">
            launch price · pay with GCash
          </p>
        </div>
      </header>

      <main>
        {/* 1 · hero */}
        <section aria-labelledby="landing-title" className="relative overflow-hidden">
          <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-10 px-5 pb-16 pt-10 md:px-8 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:gap-16 lg:pb-24 lg:pt-16">
            <div>
              <p className="mb-3 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-primary">
                <Sparkle /> {data.label} invitations
              </p>
              <h1 id="landing-title" className="font-serif text-[2.55rem] leading-[1.02] tracking-tight text-balance md:text-6xl lg:text-7xl" style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}>
                {data.title.before}
                <em className="text-primary">{data.title.accent}</em>
                {data.title.after}
              </h1>
              <p className="mt-5 max-w-lg text-[1.05rem] leading-relaxed text-muted-foreground md:text-lg">{data.intro}</p>
              <ul className="mt-6 grid grid-cols-2 gap-2 text-sm sm:max-w-md">
                {['Live Invitation + RSVP', 'image for feed & stories', 'reel with music', 'print-ready PDF'].map((x) => (
                  <li key={x} className="flex items-center gap-2">
                    <span className="grid size-5 shrink-0 place-items-center rounded-full bg-leaf/15">
                      <Check className="size-3.5 text-leaf" aria-hidden="true" />
                    </span>
                    {x}
                  </li>
                ))}
              </ul>
              <Cta id="landing-cta" className="mt-7 w-full sm:w-auto" />
              <p className="mt-3 text-sm text-muted-foreground">
                launch price · save ₱{saving} · pay with GCash
              </p>
            </div>

            {/* the design itself, live: the invitation scrolls by itself beside its reel */}
            <div className="relative mx-auto h-[min(34rem,72svh)] w-full max-w-[26rem] lg:max-w-[30rem]">
              <div className="absolute inset-y-0 left-0 w-[62%] lg:w-[70%]">
                <Preview template={hero} draft={draft} tab="live" activeField={null} onEdit={noop} fullPreviewHref="" autoplay />
              </div>
              <div className="absolute bottom-6 right-0 h-[46%] rotate-3 lg:h-[58%]">
                <Preview template={hero} draft={draft} tab="reel" activeField={null} onEdit={noop} fullPreviewHref="" />
              </div>
              <p className="absolute -bottom-2 right-0 text-xs text-muted-foreground">
                shown: <span className="font-semibold text-ink">{hero.name}</span>
              </p>
            </div>
          </div>
        </section>

        {/* 2 · made for this occasion */}
        <section aria-labelledby="made-for" className="bg-kraft/60 py-16 md:py-24">
          <div className="mx-auto max-w-7xl px-5 md:px-8">
            <SectionHeading id="made-for" eyebrow={data.madeFor.eyebrow} title={<>{data.madeFor.title}<em className="text-primary">{data.madeFor.accent}</em></>}>
              {data.madeFor.intro}
            </SectionHeading>
            <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {data.madeFor.features.map((f) => (
                <li key={f.title} className="flex flex-col">
                  <Mini card={f.card} />
                  <h3 className="mt-4 font-serif text-xl leading-tight">{f.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{f.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 3 · the designs (where the call to action lands) */}
        <section id="designs" aria-labelledby="designs-title" className="scroll-mt-24 py-16 md:py-24">
          <div className="mx-auto max-w-7xl px-5 md:px-8">
            <SectionHeading id="designs-title" eyebrow="step 1 · pick your design" title={<>a design for every {data.label}, <em className="text-primary">yours to pick.</em></>}>
              Tap a design to see it in every format, pick your colours, then personalize it in about 10 minutes.
            </SectionHeading>
            <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 md:gap-x-6 lg:grid-cols-4">
              {designs.map((t, i) => (
                <li key={t.slug} className={cn(i % 2 === 1 && 'mt-10 lg:mt-0')}>
                  <TemplateCard template={t} />
                </li>
              ))}
            </ul>
            <a
              href={`/ph/templates?occasion=${data.occasion}`}
              className="mt-8 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold underline decoration-foil decoration-2 underline-offset-[6px] hover:text-primary"
            >
              see all {data.label} designs <ArrowRight className="size-4" aria-hidden="true" />
            </a>
          </div>
        </section>

        {/* 4 · how it works */}
        <HowItWorks choose={designCount(designs.length).replace(' ', ` ${data.label} `)} />

        {/* 5 · every guest, every format */}
        <section aria-labelledby="formats-title" className="py-16 md:py-24">
          <div className="mx-auto max-w-7xl px-5 md:px-8">
            <SectionHeading id="formats-title" eyebrow="one design, every format" title={<>every guest, every <em className="text-primary">format.</em></>}>
              The complete set is one design in four forms, so the whole family gets it their way.
            </SectionHeading>
            <ul className="mt-10 grid gap-6 md:grid-cols-3">
              {([
                ['live', 'for the family GC', data.formats.live],
                ['print', 'for lola', data.formats.print],
                ['reel', 'for stories', data.formats.reel],
              ] as const).map(([tab, label, text]) => (
                <li key={tab} className="flex flex-col">
                  <div className="relative h-[24rem] rounded-[1.5rem] bg-kraft/50 p-4">
                    <Preview template={hero} draft={draft} tab={tab} activeField={null} onEdit={noop} fullPreviewHref="" />
                  </div>
                  <p className="mt-4 text-xs font-semibold uppercase tracking-[0.18em] text-primary">{label}</p>
                  <p className="mt-1 font-serif text-xl leading-snug">{text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 6 · testimonials (placeholders until real ones exist) */}
        <section aria-labelledby="stories-title" className="bg-kraft/60 py-16 md:py-24">
          <div className="mx-auto max-w-7xl px-5 md:px-8">
            <SectionHeading id="stories-title" eyebrow="from families" title={data.headings?.stories ?? 'what the titas are saying.'} />
            <p className="mt-3 inline-flex rounded-full border border-dashed border-primary/50 px-3 py-1 text-xs font-semibold text-primary">sample reviews · placeholders until launch</p>
          </div>
          <ul className="mx-auto mt-10 grid max-w-4xl gap-12 px-5 md:grid-cols-2 md:px-8">
            {data.testimonials.map((s, i) => (
              <li key={s.quote}>
                <figure>
                  <div className={cn('mx-auto w-[78%] bg-card p-2.5 pb-10 shadow-[0_18px_30px_-18px_oklch(0.23_0.028_20/0.5)]', i % 2 ? 'rotate-[1.5deg]' : '-rotate-[2deg]')}>
                    <TemplateCover template={designs[i % designs.length] ?? hero} badges={false} className="rounded-none" />
                    <p className="mt-3 text-center font-serif text-sm italic text-muted-foreground">{s.event}</p>
                  </div>
                  <blockquote className="mt-6 font-serif text-xl leading-snug text-pretty">
                    <p>“{s.quote}”</p>
                  </blockquote>
                  <figcaption className="mt-2 text-sm font-semibold">— {s.name}</figcaption>
                </figure>
              </li>
            ))}
          </ul>
        </section>

        {/* 7 · mini FAQ */}
        <section aria-labelledby="faq-title" className="mx-auto max-w-3xl px-5 py-16 md:px-8 md:py-24">
          <SectionHeading id="faq-title" eyebrow="good to know" title={data.headings?.faq ?? 'questions from parents and titas.'} />
          <div className="mt-8 divide-y divide-ink/10 border-y border-ink/10">
            {data.faq.map((f) => (
              <details key={f.q} className="group py-2">
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 font-serif text-xl">
                  {f.q}
                  <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full border border-ink/20 text-lg transition-transform group-open:rotate-45 group-open:border-primary group-open:text-primary">
                    +
                  </span>
                </summary>
                <p className="pb-4 pr-10 leading-relaxed text-muted-foreground">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* 8 · ink closing */}
        <section id="closing" aria-labelledby="closing-title" className="relative bg-ink text-paper">
          <div className="scallop-top" aria-hidden="true" />
          <div className="mx-auto max-w-4xl px-5 pb-20 pt-24 text-center md:px-8 md:pb-28 md:pt-32">
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-foil">
              <Sparkle /> the complete set
            </p>
            <h2 id="closing-title" className="mt-4 font-serif text-[2.6rem] leading-[1.02] tracking-tight text-balance md:text-7xl" style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}>
              {data.closing.before}
              <em className="text-foil">{data.closing.accent}</em>
            </h2>
            <p className="mx-auto mt-5 max-w-md text-paper/70">Live Invitation, image, reel and print PDF, from one design. Launch price · save ₱{saving} · pay with GCash.</p>
            <Cta tone="dark" className="mt-8 w-full sm:w-auto" />
          </div>
          <footer className="border-t border-paper/10 px-5 py-8 text-center text-xs text-paper/50 md:px-8">
            <p className="font-serif text-base italic text-foil">because you’re a star.</p>
            <p className="mt-2">© {new Date().getFullYear()} starlit invites</p>
          </footer>
        </section>
      </main>

      {/* phones: the one button, always in reach once the hero's has scrolled away */}
      <div
        className={cn(
          'fixed inset-x-0 bottom-0 z-40 border-t border-ink/10 bg-paper/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-md transition-[transform,opacity] duration-300 lg:hidden',
          showBar ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-full opacity-0',
        )}
        aria-hidden={!showBar}
      >
        <Cta className="w-full" />
      </div>
    </>
  )
}

function LogoMark() {
  const id = useId()
  return (
    <>
      <StarMark id={id} className="size-8" />
      <span className="flex flex-col leading-none">
        <span className="font-serif text-[1.7rem] italic tracking-tight" style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1, "opsz" 72' }}>
          starlit
        </span>
        <span className="mt-0.5 pl-[0.1em] text-[0.58rem] font-semibold uppercase tracking-[0.44em] opacity-70">invites</span>
      </span>
    </>
  )
}

const listIcon = { rose: Heart, candle: Flame, gem: Gem, heart: Heart, people: Users, gift: Gift } as const

/** A small drawing of one part of the invitation (the 18 roses, the program, the RSVPs…). */
function Mini({ card }: { card: MiniCard }) {
  return (
    <div aria-hidden="true" className="relative min-h-44 rounded-[1.25rem] bg-card p-4 shadow-[0_18px_30px_-22px_oklch(0.23_0.028_20/0.55)] ring-1 ring-ink/5">
      <p className="flex items-center gap-1.5 text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-primary">
        <Sparkle className="size-2.5" /> {card.heading}
      </p>
      {card.type === 'list' && (
        <ul className="mt-3 flex flex-col gap-1.5 text-sm">
          {card.items.map((x) => {
            const Icon = listIcon[card.icon]
            return (
              <li key={x} className="flex items-center gap-2">
                <Icon className="size-3.5 shrink-0 text-primary/70" />
                <span className="truncate">{x}</span>
              </li>
            )
          })}
          {card.more && <li className="text-xs text-muted-foreground">{card.more}</li>}
        </ul>
      )}
      {card.type === 'schedule' && (
        <ol className="mt-3 flex flex-col gap-2 text-sm">
          {card.items.map((x, i) => (
            <li key={x.label} className="flex items-center gap-3">
              <span className="w-16 shrink-0 font-serif italic text-muted-foreground">{x.time}</span>
              <span className={cn('size-2 shrink-0 rounded-full', i === 0 ? 'bg-primary' : 'bg-foil')} />
              <span className="truncate">{x.label}</span>
            </li>
          ))}
        </ol>
      )}
      {card.type === 'rsvp' && (
        <ul className="mt-3 flex flex-col gap-2">
          {card.rows.map((r, i) => (
            <li key={r.label} className="flex items-center gap-3 text-sm">
              <span className="flex-1">{r.label}</span>
              <span className={cn('min-w-10 rounded-full px-2 py-0.5 text-center font-serif text-base', i === 0 ? 'bg-leaf/15 text-leaf' : 'bg-muted')}>{r.value}</span>
            </li>
          ))}
        </ul>
      )}
      {card.type === 'colours' && (
        <div className="mt-4">
          <div className="flex gap-2">
            {card.colours.map((c) => (
              <span key={c} className="size-10 rounded-full border-2 border-card shadow" style={{ background: c }} />
            ))}
          </div>
          <p className="mt-3 font-serif text-xl italic text-primary">{card.note}</p>
        </div>
      )}
    </div>
  )
}

