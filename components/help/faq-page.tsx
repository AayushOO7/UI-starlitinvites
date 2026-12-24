'use client'

import { useMemo, useState } from 'react'
import { Search, X } from 'lucide-react'
import { useCatalog } from '@/components/catalog'
import { HelpTitle } from '@/components/help/help-shell'
import { faqTopics } from '@/lib/help'
import { cn } from '@/lib/utils'

// B11 · the FAQ: search + topic chips + the shared <details> accordion style.

export function FaqPage() {
  const { prices } = useCatalog()
  const topics = useMemo(() => faqTopics(prices), [prices])
  const [q, setQ] = useState('')
  const [topic, setTopic] = useState<string>('all')
  const needle = q.trim().toLowerCase()

  const groups = useMemo(
    () =>
      topics
        .filter((t) => topic === 'all' || t.id === topic)
        .map((t) => ({ ...t, items: t.items.filter((i) => !needle || i.q.toLowerCase().includes(needle) || i.a.toLowerCase().includes(needle)) }))
        .filter((t) => t.items.length > 0),
    [topics, topic, needle],
  )
  const count = groups.reduce((n, g) => n + g.items.length, 0)

  return (
    <div className="mx-auto max-w-3xl px-5 pt-10 md:px-8 md:pt-16">
      <HelpTitle eyebrow="help" title="questions, " accent="answered.">
        Prices, paying with GCash, downloads, fixes, RSVPs, printing and privacy.
      </HelpTitle>

      <label className="relative mt-8 block">
        <span className="sr-only">search the questions</span>
        <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="search, e.g. “refund” or “print”"
          className="h-13 w-full rounded-full border border-ink/15 bg-card pl-11 pr-12 outline-none focus:border-ink [&::-webkit-search-cancel-button]:appearance-none"
        />
        {q && (
          <button type="button" onClick={() => setQ('')} aria-label="Clear search" className="absolute right-1.5 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full hover:bg-muted">
            <X className="size-4" aria-hidden="true" />
          </button>
        )}
      </label>

      <div role="group" aria-label="Topics" className="no-scrollbar -mx-5 mt-4 flex gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:flex-wrap md:px-0">
        {[{ id: 'all', label: 'all' }, ...topics].map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={topic === t.id}
            onClick={() => setTopic(t.id)}
            className={cn('inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm font-semibold', topic === t.id ? 'border-ink bg-ink text-paper' : 'border-ink/15 bg-card hover:border-ink/40')}
          >
            {t.label}
          </button>
        ))}
      </div>

      <p className="mt-4 text-sm text-muted-foreground" aria-live="polite">
        {needle ? `${count} ${count === 1 ? 'answer' : 'answers'} for “${q.trim()}”` : ''}
      </p>

      {groups.length === 0 ? (
        <div className="mt-6 rounded-2xl bg-kraft/60 p-8 text-center">
          <p className="font-serif text-2xl">no answers for that yet.</p>
          <p className="mt-1 text-sm text-muted-foreground">Try another word, or ask us on Messenger below.</p>
        </div>
      ) : (
        groups.map((g) => (
          <section key={g.id} aria-labelledby={`t-${g.id}`} className="mt-8">
            <h2 id={`t-${g.id}`} className="text-xs font-semibold uppercase tracking-[0.22em] text-primary">
              {g.label}
            </h2>
            <div className="mt-2 divide-y divide-ink/10 border-y border-ink/10">
              {g.items.map((i) => (
                <details key={i.id} id={i.id} open={Boolean(needle)} className="group py-2">
                  <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 font-serif text-xl">
                    {i.q}
                    <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full border border-ink/20 text-lg transition-transform group-open:rotate-45 group-open:border-primary group-open:text-primary">
                      +
                    </span>
                  </summary>
                  <p className="pb-4 pr-10 leading-relaxed text-muted-foreground">{i.a}</p>
                </details>
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  )
}
