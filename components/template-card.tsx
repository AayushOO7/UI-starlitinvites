import { Art } from '@/components/art'
import { Play } from 'lucide-react'
import { NameText } from '@/components/look'
import { QuickLookButton } from '@/components/quick-look/button'
import { themeStyle } from '@/lib/invitations'
import { prices } from '@/lib/pricing'
import { occasions } from '@/lib/site-data'
import { dateLabel, initialsOf, type Palette, type Template } from '@/lib/templates'
import { cn } from '@/lib/utils'

/** Where "see the live invitation demo" goes: the finished example if there is one, else the design's sample in preview mode. */
export const previewHref = (t: Template) => (t.example ? `/${t.example}?preview=1` : `/ph/create/${t.slug}/preview`)

export const occasionName = (t: Template) => occasions.find((o) => o.slug === t.occasion)?.name ?? t.occasion

/** "Weddings" for a wedding, "Christmas party" for a Christmas party (never "debut · debut"). */
export const kindLabel = (t: Template) => {
  const group = occasionName(t)
  return group.toLowerCase().includes(t.kind.toLowerCase()) ? group : t.kind
}

/**
 * A design's cover: its own animated artwork in a palette, with a little sample card lettered in
 * the design's own style. Used by the gallery, the home page and the detail page.
 */
export function TemplateCover({ template: t, palette, className, badges = true }: { template: Template; palette?: Palette; className?: string; badges?: boolean }) {
  const p = palette ?? t.palettes[0]
  const s = t.sample.fields
  const long = s.name.length > 12
  return (
    <div style={themeStyle(p.theme)} className={cn('@container relative aspect-[4/5] overflow-hidden rounded-[1.25rem] bg-paper text-ink ring-1 ring-ink/10', className)}>
      <Art kind={t.cover} initial={initialsOf(s.name)} className="transition-transform duration-700 group-hover:scale-[1.04]" />
      <div className="absolute inset-x-[12%] bottom-[8%] rounded-lg bg-card/95 px-[6cqw] py-[5cqw] text-center shadow-[0_18px_30px_-18px_rgba(0,0,0,0.55)] ring-1 ring-foil/40 transition-transform duration-500 group-hover:-translate-y-1">
        <p className="truncate text-[clamp(0.45rem,2.8cqw,0.7rem)] font-semibold uppercase tracking-[0.22em] text-primary @max-3xs:hidden">{t.wording.kicker}</p>
        <p
          className={cn(
            'mt-[1.5cqw] leading-[1.12] text-balance',
            t.look.name === 'script'
              ? long ? 'text-[clamp(1.1rem,9cqw,2rem)]' : 'text-[clamp(1.4rem,12cqw,2.6rem)]'
              : long ? 'text-[clamp(0.95rem,7cqw,1.7rem)]' : 'text-[clamp(1.2rem,10cqw,2.2rem)]',
          )}
        >
          <NameText name={s.name} style={t.look.name} />
        </p>
        <p className="mt-[1cqw] truncate text-[clamp(0.5rem,2.6cqw,0.7rem)] uppercase tracking-[0.14em] text-muted-foreground">{dateLabel(s.date).split(' · ')[1]}</p>
      </div>
      {badges && (
        <div className="absolute left-[4cqw] top-[4cqw] flex flex-wrap gap-1.5">
          {t.isNew && <span className="rounded-full bg-paper/95 px-2.5 py-1 text-[clamp(0.6rem,3.2cqw,0.75rem)] font-semibold text-ink shadow-sm">new</span>}
          {t.foil && <span className="rounded-full bg-foil px-2.5 py-1 text-[clamp(0.6rem,3.2cqw,0.75rem)] font-semibold text-ink shadow-sm">foil finish</span>}
        </div>
      )}
    </div>
  )
}

const pieces = ['live', 'image', 'reel', 'print']

/**
 * A design in the gallery, on the home page and in "families also loved". Tapping the picture plays
 * the real invitation right there; the name and the rest open the detail page.
 */
export function TemplateCard({ template: t, className }: { template: Template; className?: string }) {
  return (
    <article className={cn('group relative flex flex-col', className)}>
      <div className="relative">
        <TemplateCover template={t} />
        <QuickLookButton slug={t.slug} label={`See ${t.name} live`} className="absolute inset-0 z-10 rounded-[1.25rem]">
          <span className="absolute inset-x-0 -bottom-4 mx-auto flex h-9 w-fit items-center gap-1.5 whitespace-nowrap rounded-full bg-ink pl-3 pr-4 text-[0.8125rem] font-semibold text-paper shadow-[0_8px_18px_-8px_rgba(0,0,0,0.6)] transition-transform duration-300 group-hover:-translate-y-0.5">
            <Play className="size-3 fill-foil text-foil" aria-hidden="true" /> see it live
          </span>
        </QuickLookButton>
      </div>
      <p className="mt-7 truncate text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground md:text-xs">
        {kindLabel(t)}
      </p>
      <h3 className="mt-0.5 font-serif text-xl italic leading-tight md:text-[1.6rem]" style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}>
        <a href={`/ph/templates/${t.slug}`} className="after:absolute after:inset-0 after:rounded-[1.25rem] hover:text-primary">
          {t.name}
        </a>
      </h3>
      <ul className="mt-2 hidden flex-wrap gap-1 sm:flex" aria-label="Pieces in the complete set">
        {pieces.map((p) => (
          <li key={p} className="rounded-full border border-ink/15 px-2 py-0.5 text-[0.7rem]">
            {p}
          </li>
        ))}
      </ul>
      <p className="mt-2 text-sm">
        complete set <span className="font-serif text-base">₱{prices.complete}</span>
      </p>
    </article>
  )
}
