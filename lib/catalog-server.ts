import 'server-only'
import { cache } from 'react'
import { unstable_cache } from 'next/cache'
import { catalogTag, launchCatalog, openShop, type CatalogData } from '@/lib/catalog'
import { phToday } from '@/lib/dates'
import { paletteLibrary, templateList } from '@/lib/templates'

// What the admin has changed, read from the database and kept until something changes there
// (cms/refresh.ts clears it). Without a database the site shows the designs and launch prices from
// the code. If the database is set but not answering we throw: visitors then keep getting the last
// good page, never a wrong price.

const read = unstable_cache(
  async () => {
    const { readCatalog } = await import('@/cms/read-catalog')
    return readCatalog()
  },
  ['catalog'],
  { tags: [catalogTag], revalidate: 3600 },
)

// `pnpm check` without a practice database: every design on sale, so the checks pass in any month.
const fromCode: CatalogData =
  process.env.SEASONS === 'off' ? { ...launchCatalog, designs: Object.fromEntries(templateList.map((t) => [t.slug, { season: null }])) } : launchCatalog

export const getCatalogData = cache(async (): Promise<CatalogData> => (process.env.DATABASE_URL ? read() : fromCode))

/** For server components. In the browser: `useCatalog()`. */
export const getCatalog = cache(async () => openShop(await getCatalogData(), phToday(), paletteLibrary))
