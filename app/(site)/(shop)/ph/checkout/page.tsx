import type { Metadata } from 'next'
import { ArrowRight } from 'lucide-react'
import { Resting } from '@/components/resting'
import { getCatalog } from '@/lib/catalog-server'
import { Checkout } from '@/components/checkout/checkout'
import { Sparkle } from '@/components/motifs'

// B4 · checkout at /ph/checkout?template=<slug> (the editor's "preview & continue" lands here).

export const metadata: Metadata = {
  title: 'checkout · starlit invites',
  robots: { index: false, follow: false },
}

type Props = { searchParams: Promise<{ template?: string }> }

export default async function CheckoutPage({ searchParams }: Props) {
  const slug = (await searchParams).template
  const { getTemplate, shows } = await getCatalog()
  const template = slug ? getTemplate(slug) : undefined
  if (!template) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-5 text-center">
        <p className="mb-3 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-primary">
          <Sparkle /> checkout
        </p>
        <h1 className="font-serif text-4xl leading-tight">
          pick a design <em className="text-primary">first.</em>
        </h1>
        <p className="mt-3 text-muted-foreground">Choose a design and add your details, then come back here to order.</p>
        <a
          href="/ph/templates"
          className="mt-6 inline-flex min-h-13 items-center gap-2 rounded-full bg-primary px-6 font-semibold text-primary-foreground shadow-[0_3px_0_0_var(--ink)]"
        >
          see the designs <ArrowRight className="size-5" aria-hidden="true" />
        </a>
      </main>
    )
  }
  return shows(template.slug) ? <Checkout template={template} /> : <Resting slug={template.slug}><Checkout template={template} /></Resting>
}
