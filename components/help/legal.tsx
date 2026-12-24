'use client'

import { useEffect, useMemo, useState } from 'react'
import { List } from 'lucide-react'
import { useCatalog } from '@/components/catalog'
import { BottomSheet } from '@/components/bottom-sheet'
import { HelpTitle } from '@/components/help/help-shell'
import { Sparkle } from '@/components/motifs'
import { legalPages, type LegalPage } from '@/lib/help'
import { cn } from '@/lib/utils'

// B11 · the legal pages: a readable long-form column (max-w-2xl), a sticky table of contents on
// desktop and a "jump to" bottom sheet on phones. Headings + placeholder text until the final wording.

export function Legal({ slug }: { slug: LegalPage['slug'] }) {
  const { prices } = useCatalog()
  const page = useMemo(() => legalPages(prices)[slug], [prices, slug])
  const [active, setActive] = useState(page.sections[0].id)
  const [sheet, setSheet] = useState(false)

  // Highlight the section being read.
  useEffect(() => {
    const els = page.sections.map((s) => document.getElementById(s.id)).filter(Boolean) as HTMLElement[]
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]
        if (vis) setActive(vis.target.id)
      },
      { rootMargin: '-20% 0px -65% 0px' },
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [page])

  const toc = (onPick?: () => void) => (
    <ol className="flex flex-col gap-0.5">
      {page.sections.map((s, i) => (
        <li key={s.id}>
          <a
            href={`#${s.id}`}
            onClick={onPick}
            aria-current={active === s.id ? 'true' : undefined}
            className={cn('flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm transition-colors', active === s.id ? 'bg-ink font-semibold text-paper' : 'hover:bg-card')}
          >
            <span className={cn('font-serif italic', active === s.id ? 'text-foil' : 'text-muted-foreground')}>{i + 1}</span>
            {s.heading}
          </a>
        </li>
      ))}
    </ol>
  )

  return (
    <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-12 px-5 pt-10 md:px-8 md:pt-16 lg:grid-cols-[16rem_minmax(0,1fr)]">
      <aside className="hidden lg:sticky lg:top-28 lg:block lg:self-start">
        <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-[0.22em] text-muted-foreground">on this page</p>
        {toc()}
        <nav aria-label="Legal pages" className="mt-6 border-t border-ink/10 pt-4 text-sm">
          {Object.values(legalPages(prices)).map((p) => (
            <a key={p.slug} href={`/ph/legal/${p.slug}`} aria-current={p.slug === page.slug ? 'page' : undefined} className={cn('flex min-h-10 items-center px-3', p.slug === page.slug ? 'font-semibold text-primary' : 'text-muted-foreground hover:text-ink')}>
              {p.title}
            </a>
          ))}
        </nav>
      </aside>

      <article className="max-w-2xl">
        <HelpTitle eyebrow="the fine print" title={`${page.title.split(' ').slice(0, -1).join(' ')} `} accent={`${page.title.split(' ').slice(-1)[0]}.`}>
          {page.intro}
        </HelpTitle>
        <p className="mt-3 text-sm text-muted-foreground">Last updated: placeholder · the final, reviewed wording comes before launch.</p>

        <button
          type="button"
          onClick={() => setSheet(true)}
          className="sticky top-[calc(4.25rem+22px)] z-20 mt-6 inline-flex min-h-11 items-center gap-2 rounded-full border border-ink/15 bg-card/95 px-4 text-sm font-semibold shadow-sm backdrop-blur lg:hidden"
        >
          <List className="size-4" aria-hidden="true" /> jump to
        </button>

        <section aria-labelledby="in-short" className="mt-8 rounded-[1.5rem] bg-kraft/60 p-5 md:p-6">
          <h2 id="in-short" className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-primary">
            <Sparkle /> in short
          </h2>
          <ul className="mt-3 flex flex-col gap-2 text-[0.95rem] leading-relaxed">
            {page.inShort.map((x) => (
              <li key={x} className="flex gap-2">
                <span aria-hidden="true" className="mt-2.5 size-1.5 shrink-0 rounded-full bg-foil" />
                {x}
              </li>
            ))}
          </ul>
        </section>

        {page.sections.map((s, i) => (
          <section key={s.id} id={s.id} aria-labelledby={`h-${s.id}`} className="scroll-mt-28 border-b border-ink/10 py-8">
            <h2 id={`h-${s.id}`} className="font-serif text-2xl md:text-3xl">
              <span className="mr-2 font-serif text-lg italic text-muted-foreground">{i + 1}.</span>
              {s.heading}
            </h2>
            <p className="mt-3 leading-relaxed text-muted-foreground">
              <span className="rounded bg-muted px-1.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-ink/70">placeholder</span>{' '}
              This section will cover {s.covers} Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore
              magna aliqua.
            </p>
          </section>
        ))}
      </article>

      <BottomSheet open={sheet} onClose={() => setSheet(false)} title="jump to">
        {toc(() => setSheet(false))}
      </BottomSheet>
    </div>
  )
}
