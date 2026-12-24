import { Plus } from 'lucide-react'
import { getCatalog } from '@/lib/catalog-server'
import { SectionHeading } from '@/components/section-heading'
import { faqs } from '@/lib/site-data'

export async function Faq() {
  const { prices } = await getCatalog()
  return (
    <section id="faq" aria-labelledby="faq-title" className="border-t border-ink/10 py-16 md:py-24">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 md:px-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
        <SectionHeading id="faq-title" eyebrow="good to know" title="questions, answered.">
          Still curious? Message us on Messenger. A real person replies, promise.
        </SectionHeading>
        <div className="border-t border-ink/15">
          {faqs(prices).map((f) => (
            <details key={f.q} className="group border-b border-ink/15">
              <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-4 font-serif text-xl leading-snug [&::-webkit-details-marker]:hidden">
                {f.q}
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-ink/20 transition-transform group-open:rotate-45 group-open:bg-primary group-open:text-primary-foreground group-open:border-primary">
                  <Plus className="size-4" aria-hidden="true" />
                </span>
              </summary>
              <p className="max-w-xl pb-5 leading-relaxed text-muted-foreground">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
