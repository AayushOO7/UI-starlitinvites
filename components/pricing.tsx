import { Check } from 'lucide-react'
import { CreateButton } from '@/components/create-sheet'
import { SectionHeading } from '@/components/section-heading'
import {
  completeExtras,
  completeSaving,
  completeSeparately,
  completeSet,
  formatPeso,
  prices,
  singlePieces,
} from '@/lib/pricing'
import { messengerUrl } from '@/lib/site-data'

export function Pricing() {
  return (
    <section id="pricing" aria-labelledby="pricing-title" className="bg-kraft/60 py-16 md:py-24">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <SectionHeading id="pricing-title" eyebrow="launch prices" title="one set. one payment. no surprises.">
          Pay once with GCash after you see your preview. Your Live Invitation details stay editable anytime.
        </SectionHeading>

        <article
          aria-labelledby="complete-set-title"
          className="relative mt-12 rounded-[1.5rem] bg-ink p-6 text-paper md:p-10 lg:grid lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-14"
        >
          <span className="absolute -top-3 right-5 rotate-[3deg] rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">
            best value · save ₱{completeSaving}
          </span>

          <div>
            <h3
              id="complete-set-title"
              className="font-serif text-3xl italic md:text-4xl"
              style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}
            >
              complete set
            </h3>
            <p className="mt-1 text-sm text-paper/70">Everything your guests need, in one design.</p>
            <p className="mt-6 flex items-baseline gap-3">
              <span className="flex items-baseline gap-1">
                <span className="font-serif text-2xl">₱</span>
                <span className="font-serif text-6xl leading-none tracking-tight">{formatPeso(prices.complete)}</span>
              </span>
              <s className="font-serif text-xl text-paper/50">
                <span className="sr-only">instead of </span>₱{formatPeso(completeSeparately)}
              </s>
            </p>
            <p className="mt-2 text-sm text-paper/60">launch price, one time</p>
            <CreateButton variant="ink" className="mt-7 w-full sm:w-auto">
              create your complete set
            </CreateButton>
          </div>

          <div className="mt-9 lg:mt-0">
            <ul className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
              {completeSet.map((piece) => (
                <li key={piece.name} className="flex gap-2.5">
                  <Check className="mt-0.5 size-4 shrink-0 text-foil" aria-hidden="true" />
                  <span>
                    <span className="block font-semibold">{piece.name}</span>
                    <span className="block text-sm text-paper/60">{piece.detail}</span>
                  </span>
                </li>
              ))}
            </ul>
            <ul className="mt-6 flex flex-col gap-2.5 border-t border-paper/15 pt-6 text-sm">
              {completeExtras.map((extra) => (
                <li key={extra} className="flex gap-2.5">
                  <Check className="mt-0.5 size-4 shrink-0 text-foil" aria-hidden="true" />
                  {extra}
                </li>
              ))}
            </ul>
          </div>
        </article>

        <div className="mt-4 flex flex-col gap-3 rounded-[1.25rem] bg-card p-5 ring-1 ring-ink/10 md:flex-row md:items-center md:gap-6 md:px-7">
          <p className="font-serif text-lg italic">or just one piece:</p>
          <ul className="flex flex-wrap gap-2">
            {singlePieces.map((piece) => (
              <li key={piece.name} className="rounded-full border border-ink/15 px-3 py-1 text-sm">
                {piece.name} <span className="font-serif">₱{formatPeso(piece.price)}</span>
              </li>
            ))}
          </ul>
          <p className="text-sm text-muted-foreground md:ml-auto">Image and Reel are files only, no RSVP page.</p>
        </div>

        <p className="mt-5 text-sm">
          <span className="font-semibold">add-ons:</span> RSVP Plus +₱{prices.rsvpPlus} ·{' '}
          <a
            href={messengerUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-foil decoration-2 underline-offset-4 hover:text-primary"
          >
            Custom Touch from ₱{formatPeso(prices.customFrom)} on Messenger
          </a>
        </p>
        <p className="mt-2 text-sm text-muted-foreground">launch prices · pay with GCash · no subscription</p>
      </div>
    </section>
  )
}
