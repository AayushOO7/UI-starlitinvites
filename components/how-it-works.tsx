import { SectionHeading } from '@/components/section-heading'
import { EnvelopeReveal } from '@/components/envelope-reveal'
import { steps } from '@/lib/site-data'

export function HowItWorks({ chooseAside }: { chooseAside?: string } = {}) {
  return (
    <section id="how" aria-labelledby="how-title" className="bg-kraft/60 py-16 md:py-24">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 md:px-8 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-20">
        <div>
          <SectionHeading id="how-title" eyebrow="how it works" title="four steps. one cup of kape." />
          <ol className="mt-10 flex flex-col">
            {steps.map((s, i) => (
              <li key={s.title} className="relative flex gap-5 pb-8 last:pb-0">
                {i < steps.length - 1 && (
                  <span
                    className="absolute bottom-0 left-[1.4rem] top-14 w-px border-l-2 border-dotted border-ink/25"
                    aria-hidden="true"
                  />
                )}
                <span
                  className="flex size-12 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-paper font-serif text-xl italic"
                  aria-hidden="true"
                >
                  {i + 1}
                </span>
                <div className="pt-1">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <h3 className="font-serif text-2xl leading-tight">{s.title}</h3>
                    <span className="rounded-full bg-paper px-2.5 py-0.5 text-xs font-semibold text-primary">
                      {i === 0 && chooseAside ? chooseAside : s.aside}
                    </span>
                  </div>
                  <p className="mt-1.5 max-w-md leading-relaxed text-muted-foreground">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <EnvelopeReveal />
      </div>
    </section>
  )
}
