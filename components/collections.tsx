import { getCatalog } from '@/lib/catalog-server'
import { SectionHeading } from '@/components/section-heading'
import { TemplateCard } from '@/components/template-card'
import { cn } from '@/lib/utils'

// Featured designs on the home page: one per occasion, chosen in the admin ("featured"), each with its
// own animated artwork. "browse all" opens the catalog (/ph/templates).
export async function Collections() {
  const { templates, designTotal } = await getCatalog()
  const featured = templates.filter((t) => t.featured)
  return (
    <section id="collections" aria-labelledby="collections-title" className="py-16 md:py-28">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 md:flex-row md:items-end md:justify-between md:px-8">
        <SectionHeading id="collections-title" eyebrow="featured designs" title={<>made for the way your family <em className="text-primary">celebrates.</em></>}>
          One design for each celebration, with its own words, colours and animated artwork. Every design comes as the complete set.
        </SectionHeading>
        <a href="/ph/templates" className="text-sm font-semibold underline decoration-foil decoration-2 underline-offset-[6px] hover:text-primary">
          browse all {designTotal}
        </a>
      </div>

      <ul className="no-scrollbar mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-5 px-5 pb-4 md:mx-auto md:grid md:max-w-7xl md:grid-cols-2 md:gap-x-6 md:gap-y-12 md:overflow-visible md:px-8 lg:grid-cols-5 lg:gap-x-5">
        {featured.map((t, i) => (
          <li key={t.slug} className={cn('w-[72%] shrink-0 snap-start md:w-auto', i === 4 && 'md:hidden lg:block', i > 4 && 'md:hidden')}>
            <TemplateCard template={t} />
          </li>
        ))}
      </ul>
    </section>
  )
}
