import { Check, Info } from 'lucide-react'
import { getCatalog } from '@/lib/catalog-server'
import { CreateButton } from '@/components/create-sheet'
import { Sparkle } from '@/components/motifs'
import { SectionHeading } from '@/components/section-heading'
import {
  addOns,
  completeExtras,
  completeSet,
  formatPeso,
  singlePieces,
  upgradeDifference,
} from '@/lib/pricing'

// Pricing: the complete set is the hero (always first, biggest, default CTA). Single pieces sit
// underneath as clear cards so nobody has to guess what they get, each with a nudge toward the set.

function Peso({ amount, className }: { amount: number; className?: string }) {
  return (
    <span className={className}>
      <span className="mr-0.5 align-[0.35em] text-[0.45em]">₱</span>
      {formatPeso(amount)}
    </span>
  )
}

export async function Pricing() {
  const { prices, saving, separately } = await getCatalog()
  return (
    <section id="pricing" aria-labelledby="pricing-title" className="bg-kraft/60 py-16 md:py-24">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <SectionHeading id="pricing-title" eyebrow="launch prices" title="one design. every format. one payment.">
          See your preview first, then pay once with GCash. That’s it.
        </SectionHeading>

        {/* the hero offer */}
        <article
          aria-labelledby="complete-set-title"
          className="relative mt-12 rounded-[1.75rem] bg-ink p-6 text-paper shadow-[0_30px_60px_-30px_oklch(0.23_0.028_20/0.6)] md:p-10 lg:grid lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-14"
        >
          <span className="absolute -top-3.5 right-5 rotate-[3deg] rounded-full bg-foil px-3.5 py-1.5 text-xs font-semibold text-ink shadow-md">
            best value · save ₱{saving}
          </span>

          <div>
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-foil">
              <Sparkle /> our recommendation
            </p>
            <h3
              id="complete-set-title"
              className="mt-3 font-serif text-4xl italic md:text-5xl"
              style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}
            >
              the complete set
            </h3>
            <p className="mt-2 text-paper/70">All four pieces from one design, matching down to the last detail.</p>
            <p className="mt-6 flex items-end gap-3">
              <Peso amount={prices.complete} className="font-serif text-7xl leading-none tracking-tight" />
              <span className="pb-1.5 text-sm leading-tight text-paper/60">
                <s className="font-serif text-lg">
                  <span className="sr-only">instead of </span>₱{formatPeso(separately)}
                </s>
                <span className="block">if bought separately</span>
              </span>
            </p>
            <CreateButton variant="ink" className="mt-7 w-full sm:w-auto">
              create your complete set
            </CreateButton>
          </div>

          <div className="mt-9 lg:mt-0">
            <ul className="grid gap-3 sm:grid-cols-2">
              {completeSet.map((piece) => (
                <li key={piece.name} className="flex gap-3 rounded-2xl bg-paper/[0.06] p-4 ring-1 ring-paper/10">
                  <Check className="mt-0.5 size-5 shrink-0 text-foil" aria-hidden="true" />
                  <span>
                    <span className="block font-semibold">{piece.name}</span>
                    <span className="block text-sm text-paper/65">{piece.detail}</span>
                  </span>
                </li>
              ))}
            </ul>
            <ul className="mt-5 flex flex-col gap-2.5 text-sm text-paper/85">
              {completeExtras.map((extra) => (
                <li key={extra} className="flex gap-2.5">
                  <Check className="mt-0.5 size-4 shrink-0 text-foil" aria-hidden="true" />
                  {extra}
                </li>
              ))}
            </ul>
          </div>
        </article>

        {/* single pieces: clear, readable, secondary */}
        <div className="mt-14 flex flex-col gap-1 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-muted-foreground">need just one piece?</p>
            <h3 className="mt-2 font-serif text-3xl leading-tight">or pick a single piece.</h3>
          </div>
          <p className="text-sm text-muted-foreground">The print-ready PDF comes only with the complete set.</p>
        </div>

        <ul className="mt-6 grid gap-4 md:grid-cols-3">
          {singlePieces(prices).map((piece) => (
            <li key={piece.key} className="flex flex-col rounded-[1.5rem] bg-card p-6 ring-1 ring-ink/10">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h4 className="font-serif text-2xl leading-tight">{piece.name}</h4>
                  <p className="mt-0.5 text-sm text-muted-foreground">{piece.tagline}</p>
                </div>
                <Peso amount={piece.price} className="shrink-0 font-serif text-4xl leading-none" />
              </div>

              <ul className="mt-5 flex flex-col gap-2.5 text-[0.95rem]">
                {piece.includes.map((item) => (
                  <li key={item} className="flex gap-2.5">
                    <Check className="mt-0.5 size-4 shrink-0 text-leaf" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>

              <p
                className={
                  piece.filesOnly
                    ? 'mt-5 flex gap-2 rounded-xl bg-muted px-3 py-2.5 text-sm'
                    : 'mt-5 flex gap-2 rounded-xl bg-leaf/10 px-3 py-2.5 text-sm'
                }
              >
                <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                {piece.filesOnly ? 'File only: no invitation page and no RSVP.' : 'Includes your invitation page and RSVP.'}
              </p>

              <div className="mt-auto pt-6">
                <p className="mb-3 text-sm">
                  <span className="font-semibold text-primary">+₱{upgradeDifference(prices, piece.key)}</span> gets you the whole
                  set instead.
                </p>
                <CreateButton variant="outline" className="w-full">
                  start with this piece
                </CreateButton>
              </div>
            </li>
          ))}
        </ul>

        {/* add-ons */}
        <ul className="mt-6 grid gap-3 md:grid-cols-3">
          {addOns(prices).map((a) => (
            <li key={a.name} className="rounded-2xl border border-dashed border-ink/20 p-5">
              <p className="flex items-baseline justify-between gap-3">
                <span className="font-semibold">{a.name}</span>
                <span className="font-serif text-lg">{a.price}</span>
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{a.detail}</p>
            </li>
          ))}
        </ul>

        <p className="mt-6 text-sm text-muted-foreground">launch prices · pay once with GCash</p>
      </div>
    </section>
  )
}
