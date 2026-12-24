import Image from 'next/image'
import { getCatalog } from '@/lib/catalog-server'
import { hasLanding } from '@/lib/landing'
import { ArrowRight } from 'lucide-react'
import { Sparkle } from '@/components/motifs'
import { SectionHeading } from '@/components/section-heading'
import { comingSoon, occasionBadge } from '@/lib/site-data'

// Occasion groups with their sub-types (Greetings Island-style grouped catalog), then big tappable
// "popular right now" rows. Phones: a swipeable row of group cards. Desktop: a 5-column grid.
// Each group opens its landing page (/ph/<group>), or the gallery tab for groups without one.

export async function Occasions() {
  const { occasions, quickOccasions } = await getCatalog()
  return (
    <section id="occasions" aria-labelledby="occasions-title" className="py-16 md:py-24">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <SectionHeading id="occasions-title" eyebrow="for every celebration" title="every milestone, every tita on the guest list.">
          Debuts, weddings, binyags, birthdays, and every party in between. Pick the celebration, then a design that feels
          like you.
        </SectionHeading>
      </div>

      <ul className="no-scrollbar mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-5 px-5 pb-4 md:mx-auto md:grid md:max-w-7xl md:grid-cols-3 md:gap-6 md:overflow-visible md:px-8 lg:grid-cols-5">
        {occasions.map((o) => {
          const shown = o.types.slice(0, 4)
          const more = o.types.length - shown.length
          return (
            <li key={o.slug} className="w-[78%] shrink-0 snap-start md:w-auto">
              <a href={hasLanding(o.slug) && o.designs ? `/ph/${o.slug}` : `/ph/templates?occasion=${o.slug}`} className="group flex h-full flex-col">
                <div className="relative aspect-[4/5] overflow-hidden rounded-[1.25rem] bg-muted">
                  <Image
                    src={o.image}
                    alt={o.alt}
                    fill
                    sizes="(min-width: 1024px) 20vw, (min-width: 768px) 30vw, 78vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <span className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-ink/70 to-transparent" />
                  <span className="absolute left-3 top-3 rounded-full bg-paper/95 px-2.5 py-1 text-xs font-semibold">
                    {occasionBadge(o)}
                  </span>
                  <div className="absolute inset-x-4 bottom-4 text-paper">
                    <h3 className="font-serif text-[1.7rem] leading-none" style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}>
                      {o.name}
                    </h3>
                    <p className="mt-1 text-sm text-paper/80">{o.local}</p>
                  </div>
                </div>
                <ul className="mt-3 flex flex-wrap gap-1.5" aria-label={`${o.name} types`}>
                  {shown.map((t) => (
                    <li key={t} className="rounded-full border border-ink/15 px-2.5 py-1 text-xs">
                      {t}
                    </li>
                  ))}
                  {more > 0 && (
                    <li className="rounded-full bg-kraft px-2.5 py-1 text-xs font-semibold">+{more} more</li>
                  )}
                </ul>
              </a>
            </li>
          )
        })}
      </ul>

      <div className="mx-auto mt-10 max-w-7xl px-5 md:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-muted-foreground">popular right now</p>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {quickOccasions.map((q) => (
            <li key={q.label}>
              <a
                href={`/ph/templates?occasion=${q.group}`}
                className="group flex min-h-14 items-center gap-3 rounded-full border border-ink/10 bg-card px-5 transition-colors hover:border-ink/40"
              >
                <Sparkle className="size-3 text-foil" />
                <span className="flex-1 font-medium">{q.label}</span>
                <ArrowRight className="size-4 text-primary transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-muted-foreground">Later: {comingSoon.join(' and ')}.</p>
      </div>
    </section>
  )
}
