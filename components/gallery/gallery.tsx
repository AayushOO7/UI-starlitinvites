'use client'

import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, Check, MessageCircle, SlidersHorizontal, X } from 'lucide-react'
import { useCatalog } from '@/components/catalog'
import { Art } from '@/components/art'
import { BottomSheet } from '@/components/bottom-sheet'
import { Sparkle } from '@/components/motifs'
import { TemplateCard } from '@/components/template-card'
import { themeStyle } from '@/lib/invitations'
import { designCount, messengerUrl } from '@/lib/site-data'
import { comingSoonFor, paletteLibrary, styleTags, type StyleTag, type Template } from '@/lib/templates'
import { cn } from '@/lib/utils'

// B7 · the gallery (FR-04, FR-05). Occasion tabs on top; filters for style, colour and opening
// (a bottom sheet on phones, a sticky sidebar on desktop); a staggered grid with a bundle banner in
// the middle, a "coming soon" card at the end and an empty state when the filters match nothing.
// There's no format filter on purpose: every design comes in every format (said in the filters).

type Sort = 'featured' | 'newest'
type Filters = { styles: StyleTag[]; colors: string[]; openers: Template['opener'][]; sort: Sort }
const none: Filters = { styles: [], colors: [], openers: [], sort: 'featured' }

const openerLabels: Record<Template['opener'], string> = { doors: 'capiz doors', letter: 'wax-seal letter', envelope: 'envelope' }

