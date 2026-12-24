import config from '@payload-config'
import { getPayload } from 'payload'
import { changesOnly, designDefaults, occasionDefaults, type CatalogData, type DesignSettings, type OccasionSettings, type Season } from '@/lib/catalog'
import { launchPrices, priceProblem, type PriceKey, type Prices } from '@/lib/pricing'
import { occasionGroups } from '@/lib/site-data'
import { templates } from '@/lib/templates'
import type { Design, Occasion } from './types'

const season = (d: { seasonFrom?: string | null; seasonUntil?: string | null }): Season | null =>
  d.seasonFrom && d.seasonUntil ? { from: Number(d.seasonFrom), until: Number(d.seasonUntil) } : null

export function toDesign(d: Design): Partial<DesignSettings> {
  const t = templates[d.slug]
  const heading = d.wording.listsHeading
  const now: DesignSettings = {
    name: d.name, kind: d.kind, mood: d.mood, description: d.description,
    styles: d.styles as DesignSettings['styles'],
    isNew: !!d.isNew, foil: !!d.foil, featured: !!d.featured, visible: !!d.visible,
    season: season(d), order: d.order, palettes: d.palettes as string[],
    lists: (d.lists ?? []).map(({ key, label, hint }) => ({ key, label, hint })),
    wording: {
      title: d.wording.title, cardLine: d.wording.cardLine, pastLine: d.wording.pastLine, kicker: d.wording.kicker, galleryEyebrow: d.wording.galleryEyebrow,
      ...(heading?.eyebrow && heading.title ? { listsHeading: { eyebrow: heading.eyebrow, title: heading.title } } : t.wording.listsHeading && { listsHeading: t.wording.listsHeading }),
    },
  }
  return changesOnly(designDefaults(t), now)
}

/** Without the domain: the site only resizes pictures of its own. */
const ownPath = (url: string) => (/^https?:/.test(url) ? new URL(url).pathname : url)

export function toOccasion(o: Occasion): Partial<OccasionSettings> {
  const base = occasionDefaults(occasionGroups.find((x) => x.slug === o.slug)!)
  const picture = typeof o.picture === 'object' && o.picture?.url ? { image: ownPath(o.picture.url), alt: o.picture.alt } : { image: base.image, alt: base.alt }
  return changesOnly(base, { name: o.name, local: o.local, note: o.note, types: o.types, visible: !!o.visible, season: season(o), order: o.order, ...picture })
}

export async function readCatalog(): Promise<CatalogData> {
  const payload = await getPayload({ config })
  const [designs, occasions, list] = await Promise.all([
    payload.find({ collection: 'designs', pagination: false, depth: 0, overrideAccess: true }),
    payload.find({ collection: 'occasions', pagination: false, depth: 1, overrideAccess: true }),
    payload.findGlobal({ slug: 'prices', depth: 0, overrideAccess: true }),
  ])
  const prices = Object.fromEntries((Object.keys(launchPrices) as PriceKey[]).map((k) => [k, list[k]])) as Prices
  const problem = priceProblem(prices)
  // better no new page than a page with a price that makes no sense
  if (problem) throw new Error(`The price list isn't usable (${problem.key}: ${problem.message}). Run "pnpm db:setup".`)
  return {
    prices,
    designs: Object.fromEntries(designs.docs.filter((d) => templates[d.slug]).map((d) => [d.slug, toDesign(d)])),
    occasions: Object.fromEntries(occasions.docs.filter((o) => occasionGroups.some((g) => g.slug === o.slug)).map((o) => [o.slug, toOccasion(o)])),
  }
}
