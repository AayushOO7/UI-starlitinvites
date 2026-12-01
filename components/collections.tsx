import Image from 'next/image'
import { SectionHeading } from '@/components/section-heading'
import { prices } from '@/lib/pricing'
import { collections, designCount, totalDesigns } from '@/lib/site-data'
import { cn } from '@/lib/utils'

export function Collections() {
  return (
    <section id="collections" aria-labelledby="collections-title" className="py-16 md:py-28">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 md:flex-row md:items-end md:justify-between md:px-8">
        <SectionHeading id="collections-title" eyebrow="featured designs" title={<>made for the way your family <em className="text-primary">celebrates.</em></>}>
          Every design comes as the complete set: a Live Invitation, the image, a reel and a print-ready PDF.
        </SectionHeading>
        <a href="#collections" className="text-sm font-semibold underline decoration-foil decoration-2 underline-offset-[6px] hover:text-primary">
          browse all {designCount(totalDesigns)}
        </a>
      </div>

      <ul className="no-scrollbar mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-5 px-5 pb-4 md:mx-auto md:grid md:max-w-7xl md:grid-cols-2 md:gap-x-6 md:gap-y-12 md:overflow-visible md:px-8 lg:grid-cols-4">
        {collections.map((c, i) => (
          <li key={c.name} className={cn('w-[78%] shrink-0 snap-start md:w-auto', i % 2 === 1 && 'lg:mt-16')}>
            <article className="group relative">
              <div className="relative aspect-[4/5] overflow-hidden rounded-[1.25rem] bg-muted">
                <Image
                  src={c.image || '/placeholder.svg'}
                  alt={c.alt}
                  fill
                  sizes="(min-width: 1024px) 25vw, (min-width: 768px) 45vw, 78vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-105"
                />
                {c.foil && (
                  <span className="absolute right-3 top-3 rounded-full bg-foil px-2.5 py-1 text-xs font-semibold text-ink">
                    foil finish
                  </span>
                )}
              </div>
              <p className="mt-4 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">{c.for}</p>
              <h3
                className="mt-1 font-serif text-[1.7rem] italic leading-tight"
                style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}
              >
                {'template' in c ? (
                  <a href={`/ph/create/${c.template}`} className="after:absolute after:inset-0 hover:text-primary">
                    {c.name}
                  </a>
                ) : (
                  c.name
                )}
              </h3>
              <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Pieces in the complete set">
                {c.suite.map((s) => (
                  <li key={s} className="rounded-full border border-ink/15 px-2.5 py-0.5 text-xs">
                    {s}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-sm">
                complete set <span className="font-serif text-base">₱{prices.complete}</span>
                {'template' in c && <span className="ml-2 font-semibold text-primary">· personalize →</span>}
              </p>
            </article>
          </li>
        ))}
      </ul>
    </section>
  )
}