export function Gallery({ initialOccasion }: { initialOccasion: string }) {
  const { prices, templates, occasions } = useCatalog()
  const order = useMemo(() => occasions.map((o) => o.slug), [occasions])
  const [occasion, setOccasion] = useState(initialOccasion)
  const [filters, setFilters] = useState<Filters>(none)
  const [sheet, setSheet] = useState(false)
  const tabsRef = useRef<HTMLUListElement>(null)

  // Phones: keep the chosen tab in view in the scrolling row.
  useEffect(() => {
    const row = tabsRef.current
    const tab = row?.querySelector<HTMLElement>('[data-on]')
    if (row && tab) row.scrollTo({ left: tab.offsetLeft - row.clientWidth / 2 + tab.offsetWidth / 2, behavior: 'smooth' })
  }, [occasion])

  // Keep the URL in step with the tab, without a page load (so the back button and links work).
  useEffect(() => {
    const url = occasion ? `/ph/templates?occasion=${occasion}` : '/ph/templates'
    window.history.replaceState(null, '', url)
  }, [occasion])

  const inTab = useMemo(() => templates.filter((t) => !occasion || t.occasion === occasion), [templates, occasion])
  const results = useMemo(() => {
    const list = inTab.filter(
      (t) =>
        (!filters.styles.length || filters.styles.some((s) => t.styles.includes(s))) &&
        (!filters.colors.length || t.palettes.some((p) => filters.colors.includes(p.id))) &&
        (!filters.openers.length || filters.openers.includes(t.opener)),
    )
    return filters.sort === 'newest'
      ? [...list].sort((a, b) => Number(!!b.isNew) - Number(!!a.isNew))
      : [...list].sort((a, b) => order.indexOf(a.occasion) - order.indexOf(b.occasion) || Number(!!b.featured) - Number(!!a.featured))
  }, [inTab, filters, order])

  const active = filters.styles.length + filters.colors.length + filters.openers.length
  const group = occasions.find((o) => o.slug === occasion)
  const soon = comingSoonFor(occasion)
  const bannerAt = results.length > 6 ? 6 : results.length

  return (
    <>
      <section className="mx-auto max-w-7xl px-5 pt-10 md:px-8 md:pt-16">
        <p className="mb-3 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-primary">
          <Sparkle /> the collection
        </p>
        <h1 className="max-w-3xl font-serif text-[2.6rem] leading-[1.02] tracking-tight md:text-7xl" style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}>
          find the one that feels like <em className="text-primary">you.</em>
        </h1>
        <p className="mt-4 max-w-xl text-muted-foreground md:text-lg">
          {designCount(templates.length)}, each made for one celebration, with its own words, lettering and animated artwork. Every one comes as the
          complete set for ₱{prices.complete}.
        </p>
      </section>

      {/* occasion tabs: big chips with a tiny piece of each group's artwork */}
      <nav aria-label="Occasions" className="sticky top-[calc(4.25rem+14px)] z-30 mt-8 border-y border-ink/10 bg-paper/90 backdrop-blur-md">
        <ul ref={tabsRef} className="no-scrollbar mx-auto flex max-w-7xl gap-2 overflow-x-auto scroll-px-5 px-5 py-3 md:px-8">
          {[{ slug: '', name: 'all', count: templates.length }, ...occasions.map((o) => ({ slug: o.slug, name: o.name, count: o.designs }))].map((t) => {
            const on = occasion === t.slug
            const first = templates.find((x) => x.occasion === t.slug)
            return (
              <li key={t.slug || 'all'} className="shrink-0">
                <button
                  type="button"
                  data-on={on || undefined}
                  onClick={() => setOccasion(t.slug)}
                  aria-pressed={on}
                  className={cn(
                    'inline-flex min-h-12 items-center gap-2 rounded-full border py-1 pl-1 pr-4 text-sm font-semibold transition-colors',
                    on ? 'border-ink bg-ink text-paper' : 'border-ink/15 bg-card hover:border-ink/40',
                  )}
                >
                  <span style={first ? themeStyle(first.palettes[0].theme) : undefined} className="@container relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-full bg-kraft">
                    {first ? <Art kind={first.cover} initial={first.sample.fields.name.charAt(0)} /> : <Sparkle className="size-3.5 text-primary" />}
                  </span>
                  {t.name}
                  <span className={cn('text-xs font-normal', on ? 'text-paper/70' : 'text-muted-foreground')}>{t.count}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </nav>

      <div className="mx-auto mt-8 grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-10 px-5 md:px-8 lg:grid-cols-[15rem_minmax(0,1fr)]">
        {/* desktop: sticky sidebar */}
        <aside aria-label="Filters" className="hidden lg:sticky lg:top-44 lg:block lg:self-start">
          <FilterPanel filters={filters} setFilters={setFilters} inTab={inTab} />
        </aside>

        <div>
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-2xl md:text-3xl">{group ? group.name.toLowerCase() : 'every design'}</h2>
              <p className="text-sm text-muted-foreground" aria-live="polite">
                {designCount(results.length)}
                {group && ` · ${group.local}`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSheet(true)}
              className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-ink/20 bg-card px-4 text-sm font-semibold lg:hidden"
            >
              <SlidersHorizontal className="size-4" aria-hidden="true" /> filters
              {active > 0 && <span className="grid size-5 place-items-center rounded-full bg-primary text-[0.7rem] text-primary-foreground">{active}</span>}
            </button>
          </div>

          {active > 0 && (
            <ul className="mt-4 flex flex-wrap gap-2" aria-label="Active filters">
              {[...filters.styles.map((s) => ({ k: 'styles' as const, v: s, label: s })), ...filters.colors.map((c) => ({ k: 'colors' as const, v: c, label: paletteLibrary.find((p) => p.id === c)?.name ?? c })), ...filters.openers.map((o) => ({ k: 'openers' as const, v: o, label: openerLabels[o] }))].map((f) => (
                <li key={`${f.k}-${f.v}`}>
                  <button
                    type="button"
                    onClick={() => setFilters((x) => ({ ...x, [f.k]: (x[f.k] as string[]).filter((y) => y !== f.v) }))}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-ink px-3 text-xs font-semibold text-paper"
                    aria-label={`Remove filter ${f.label}`}
                  >
                    {f.label} <X className="size-3.5" aria-hidden="true" />
                  </button>
                </li>
              ))}
              <li>
                <button type="button" onClick={() => setFilters((x) => ({ ...none, sort: x.sort }))} className="min-h-9 px-2 text-xs font-semibold underline underline-offset-4">
                  clear all
                </button>
              </li>
            </ul>
          )}

          <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 md:gap-x-6 lg:grid-cols-3 lg:gap-y-12">
            {results.length === 0 && (
              <li className="col-span-full rounded-[1.5rem] bg-kraft/60 p-8 text-center">
                <p className="font-serif text-2xl">no designs match yet.</p>
                <p className="mt-1 text-sm text-muted-foreground">Try another colour or style, or see every design for this occasion.</p>
                <button
                  type="button"
                  onClick={() => setFilters(none)}
                  className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-ink px-5 text-sm font-semibold hover:bg-ink hover:text-paper"
                >
                  clear filters
                </button>
              </li>
            )}
            {results.map((t, i) => (
              <Fragment key={t.slug}>
                {i === bannerAt && <Banner />}
                <li className={cn(i % 2 === 1 && 'mt-10 lg:mt-0', i % 3 === 1 && 'lg:mt-14')}>
                  <TemplateCard template={t} />
                </li>
              </Fragment>
            ))}
            {results.length > 0 && bannerAt === results.length && <Banner />}
            <li className={cn(results.length % 2 === 1 && 'mt-10 lg:mt-0', results.length % 3 === 1 && 'lg:mt-14')}>
              <ComingSoon label={soon} />
            </li>
          </ul>
        </div>
      </div>

      <BottomSheet open={sheet} onClose={() => setSheet(false)} title="filters">
        <FilterPanel filters={filters} setFilters={setFilters} inTab={inTab} />
        <button
          type="button"
          onClick={() => (results.length ? setSheet(false) : setFilters((f) => ({ ...none, sort: f.sort })))}
          className="sticky bottom-0 mt-6 flex min-h-13 w-full items-center justify-center gap-2 rounded-full bg-primary font-semibold text-primary-foreground shadow-[0_3px_0_0_var(--ink)]"
        >
          {results.length ? `show ${designCount(results.length)}` : 'no matches yet · clear filters'}
        </button>
      </BottomSheet>

      {/* phones: the offer and the filters, always in reach */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-ink/10 bg-paper/95 px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-xl items-center gap-3">
          <p className="min-w-0 flex-1 text-sm leading-tight">
            complete set <span className="font-serif text-lg">₱{prices.complete}</span>
            <span className="block text-xs text-muted-foreground">pick a design to start</span>
          </p>
          <button type="button" onClick={() => setSheet(true)} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-paper">
            <SlidersHorizontal className="size-4" aria-hidden="true" /> filters{active > 0 && ` · ${active}`}
          </button>
        </div>
      </div>
    </>
  )
}

function Banner() {
  const { prices } = useCatalog()
  return (
    <li className="col-span-full overflow-hidden rounded-[1.5rem] bg-ink p-6 text-paper md:flex md:items-center md:justify-between md:gap-8 md:p-8">
      <div>
        <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-foil">
          <Sparkle /> one design, every format
        </p>
        <p className="mt-2 max-w-xl font-serif text-2xl leading-snug md:text-3xl">
          every design comes as a complete set: Live Invitation, image, reel and print PDF for <span className="text-foil">₱{prices.complete}</span>.
        </p>
      </div>
      <ul className="mt-4 flex flex-wrap gap-2 md:mt-0 md:max-w-[16rem] md:justify-end">
        {['Live Invitation', 'image', 'reel', 'print PDF'].map((x) => (
          <li key={x} className="inline-flex items-center gap-1.5 rounded-full bg-paper/10 px-3 py-1.5 text-xs font-semibold ring-1 ring-paper/20">
            <Check className="size-3.5 text-foil" aria-hidden="true" /> {x}
          </li>
        ))}
      </ul>
    </li>
  )
}

function ComingSoon({ label }: { label: string }) {
  const chat = `${messengerUrl}?text=${encodeURIComponent(`Hi Starlit Invites! I’d love a design for: ${label}`)}`
  return (
    <div className="flex aspect-[4/5] flex-col items-center justify-center rounded-[1.25rem] border-2 border-dashed border-ink/20 bg-card/50 p-4 text-center">
      <Sparkle className="size-5 text-foil" />
      <p className="mt-3 text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-primary">coming soon</p>
      <p className="mt-1 font-serif text-xl italic leading-tight md:text-2xl">{label}</p>
      <a href={chat} target="_blank" rel="noopener" className="mt-4 inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold underline decoration-foil decoration-2 underline-offset-4 md:text-sm">
        <MessageCircle className="size-4" aria-hidden="true" /> tell us what you need
      </a>
    </div>
  )
}

function FilterPanel({ filters, setFilters, inTab }: { filters: Filters; setFilters: React.Dispatch<React.SetStateAction<Filters>>; inTab: Template[] }) {
  const toggle = <K extends 'styles' | 'colors' | 'openers'>(k: K, v: Filters[K][number]) =>
    setFilters((f) => {
      const list = f[k] as string[]
      return { ...f, [k]: list.includes(v as string) ? list.filter((x) => x !== v) : [...list, v] }
    })
  const colours = paletteLibrary.filter((p) => inTab.some((t) => t.palettes.some((x) => x.id === p.id)))
  const openers = (Object.keys(openerLabels) as Template['opener'][]).filter((o) => inTab.some((t) => t.opener === o))
  const count = (pred: (t: Template) => boolean) => inTab.filter(pred).length

  return (
    <div className="flex flex-col gap-7">
      <fieldset>
        <legend className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">style</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {styleTags.map((s) => {
            const on = filters.styles.includes(s)
            const n = count((t) => t.styles.includes(s))
            return (
              <button
                key={s}
                type="button"
                aria-pressed={on}
                disabled={n === 0 && !on}
                onClick={() => toggle('styles', s)}
                className={cn('inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 text-sm transition-colors disabled:opacity-40', on ? 'border-ink bg-ink text-paper' : 'border-ink/15 bg-card hover:border-ink/40')}
              >
                {s} <span className={cn('text-xs', on ? 'text-paper/70' : 'text-muted-foreground')}>{n}</span>
              </button>
            )
          })}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">colour</legend>
        <div className="mt-3 grid grid-cols-4 gap-x-2 gap-y-3">
          {colours.map((p) => {
            const on = filters.colors.includes(p.id)
            return (
              <button key={p.id} type="button" aria-pressed={on} onClick={() => toggle('colors', p.id)} className="flex flex-col items-center gap-1 text-center">
                <span className={cn('relative grid size-11 place-items-center overflow-hidden rounded-full ring-1 transition-shadow', on ? 'ring-2 ring-ink ring-offset-2 ring-offset-paper' : 'ring-ink/15')}>
                  <span className="absolute inset-0" style={{ background: `conic-gradient(${p.swatches[0]} 0 50%, ${p.swatches[1]} 50% 75%, ${p.swatches[2]} 75%)` }} />
                  {on && <Check className="relative size-4 text-paper drop-shadow" aria-hidden="true" />}
                </span>
                <span className="text-[0.65rem] leading-tight text-muted-foreground">{p.name}</span>
              </button>
            )
          })}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">how it opens</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {openers.map((o) => {
            const on = filters.openers.includes(o)
            return (
              <button
                key={o}
                type="button"
                aria-pressed={on}
                onClick={() => toggle('openers', o)}
                className={cn('inline-flex min-h-10 items-center rounded-full border px-3.5 text-sm transition-colors', on ? 'border-ink bg-ink text-paper' : 'border-ink/15 bg-card hover:border-ink/40')}
              >
                {openerLabels[o]}
              </button>
            )
          })}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">sort</legend>
        <div className="mt-3 grid grid-cols-2 gap-1 rounded-full border border-ink/15 bg-card p-1">
          {(['featured', 'newest'] as Sort[]).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={filters.sort === s}
              onClick={() => setFilters((f) => ({ ...f, sort: s }))}
              className={cn('min-h-10 rounded-full text-sm font-semibold', filters.sort === s ? 'bg-ink text-paper' : 'text-ink/70')}
            >
              {s}
            </button>
          ))}
        </div>
      </fieldset>

      <p className="flex gap-2 rounded-2xl bg-kraft/60 p-3 text-xs leading-relaxed text-muted-foreground">
        <Check className="mt-0.5 size-3.5 shrink-0 text-leaf" aria-hidden="true" />
        Every design comes in every format: Live Invitation, image, reel and print PDF.
      </p>
      <a href="/#how" className="hidden items-center gap-1 text-sm font-semibold text-primary lg:inline-flex">
        how it works <ArrowRight className="size-4" aria-hidden="true" />
      </a>
    </div>
  )
}
