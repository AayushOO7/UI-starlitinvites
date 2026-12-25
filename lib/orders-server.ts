import 'server-only'
import { cache } from 'react'
import { withoutPhotos } from '@/lib/draft-clean'
import type { RealOrder } from '@/lib/orders'
import type { Draft } from '@/lib/templates'

/** The order behind a private link, for the pages that show it. `null`: there is no such order. */
export const getOrder = cache(async (link: string): Promise<RealOrder | null> => {
  const [{ default: config }, { getPayload }, { customerView, expireOld, orderByLink }, { designOf, lookOf }] = await Promise.all([import('@payload-config'), import('payload'), import('@/cms/till'), import('@/cms/shop-api')])
  const payload = await getPayload({ config })
  await expireOld(payload)
  const o = await orderByLink(payload, link)
  if (!o) return null
  const template = await lookOf(payload, o)
  const draft = o.details as unknown as Draft
  return { order: await customerView(payload, o, await designOf(payload, o)), draft: o.photosGone ? withoutPhotos(template, draft) : draft, template }
})

/** Does this server keep real orders? */
export const takesOrders = () => !!process.env.DATABASE_URL

export async function customIsFull() {
  if (!takesOrders()) return false
  const [{ default: config }, { getPayload }, { customFull }] = await Promise.all([import('@payload-config'), import('payload'), import('@/cms/shop-api')])
  return customFull(await getPayload({ config }))
}
