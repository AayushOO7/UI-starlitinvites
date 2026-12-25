import { sql } from '@payloadcms/db-postgres'
import type { Endpoint, Payload, PayloadRequest } from 'payload'
import { changeOptions } from '@/lib/custom'
import { phToday } from '@/lib/dates'
import { cleanDraft, isPhotoUrl, photoName } from '@/lib/draft-clean'
import { hasLiveInvitation, isValidEmail, isValidMobile, normalizeMobile, orderTotal, productName, type ProductKey } from '@/lib/orders'
import type { Prices } from '@/lib/pricing'
import { sampleLeft } from '@/lib/samples'
import { validateDraft } from '@/lib/templates'
import { passed } from './access'
import { approve, checkLink, expireOld, forCustomer, linkOf, orderByLink, placeOrder, randomText, reject, Refusal, sayPaid, startAgain } from './till'
import { address, allowed, forgive } from './tries'

// What the site asks the server, at /api/shop/…: photos, drafts, links, orders and Custom Touch
// requests. Everything is checked again here; the browser's own checks are only there to be kind.

const say = (body: object, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

const on = (method: 'get' | 'post', path: string, work: (req: PayloadRequest) => Promise<object>): Endpoint => ({
  path,
  method,
  handler: async (req) => {
    try {
      return say(await work(req))
    } catch (e) {
      if (e instanceof Refusal) return say({ message: e.message, ...e.more }, e.status)
      req.payload.logger.error(e)
      return say({ message: 'Something went wrong on our side. Please try again.' }, 500)
    }
  },
})

const param = (req: PayloadRequest, name: string) => String(req.routeParams?.[name] ?? '')

async function read(req: PayloadRequest, max = 100_000): Promise<Record<string, unknown>> {
  const raw = (await req.text?.()) ?? ''
  if (raw.length > max) throw new Refusal('That’s too much text.', 413)
  try {
    const body = JSON.parse(raw || '{}') as unknown
    if (body && typeof body === 'object' && !Array.isArray(body)) return body as Record<string, unknown>
  } catch {}
  throw new Refusal('We couldn’t read that.', 400)
}

async function slowDown(req: PayloadRequest, what: string, perHour: number) {
  if (!(await allowed(req.payload, what, address(req.headers), perHour))) throw new Refusal('That’s a lot at once. Please wait a little, then try again.', 429)
}

/** The design as the site shows it now, and its row in the database. */
async function design(req: PayloadRequest, slug: unknown) {
  const { getCatalog } = await import('@/lib/catalog-server')
  const { getTemplate, prices } = await getCatalog()
  const template = typeof slug === 'string' ? getTemplate(slug) : undefined
  const { docs } = template ? await req.payload.find({ collection: 'designs', where: { slug: { equals: template.slug } }, limit: 1, depth: 0, overrideAccess: true }) : { docs: [] }
  if (!template || !docs[0]) throw new Refusal('We don’t have this design.', 400)
  return { template, prices, id: docs[0].id }
}

async function person(body: Record<string, unknown>) {
  const name = String(body.name ?? '').trim().slice(0, 60)
  const mobile = normalizeMobile(String(body.mobile ?? ''))
  if (!name) throw new Refusal('Your name is missing.', 400)
  if (!isValidMobile(mobile)) throw new Refusal('That doesn’t look like a PH mobile number.', 400)
  // eslint-disable-next-line no-control-regex
  const cameFrom = String(body.from ?? '').replace(/[\u0000-\u001f]/g, '').slice(0, 120)
  return { name, mobile, cameFrom }
}

/** The design's slug for an order, for pages that need the design itself. */
export async function designOf(payload: Payload, o: { design: number | { id: number } }) {
  const id = typeof o.design === 'object' ? o.design.id : o.design
  return (await payload.findByID({ collection: 'designs', id, depth: 0, overrideAccess: true })).slug
}

async function theirs(req: PayloadRequest) {
  await expireOld(req.payload)
  const o = await orderByLink(req.payload, param(req, 'link'))
  if (!o) throw new Refusal('We can’t find this order.', 404)
  return o
}
const answer = async (req: PayloadRequest) => {
  const o = await theirs(req)
  return { order: forCustomer(o, await designOf(req.payload, o)) }
}

/** The Monday this week began, Philippine time. */
function weekStart() {
  const today = new Date(`${phToday()}T00:00:00+08:00`)
  const day = new Date(today.getTime() + 8 * 36e5).getUTCDay()
  return new Date(today.getTime() - ((day + 6) % 7) * 864e5).toISOString()
}

/** FR-65: is this week's Custom Touch full? */
export async function customFull(payload: Payload) {
  const [{ perWeek }, { totalDocs }] = await Promise.all([
    payload.findGlobal({ slug: 'custom-touch', overrideAccess: true }),
    payload.count({ collection: 'requests', where: { and: [{ createdAt: { greater_than_equal: weekStart() } }, { status: { not_equals: 'declined' } }] }, overrideAccess: true }),
  ])
  return totalDocs >= (perWeek ?? 6)
}

/** Drafts and photos nobody ordered with are removed after 60 days. At most once an hour. */
async function tidyUp(payload: Payload) {
  if (!(await allowed(payload, 'tidy', 'all', 1))) return
  const old = { createdAt: { less_than: new Date(Date.now() - 60 * 864e5).toISOString() } }
  await payload.delete({ collection: 'photos', where: { and: [old, { inUse: { not_equals: true } }] }, overrideAccess: true })
  await payload.delete({ collection: 'drafts', where: old, overrideAccess: true })
  await payload.db.drizzle.execute(sql`delete from tries where until < now()`)
}

export const shopEndpoints: Endpoint[] = [
  // One photo, already made smaller on the phone. Only real JPEGs; the answer is its private address.
  on('post', '/shop/photos', async (req) => {
    await slowDown(req, 'photos', 300)
    if (Number(req.headers.get('content-length') ?? 0) > 4_000_000) throw new Refusal('This photo is too big. Try another one.', 413)
    const data = Buffer.from((await req.arrayBuffer?.()) ?? new ArrayBuffer(0))
    if (data.length > 4_000_000) throw new Refusal('This photo is too big. Try another one.', 413)
    if (data.length < 100 || !(data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff)) throw new Refusal('We couldn’t read this photo. Try another one.', 400)
    void tidyUp(req.payload).catch((e) => req.payload.logger.error(e))
    const name = `${randomText(26)}.jpg`
    await req.payload.create({ collection: 'photos', data: { inUse: false }, file: { data, mimetype: 'image/jpeg', name, size: data.length }, overrideAccess: true })
    return { src: `/api/photos/file/${name}` }
  }),

  on('post', '/shop/drafts', async (req) => {
    await slowDown(req, 'drafts', 100)
    const body = await read(req)
    const { template } = await design(req, body.design)
    const details = cleanDraft(template, body.draft)
    if (!details) throw new Refusal('We couldn’t read this draft.', 400)
    const key = `d_${randomText(20)}`
    await req.payload.create({ collection: 'drafts', data: { key, design: template.slug, details }, overrideAccess: true })
    return { key }
  }),
  on('get', '/shop/drafts/:key', async (req) => {
    const { docs } = await req.payload.find({ collection: 'drafts', where: { key: { equals: param(req, 'key') } }, limit: 1, depth: 0, pagination: false, overrideAccess: true })
    if (!docs[0]) throw new Refusal('This draft link doesn’t work anymore.', 404)
    return { design: docs[0].design, draft: docs[0].details as object }
  }),

  on('get', '/shop/links', async (req) => {
    await slowDown(req, 'links', 1000)
    return { state: await checkLink(req.payload, String(req.searchParams.get('slug') ?? '').slice(0, 60), req.searchParams.get('mine') ?? undefined) }
  }),

  on('post', '/shop/orders', async (req) => {
    await slowDown(req, 'orders', 60)
    const body = await read(req)
    const { template, prices, id } = await design(req, body.design)
    const who = await person(body)
    const email = String(body.email ?? '').trim().slice(0, 120)
    if (email && !isValidEmail(email)) throw new Refusal('Check the email, or leave it empty.', 400)
    if (body.consent !== true) throw new Refusal('Please agree to the terms to continue.', 400)
    const product = body.product as ProductKey
    if (typeof body.product !== 'string' || !Object.hasOwn(productName, body.product)) throw new Refusal('Pick what you’d like to order.', 400)

    const details = cleanDraft(template, body.draft)
    if (!details) throw new Refusal('We couldn’t read your invitation.', 400)
    if (validateDraft(template, details).length) throw new Refusal('Something on your invitation is still missing. Go back to edit it.', 400, { design: true })
    if (sampleLeft(template, details).length) throw new Refusal('Some words on your invitation are still our samples. Go back to check them.', 400, { design: true })

    // The price is ours, never the browser's. What they saw only tells us if it changed meanwhile.
    const live = hasLiveInvitation(product)
    const rsvpPlus = live && body.rsvpPlus === true
    const total = orderTotal(prices, product, rsvpPlus)
    if (body.seen !== total) throw new Refusal(`The price is ₱${total} now. Please check it, then continue.`, 409, { total })
    const slug = live ? String(body.slug ?? '') : null
    if (slug !== null) {
      const state = await checkLink(req.payload, slug, typeof body.replaces === 'string' ? body.replaces : undefined)
      if (state.kind !== 'available') throw new Refusal('This link is taken. Pick another one.', 409, state.kind === 'taken' ? { slug: state.suggestion } : {})
    }
    const order = await placeOrder(req.payload, {
      design: id, product, rsvpPlus, slug, total, prices: { ...prices } as Prices, customerName: who.name, mobile: who.mobile, email, details, cameFrom: who.cameFrom,
      replaces: typeof body.replaces === 'string' ? body.replaces : undefined,
    })
    return { order: forCustomer(order, template.slug) }
  }),
  on('get', '/shop/orders/:link', answer),
  on('post', '/shop/orders/:link/paid', async (req) => {
    await sayPaid(req.payload, (await theirs(req)).id)
    return answer(req)
  }),
  on('post', '/shop/orders/:link/again', async (req) => {
    await startAgain(req.payload, (await theirs(req)).id)
    return answer(req)
  }),

  // Find my order (FR-39). Five tries an hour for one code and for one number, whoever asks, so a code
  // can't be guessed; the answer never says which of the two was wrong.
  on('post', '/shop/find', async (req) => {
    const body = await read(req, 1000)
    const code = String(body.code ?? '').toUpperCase().slice(0, 12)
    const mobile = normalizeMobile(String(body.mobile ?? '')).slice(0, 12)
    const within = [await allowed(req.payload, 'find-code', code, 5), await allowed(req.payload, 'find-mobile', mobile, 5), await allowed(req.payload, 'find', address(req.headers), 40)]
    if (within.includes(false)) throw new Refusal('Too many tries. Please wait an hour, or message us and we’ll find it.', 429)
    const { docs } = await req.payload.find({ collection: 'orders', where: { and: [{ code: { equals: code } }, { mobile: { equals: mobile } }] }, limit: 1, depth: 0, pagination: false, overrideAccess: true, showHiddenFields: true })
    if (!docs[0]) throw new Refusal('We couldn’t find that order.', 404)
    await Promise.all([forgive(req.payload, 'find-code', code), forgive(req.payload, 'find-mobile', mobile)])
    return { path: `/o/${linkOf(docs[0])}` }
  }),

  on('post', '/shop/requests', async (req) => {
    await slowDown(req, 'requests', 10)
    const body = await read(req)
    const { template, id } = await design(req, body.design)
    const who = await person(body)
    const changes = changeOptions.filter((c) => Array.isArray(body.changes) && body.changes.includes(c.id)).map((c) => c.label)
    const note = String(body.note ?? '').trim().slice(0, 600)
    if (!changes.length && note.length < 10) throw new Refusal('Pick what to change, or tell us in a sentence.', 400)
    const eventDate = String(body.date ?? '')
    if (!/^\d{4}-\d{2}-\d{2}$/.test(eventDate) || eventDate <= phToday()) throw new Refusal('Pick a date in the future.', 400)
    const details = body.draft ? cleanDraft(template, body.draft) : null
    const names = [...new Set((Array.isArray(body.pictures) ? body.pictures : []).filter((p) => typeof p === 'string' && isPhotoUrl(p)).slice(0, 5).map(photoName))]
    const own = Object.values(details?.photos ?? {}).flatMap((p) => (p?.src ? [photoName(p.src)] : []))
    const { docs: photos } = await req.payload.find({ collection: 'photos', where: { filename: { in: [...names, ...own] } }, pagination: false, depth: 0, overrideAccess: true })
    await Promise.all(photos.map((p) => req.payload.update({ collection: 'photos', id: p.id, data: { inUse: true }, overrideAccess: true })))
    const code = `CT-${randomText(5).toUpperCase()}`
    await req.payload.create({
      collection: 'requests',
      data: { code, status: 'new', design: id, details, changes: changes.join(', '), note, eventDate, pictures: photos.filter((p) => names.includes(p.filename!)).map((p) => p.id), customerName: who.name, mobile: who.mobile, cameFrom: who.cameFrom },
      overrideAccess: true,
      context: { who: 'the customer' },
    })
    return { code }
  }),
]

const asStaff = (work: (req: PayloadRequest, id: number, body: Record<string, unknown>) => Promise<object>) => async (req: PayloadRequest) => {
  if (!(await passed(req))) throw new Refusal('Please sign in again.', 403)
  const id = Number(param(req, 'id'))
  if (!Number.isInteger(id)) throw new Refusal('We can’t find this order.', 404)
  return work(req, id, await read(req))
}

/** The partner's two buttons (cms/admin/desk.tsx). */
export const deskEndpoints: Endpoint[] = [
  on('post', '/desk/:id/confirm', asStaff((req, id, body) => approve(req.payload, req, id, body))),
  on('post', '/desk/:id/reject', asStaff((req, id, body) => reject(req.payload, req, id, body))),
]
