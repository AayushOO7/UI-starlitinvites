import { launchPrices, saving, separately, type Prices } from '@/lib/pricing'
import { designCount, occasionGroups, quickOccasions, type Occasion } from '@/lib/site-data'
import { templateList as written, type Occasion as OccasionSlug, type StyleTag, type Template } from '@/lib/templates'

// The catalog: what the shop sells right now. The designs themselves (artwork, movement, opening)
// are code in lib/templates.ts; the prices, words, order and visibility on top of them come from
// the admin (cms/). Only what was changed there travels to the page, so guests' phones stay fast.
//
// `shop.templates` holds what customers may pick. `shop.getTemplate()` also finds hidden designs,
// because orders already made with one must keep working.

/** The site's memory of the shop; cleared when the admin changes something. */
export const catalogTag = 'catalog'

/** Whole months, 1–12. Sept to Dec is { from: 9, until: 12 }; Nov to Feb is { from: 11, until: 2 }. */
export type Season = { from: number; until: number }

export type DesignSettings = {
  name: string
  kind: string
  mood: string
  description: string
  styles: StyleTag[]
  isNew: boolean
  foil: boolean
  featured: boolean
  visible: boolean
  season: Season | null
  order: number
  /** Ids from the palette library, the first one is the design's cover. */
  palettes: string[]
  /** In the design's own order; a list can be renamed, not added. */
  lists: { key: string; label: string; hint: string }[]
  wording: Template['wording']
}

export type OccasionSettings = {
  name: string
  local: string
  note: string
  types: string[]
  visible: boolean
  season: Season | null
  order: number
  image: string
  alt: string
}

export type CatalogData = {
  prices: Prices
  designs: Record<string, Partial<DesignSettings>>
  occasions: Record<string, Partial<OccasionSettings>>
}

/** Christmas designs show from September (docs/plan.md §3.9). */
const seasons: Record<string, Season> = { 'parol-nights': { from: 9, until: 12 } }

export const designDefaults = (t: Template): DesignSettings => ({
  name: t.name,
  kind: t.kind,
  mood: t.mood,
  description: t.description,
  styles: t.styles,
  isNew: !!t.isNew,
  foil: !!t.foil,
  featured: !!t.featured,
  visible: true,
  season: seasons[t.slug] ?? null,
  order: (written.findIndex((x) => x.slug === t.slug) + 1) * 10,
  palettes: t.palettes.map((p) => p.id),
  lists: t.lists.map(({ key, label, hint }) => ({ key, label, hint })),
  wording: t.wording,
})

export const occasionDefaults = (o: (typeof occasionGroups)[number]): OccasionSettings => ({
  name: o.name,
  local: o.local,
  note: o.note,
  types: o.types,
  visible: true,
  season: null,
  order: (occasionGroups.findIndex((x) => x.slug === o.slug) + 1) * 10,
  image: o.image,
  alt: o.alt,
})

/** The shop as written in the code: used when there is no database (a quick look at the site, tests). */
export const launchCatalog: CatalogData = { prices: launchPrices, designs: {}, occasions: {} }

/** Only what differs from the code, so an untouched design adds nothing to the page. */
export function changesOnly<T extends object>(base: T, now: T): Partial<T> {
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
  return Object.fromEntries(Object.entries(now).filter(([k, v]) => !same(v, base[k as keyof T]))) as Partial<T>
}

export function inSeason(season: Season | null | undefined, today: string) {
  if (!season) return true
  const month = Number(today.slice(5, 7))
  return season.from <= season.until ? month >= season.from && month <= season.until : month >= season.from || month <= season.until
}

function dress(t: Template, s: DesignSettings, library: Map<string, Template['palettes'][number]>): Template {
  const chosen = s.palettes.map((id) => library.get(id)).filter((p) => !!p)
  const palettes = chosen.length ? chosen : t.palettes
  return {
    ...t,
    name: s.name,
    kind: s.kind,
    mood: s.mood,
    description: s.description,
    styles: s.styles,
    isNew: s.isNew,
    foil: s.foil,
    featured: s.featured,
    wording: s.wording,
    palettes,
    lists: t.lists.map((l) => ({ ...l, ...s.lists.find((x) => x.key === l.key) })),
    sample: { ...t.sample, palette: palettes.some((p) => p.id === t.sample.palette) ? t.sample.palette : palettes[0].id },
  }
}

export type Shop = ReturnType<typeof openShop>

export function openShop(data: CatalogData, today: string, library: Template['palettes']) {
  const byId = new Map(library.map((p) => [p.id, p]))
  const groups = occasionGroups
    .map((o) => ({ o, s: { ...occasionDefaults(o), ...data.occasions[o.slug] } }))
    .sort((a, b) => a.s.order - b.s.order)
  const openGroups = new Set(groups.filter(({ s }) => s.visible && inSeason(s.season, today)).map(({ o }) => o.slug))

  const designs = written.map((t) => {
    const s: DesignSettings = { ...designDefaults(t), ...data.designs[t.slug] }
    return { t: dress(t, s, byId), order: s.order, shown: s.visible && inSeason(s.season, today) && openGroups.has(t.occasion) }
  })
  const every: Record<string, Template> = Object.fromEntries(designs.map(({ t }) => [t.slug, t]))
  const templates = designs.filter((d) => d.shown).sort((a, b) => a.order - b.order).map((d) => d.t)
  const templatesFor = (occasion: OccasionSlug | string) => templates.filter((t) => t.occasion === occasion)

  const allOccasions: Occasion[] = groups.map(({ o, s }) => ({
    slug: o.slug, name: s.name, local: s.local, note: s.note, types: s.types, image: s.image, alt: s.alt, designs: templatesFor(o.slug).length,
  }))
  const occasions = allOccasions.filter((o) => openGroups.has(o.slug))
  const shows = (slug: string) => templates.some((t) => t.slug === slug)
  const occasionName = (t: Pick<Template, 'occasion'>) => allOccasions.find((o) => o.slug === t.occasion)?.name ?? t.occasion

  return {
    prices: data.prices,
    separately: separately(data.prices),
    saving: saving(data.prices),
    templates,
    templatesFor,
    /** Any design by its slug, hidden ones too. Use `shows()` to know if customers may pick it. */
    getTemplate: (slug: string): Template | undefined => every[slug.toLowerCase()],
    shows,
    occasions,
    quickOccasions: quickOccasions.filter((q) => openGroups.has(q.group) && (!('design' in q) || shows(q.design))),
    totalDesigns: templates.length,
    designTotal: designCount(templates.length),
    occasionName,
    /** "Weddings" for a wedding, "Christmas party" for a Christmas party (never "debut · debut"). */
    kindLabel: (t: Template) => {
      const group = occasionName(t)
      return group.toLowerCase().includes(t.kind.toLowerCase()) ? group : t.kind
    },
  }
}
