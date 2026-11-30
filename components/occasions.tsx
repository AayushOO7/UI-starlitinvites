import Image from 'next/image'
import { SectionHeading } from '@/components/section-heading'
import { comingSoon, designCount, occasions } from '@/lib/site-data'

export function Occasions() {
  return (
    <section id="occasions" aria-labelledby="occasions-title" className="py-16 md:py-24">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <SectionHeading id="occasions-title" eyebrow="for every celebration" title="every milestone, every tita on the guest list.">
          Start with the occasion. Every design comes with matching pieces made for how your family actually shares.
        </SectionHeading>
      </div>

      <ul className="no-scrollbar mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4 md:mx-auto md:grid md:max-w-7xl md:grid-cols-2 md:gap-6 md:overflow-visible md:px-8 lg:grid-cols-5">
        {occasions.map((o, i) => (
          <li key={o.slug} className="w-[74%] shrink-0 snap-start md:w-auto">
            <a href="#collections" className="group block">
              <div className="relative aspect-[4/5] overflow-hidden rounded-[1.25rem] bg-muted">
                <Image
                  src={o.image || '/placeholder.svg'}
                  alt={o.alt}
                  fill
                  sizes="(min-width: 1024px) 20vw, (min-width: 768px) 45vw, 74vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <span className="absolute left-3 top-3 rounded-full bg-paper px-2.5 py-1 text-xs font-semibold">
                  {designCount(o.designs)}
                </span>
              </div>
              <div className="mt-3 flex items-baseline justify-between gap-2">
                <h3 className="font-serif text-2xl leading-tight group-hover:text-primary">{o.name}</h3>
                <span className="font-serif text-sm italic text-muted-foreground">0{i + 1}</span>
              </div>
              <p className="text-sm text-muted-foreground">
                <span className="font-medium text-foreground">{o.local}</span> · {o.note}
              </p>
            </a>
          </li>
        ))}
        <li className="w-[74%] shrink-0 snap-start md:w-auto">
          <div className="flex aspect-[4/5] flex-col justify-between rounded-[1.25rem] border-2 border-dashed border-ink/20 p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">coming soon</p>
            <div>
              <p className="font-serif text-2xl leading-tight">more celebrations on the way</p>
              <ul className="mt-4 flex flex-wrap gap-2">
                {comingSoon.map((c) => (
                  <li key={c} className="rounded-full bg-kraft px-3 py-1 text-sm">
                    {c}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </li>
      </ul>
    </section>
  )
}
