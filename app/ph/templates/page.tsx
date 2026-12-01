import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { CreateSheetProvider } from '@/components/create-sheet'
import { Sparkle } from '@/components/motifs'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { TemplateCard } from '@/components/template-card'
import { TabIntoView } from './tab-into-view'
import { prices } from '@/lib/pricing'
import { designCount, messengerUrl, occasions, totalDesigns } from '@/lib/site-data'
import { templatesFor, type Occasion } from '@/lib/templates'
import { cn } from '@/lib/utils'

// B7 · the designs catalog at /ph/templates (founder, 2026-12-01): one design belongs to one
// occasion, and the catalog is grouped by occasion with tabs (?occasion=debut…). "all" shows
// every group in turn. Every card opens: personalize → the editor, preview → the sample.

export const metadata: Metadata = {
  title: 'invitation designs · starlit invites',
  description: 'Live Invitation designs for debuts, weddings, binyags, birthdays and every Filipino party. Each comes as the complete set.',
}

type Props = { searchParams: Promise<{ occasion?: string }> }

export default async function TemplatesPage({ searchParams }: Props) {
  const wanted = (await searchParams).occasion
  const current = occasions.find((o) => o.slug === wanted)
  const shown = current ? [current] : occasions
  const tabs = [{ slug: '', name: 'all', count: totalDesigns }, ...occasions.map((o) => ({ slug: o.slug, name: o.name, count: o.designs }))]
  const custom = `${messengerUrl}?text=${encodeURIComponent('Hi! I’m looking for an invitation design for a celebration I can’t find on the site.')}`

  return (
    <CreateSheetProvider>
      <SiteHeader />
      <main className="pb-20">
        <section className="mx-auto max-w-7xl px-5 pt-10 md:px-8 md:pt-16">
          <p className="mb-3 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-primary">
            <Sparkle /> the designs
          </p>
          <h1 className="max-w-3xl font-serif text-[2.6rem] leading-[1.02] tracking-tight md:text-7xl" style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}>
            find the one that feels like <em className="text-primary">yours.</em>
          </h1>
          <p className="mt-4 max-w-xl text-muted-foreground md:text-lg">
            {designCount(totalDesigns)}, each made for one celebration, with its own words, colours and animated artwork. Every one comes as
            the complete set for ₱{prices.complete}.
          </p>
        </section>

        <nav aria-label="Occasions" className="sticky top-[calc(4.25rem+14px)] z-30 mt-8 border-y border-ink/10 bg-paper/90 backdrop-blur-md">
          <ul data-tabs className="no-scrollbar mx-auto flex max-w-7xl gap-2 overflow-x-auto scroll-px-5 px-5 py-3 md:px-8">
            {tabs.map((t) => {
              const active = (current?.slug ?? '') === t.slug
              return (
                <li key={t.slug || 'all'} className="shrink-0">
                  <Link
                    href={t.slug ? `/ph/templates?occasion=${t.slug}` : '/ph/templates'}
                    scroll={false}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors',
                      active ? 'border-ink bg-ink text-paper' : 'border-ink/15 hover:border-ink/40',
                    )}
                  >
                    {t.name}
                    <span className={cn('text-xs font-normal', active ? 'text-paper/70' : 'text-muted-foreground')}>{t.count}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>
        <TabIntoView />

        {shown.map((o) => {
          const list = templatesFor(o.slug as Occasion)
          return (
            <section
              key={o.slug}
              aria-labelledby={`group-${o.slug}`}
              className="mx-auto mt-12 max-w-7xl px-5 md:mt-16 md:px-8 lg:grid lg:grid-cols-[17rem_1fr] lg:gap-12 lg:border-t lg:border-ink/10 lg:pt-10"
            >
              <div className="flex flex-col gap-3 border-b border-ink/10 pb-5 lg:sticky lg:top-44 lg:self-start lg:border-0 lg:pb-0">
                <div>
                  <h2 id={`group-${o.slug}`} className="font-serif text-3xl md:text-5xl" style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}>
                    {o.name.toLowerCase()}
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {o.local} · {o.note}
                  </p>
                </div>
                <ul className="flex flex-wrap gap-1.5" aria-label={`${o.name} celebrations`}>
                  {o.types.slice(0, 6).map((ty) => (
                    <li key={ty} className="rounded-full border border-ink/15 px-2.5 py-0.5 text-xs">
                      {ty}
                    </li>
                  ))}
                  {o.types.length > 6 && <li className="rounded-full bg-kraft px-2.5 py-0.5 text-xs font-semibold">+{o.types.length - 6} more</li>}
                </ul>
              </div>
              {list.length > 0 ? (
                <ul className="mt-8 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:mt-0 xl:grid-cols-3">
                  {list.map((t) => (
                    <li key={t.slug}>
                      <TemplateCard template={t} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-8 rounded-2xl bg-kraft/60 p-6 text-sm lg:mt-0">New designs for {o.name.toLowerCase()} are on the way.</p>
              )}
            </section>
          )
        })}

        <section className="mx-auto mt-20 max-w-7xl px-5 md:px-8">
          <div className="flex flex-col items-start gap-4 rounded-[1.5rem] bg-ink p-7 text-paper md:flex-row md:items-center md:justify-between md:p-10">
            <div>
              <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-foil">
                <Sparkle /> can’t find your celebration?
              </p>
              <p className="mt-2 max-w-xl font-serif text-2xl leading-snug md:text-3xl">
                Tell us about it. With a Custom Touch (from ₱{prices.customFrom}), we shape a design around your party.
              </p>
            </div>
            <a
              href={custom}
              target="_blank"
              rel="noopener"
              className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-full bg-paper px-6 font-semibold text-ink shadow-[0_3px_0_0_var(--foil)]"
            >
              message us <ArrowRight className="size-4" aria-hidden="true" />
            </a>
          </div>
        </section>
      </main>
      <SiteFooter />
    </CreateSheetProvider>
  )
}
