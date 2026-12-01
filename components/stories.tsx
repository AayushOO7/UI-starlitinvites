import Image from 'next/image'
import { SectionHeading } from '@/components/section-heading'
import { stories } from '@/lib/site-data'
import { cn } from '@/lib/utils'

const tilts = ['-rotate-[2deg]', 'rotate-[1.5deg]', '-rotate-[1deg]']

export function Stories() {
  return (
    <section id="stories" aria-labelledby="stories-title" className="py-16 md:py-28">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <SectionHeading id="stories-title" eyebrow="family stories" title="from the families who threw the party." />
      </div>

      <ul className="no-scrollbar mt-10 flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-px-5 px-5 pb-6 pt-2 md:mx-auto md:grid md:max-w-7xl md:grid-cols-3 md:gap-8 md:overflow-visible md:px-8">
        {stories.map((s, i) => (
          <li key={s.name} className="w-[82%] shrink-0 snap-center md:w-auto">
            <figure className="flex h-full flex-col">
              <div className={cn('bg-card p-2.5 pb-10 shadow-[0_18px_30px_-18px_oklch(0.23_0.028_20/0.5)]', tilts[i])}>
                <div className="relative aspect-square overflow-hidden">
                  <Image src={s.image || '/placeholder.svg'} alt={s.alt} fill sizes="(min-width: 768px) 33vw, 82vw" className="object-cover" />
                </div>
                <p className="mt-3 text-center font-serif text-sm italic text-muted-foreground">
                  {s.event}, {s.place}
                </p>
              </div>
              <blockquote className="mt-6 font-serif text-xl leading-snug text-pretty">
                <p>“{s.quote}”</p>
              </blockquote>
              <figcaption className="mt-3 text-sm font-semibold">— {s.name}</figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </section>
  )
}
