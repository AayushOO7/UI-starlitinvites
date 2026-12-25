'use client'

import { useEffect, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Sparkle } from '@/components/motifs'
import { myOrder } from '@/lib/shop-api'
import { draftKey } from '@/lib/templates'

/**
 * The editor and checkout of a design we stopped offering (hidden, or out of season). Whoever already
 * started or ordered with it carries on as normal; new visitors are pointed to the other designs.
 */
export function Resting({ slug, children }: { slug: string; children: React.ReactNode }) {
  const [mine, setMine] = useState<boolean | null>(null)

  useEffect(() => {
    let started = new URLSearchParams(window.location.search).has('draft')
    try {
      started ||= !!localStorage.getItem(draftKey(slug)) || !!myOrder(slug)
      for (let i = 0; i < localStorage.length && !started; i++) {
        const key = localStorage.key(i)
        if (key?.startsWith('starlit:order:')) started = JSON.parse(localStorage.getItem(key) || '{}').template === slug
      }
    } catch {}
    setMine(started)
  }, [slug])

  if (mine) return children
  if (mine === null) return <div className="min-h-dvh" />
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-5 text-center">
      <p className="mb-3 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-primary">
        <Sparkle /> taking a rest
      </p>
      <h1 className="font-serif text-4xl leading-tight">
        this design isn’t available <em className="text-primary">right now.</em>
      </h1>
      <p className="mt-3 text-muted-foreground">Some designs only come out in their season. The others are ready for you.</p>
      <a
        href="/ph/templates"
        className="mt-6 inline-flex min-h-13 items-center gap-2 rounded-full bg-primary px-6 font-semibold text-primary-foreground shadow-[0_3px_0_0_var(--ink)]"
      >
        see the designs <ArrowRight className="size-5" aria-hidden="true" />
      </a>
    </main>
  )
}
