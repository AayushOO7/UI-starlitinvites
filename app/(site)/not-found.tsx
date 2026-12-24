import type { Metadata } from 'next'
import { ArrowRight } from 'lucide-react'
import { CatalogProvider } from '@/components/catalog'
import { getCatalogData } from '@/lib/catalog-server'
import { phToday } from '@/lib/dates'
import { Art } from '@/components/art'
import { CreateSheetProvider } from '@/components/create-sheet'
import { Sparkle } from '@/components/motifs'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'

// The styled 404: unknown pages, unknown invitation links and reserved words all land here.

export const metadata: Metadata = { title: 'page not found · starlit invites', robots: { index: false } }

export default async function NotFound() {
  return (
    <CatalogProvider data={await getCatalogData()} today={phToday()}>
    <CreateSheetProvider>
      <SiteHeader />
      <main className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)] items-center gap-10 px-5 py-14 md:grid-cols-[1fr_20rem] md:px-8 md:py-24">
        <div>
          <p className="mb-3 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-primary">
            <Sparkle /> page not found
          </p>
          <h1 className="font-serif text-[2.6rem] leading-[1.02] tracking-tight text-balance md:text-7xl" style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}>
            this page wandered off to the <em className="text-primary">handaan.</em>
          </h1>
          <p className="mt-4 max-w-md text-muted-foreground md:text-lg">
            The link may have a typo, or the invitation has gone private after its party. Here’s where you can go instead.
          </p>
          <ul className="mt-7 flex flex-col gap-2 sm:max-w-sm">
            {[
              ['see the designs', '/ph/templates'],
              ['find my order', '/ph/find-my-order'],
              ['back to the home page', '/'],
            ].map(([label, href], i) => (
              <li key={href}>
                <a
                  href={href}
                  className={
                    i === 0
                      ? 'flex min-h-13 items-center justify-between gap-2 rounded-full bg-primary px-6 font-semibold text-primary-foreground shadow-[0_3px_0_0_var(--ink)]'
                      : 'flex min-h-12 items-center justify-between gap-2 rounded-full border border-ink/15 bg-card px-6 font-semibold hover:border-ink'
                  }
                >
                  {label} <ArrowRight className="size-5" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div className="@container relative mx-auto aspect-[4/5] w-full max-w-xs overflow-hidden rounded-[1.5rem] ring-1 ring-ink/10">
          <Art kind="starry" />
          <p className="absolute inset-x-0 bottom-6 text-center font-serif text-7xl italic text-paper/90">404</p>
        </div>
      </main>
      <SiteFooter />
    </CreateSheetProvider>
    </CatalogProvider>
  )
}
