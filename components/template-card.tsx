import { ArrowRight, Eye } from 'lucide-react'
import { Art } from '@/components/art'
import { Sparkle } from '@/components/motifs'
import { themeStyle } from '@/lib/invitations'
import { prices } from '@/lib/pricing'
import { dateLabel, initialsOf, type Template } from '@/lib/templates'
import { cn } from '@/lib/utils'

const openerLabel: Record<Template['opener'], string> = {
  doors: 'capiz doors opening',
  letter: 'wax-seal letter opening',
  envelope: 'envelope opening',
}

/** Where "preview" goes: the finished example if there is one, else the design's sample in preview mode. */
export const previewHref = (t: Template) => (t.example ? `/${t.example}?preview=1` : `/ph/create/${t.slug}/preview`)

/**
 * A design in the catalog (B7) and on the home page. The cover is the template's own animated
 * artwork in its default palette, with a little sample card on top, so every card shows the real
 * look instead of a stock photo. Two clear actions: personalize (the editor) and preview.
 */
export function TemplateCard({ template: t, className, sizes = 'md' }: { template: Template; className?: string; sizes?: 'md' | 'sm' }) {
  const palette = t.palettes[0]
  const s = t.sample.fields
  return (
    <article className={cn('group relative flex flex-col', className)}>
      <div
        style={themeStyle(palette.theme)}
        className="@container relative aspect-[4/5] overflow-hidden rounded-[1.25rem] bg-paper text-ink ring-1 ring-ink/10"
      >
        <Art kind={t.cover} initial={initialsOf(s.name)} className="transition-transform duration-700 group-hover:scale-[1.03]" />
        <div className="absolute inset-x-[14%] bottom-[9%] rounded-lg bg-card/95 px-[6cqw] py-[5cqw] text-center shadow-[0_18px_30px_-18px_rgba(0,0,0,0.55)] ring-1 ring-foil/40 backdrop-blur-sm transition-transform duration-500 group-hover:-translate-y-1">
          <p className="text-[clamp(0.5rem,2.6cqw,0.7rem)] font-semibold uppercase tracking-[0.25em] text-primary">{t.wording.kicker}</p>
          <p className={cn('mt-[1.5cqw] font-script leading-[1.15] text-balance', s.name.length > 12 ? 'text-[clamp(1.3rem,8cqw,2rem)]' : 'text-[clamp(1.6rem,11cqw,2.6rem)]')}>{s.name}</p>
          <p className="mt-[1cqw] text-[clamp(0.5rem,2.6cqw,0.7rem)] uppercase tracking-[0.18em] text-muted-foreground">{dateLabel(s.date)}</p>
        </div>
        <span className="absolute left-3 top-3 rounded-full bg-paper/95 px-2.5 py-1 text-xs font-semibold text-ink shadow-sm">{t.kind}</span>
      </div>

      <div className="mt-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-serif text-[1.6rem] italic leading-tight" style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}>
            <a href={`/ph/create/${t.slug}`} className="after:absolute after:inset-0 after:rounded-[1.25rem] hover:text-primary">
              {t.name}
            </a>
          </h3>
          <p className="mt-0.5 text-sm text-muted-foreground">{t.mood}</p>
        </div>
        <span className="mt-1.5 flex shrink-0 gap-1" aria-label={`${t.palettes.length} colour palettes`}>
          {t.palettes.map((p) => (
            <span key={p.id} className="size-3.5 rounded-full ring-1 ring-ink/15" style={{ background: p.swatches[0] }} />
          ))}
        </span>
      </div>

      {sizes === 'md' && (
        <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <Sparkle className="size-2.5 text-foil" /> {openerLabel[t.opener]}
          {t.reveal === 'scratch' && ' · scratch-to-reveal date'}
        </p>
      )}

      {sizes === 'sm' ? (
        <p className="mt-3 text-sm">
          complete set <span className="font-serif text-base">₱{prices.complete}</span>
          <span className="ml-2 whitespace-nowrap font-semibold text-primary">· personalize →</span>
        </p>
      ) : (
      <>
      <div className="relative z-10 mt-4 flex items-center gap-2">
        <a
          href={`/ph/create/${t.slug}`}
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-ink px-4 text-sm font-semibold text-paper transition-colors hover:bg-primary"
        >
          personalize <ArrowRight className="size-4" aria-hidden="true" />
        </a>
        <a
          href={previewHref(t)}
          className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-ink/20 px-4 text-sm font-semibold transition-colors hover:border-ink"
          aria-label={`Preview ${t.name}`}
        >
          <Eye className="size-4" aria-hidden="true" /> preview
        </a>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        complete set <span className="font-serif text-sm text-ink">₱{prices.complete}</span> · Live Invitation, image, reel & print
      </p>
      </>
      )}
    </article>
  )
}
