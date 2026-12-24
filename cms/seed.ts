import type { Payload } from 'payload'
import { designDefaults, occasionDefaults, type Season } from '@/lib/catalog'
import { launchPrices } from '@/lib/pricing'
import { occasionGroups } from '@/lib/site-data'
import { templateList, type Occasion } from '@/lib/templates'

const months = (s: Season | null) => (s ? { seasonFrom: String(s.from) as '1', seasonUntil: String(s.until) as '1' } : {})

/**
 * Moves the designs, occasions and prices from the code into the database. Safe to run at every
 * release: it only adds what is missing and never touches what the partner changed.
 */
export async function seed(payload: Payload, { seasons = true } = {}) {
  const added: string[] = []
  const quiet = { overrideAccess: true, context: { quiet: true } }
  const has = async (collection: 'designs' | 'occasions', slug: string) => (await payload.count({ collection, where: { slug: { equals: slug } }, overrideAccess: true })).totalDocs > 0

  for (const o of occasionGroups) {
    if (await has('occasions', o.slug)) continue
    const { season, image: _i, alt: _a, ...s } = occasionDefaults(o)
    await payload.create({ collection: 'occasions', data: { slug: o.slug, ...s, ...months(season) }, ...quiet })
    added.push(`occasion ${o.slug}`)
  }
  for (const t of templateList) {
    if (await has('designs', t.slug)) continue
    const { season, ...s } = designDefaults(t)
    await payload.create({ collection: 'designs', data: { slug: t.slug, occasion: t.occasion as Occasion, ...s, palettes: s.palettes as never, ...(seasons ? months(season) : {}) }, ...quiet })
    added.push(`design ${t.slug}`)
  }
  const prices = await payload.findGlobal({ slug: 'prices', overrideAccess: true })
  if (!prices?.complete) {
    await payload.updateGlobal({ slug: 'prices', data: launchPrices, ...quiet })
    added.push('prices')
  }
  return added
}
