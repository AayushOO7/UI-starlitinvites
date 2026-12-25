import { randomInt, timingSafeEqual } from 'node:crypto'
import { sql } from '@payloadcms/db-postgres'
import { createLocalReq, type Payload, type PayloadRequest } from 'payload'
import { getInvitation } from '@/lib/invitations'
import { expiryHours, hasLiveInvitation, siteHost, slugProblem, type Order as ShopOrder, type OrderStatus, type ProductKey, type SlugState } from '@/lib/orders'
import { photoName } from '@/lib/draft-clean'
import type { Prices } from '@/lib/pricing'
import type { Draft } from '@/lib/templates'
import type { Order } from './types'

// The till: the only place where an order is made or moves on (docs/functional-requirements.md §7).
// Every step locks the order first, so two taps or two people at once can't do something twice, and
// writes its line in the change log in the same transaction.

/** A refusal with words for the person on the other side. */
export class Refusal extends Error {
  constructor(message: string, public status = 409, public more: Record<string, unknown> = {}) {
    super(message)
  }
}

const letters = 'abcdefghjkmnpqrstuvwxyz23456789' // no 0/o, 1/i/l: codes are read out and typed over
export const randomText = (length: number) => Array.from({ length }, () => letters[randomInt(letters.length)]).join('')
const inHours = (h: number) => new Date(Date.now() + h * 36e5).toISOString()
const now = () => new Date().toISOString()

type Db = Payload['db']['drizzle']
type Till = { req: PayloadRequest; db: Db }

/** Everything in `work` happens, or nothing does. */
async function together<T>(payload: Payload, who: string | PayloadRequest, work: (till: Till) => Promise<T>): Promise<T> {
  const staff = typeof who === 'string' ? null : who.user
  const req = await createLocalReq({ context: { who: typeof who === 'string' ? who : undefined }, ...(staff && { user: staff }) }, payload)
  const id = await payload.db.beginTransaction()
  if (!id) throw new Error('The database can’t do transactions.')
  req.transactionID = id
  try {
    const result = await work({ req, db: payload.db.sessions![String(id)].db as unknown as Db })
    await payload.db.commitTransaction(id)
    return result
  } catch (e) {
    await payload.db.rollbackTransaction(id)
    throw e
  }
}

async function lock({ req, db }: Till, id: number): Promise<Order> {
  await db.execute(sql`select id from orders where id = ${id} for update`)
  return req.payload.findByID({ collection: 'orders', id, depth: 0, req, overrideAccess: true })
}

const change = ({ req }: Till, id: number, data: Partial<Order>) => req.payload.update({ collection: 'orders', id, data, depth: 0, req, overrideAccess: true })

/* ─── invitation links ─────────────────────────────────────────────────── */

async function isFree(db: Db, slug: string, mine?: number) {
  if (getInvitation(slug)) return false
  const { rows } = await db.execute(sql`select order_id from invitations where slug = ${slug}`)
  return !rows.length || rows[0].order_id === mine
}

async function freeSuffix(db: Db, slug: string) {
  for (;;) {
    const next = `${slug.slice(0, 37).replace(/-$/, '')}-${randomText(2)}`
    if (await isFree(db, next)) return next
  }
}

export async function checkLink(payload: Payload, slug: string, mineLink?: string): Promise<Exclude<SlugState, { kind: 'checking' }>> {
  const problem = slugProblem(slug)
  if (problem) return problem
  await expireOld(payload)
  const mine = mineLink ? await orderByLink(payload, mineLink) : null
  const db = payload.db.drizzle
  return (await isFree(db, slug, mine && replaceable(mine) ? mine.id : undefined)) ? { kind: 'available' } : { kind: 'taken', suggestion: await freeSuffix(db, slug) }
}

/** Keeps the link for this order. `false` when somebody else has it, even if they took it this very second. */
async function reserve({ db }: Till, order: number, slug: string, details: unknown) {
  if (getInvitation(slug)) return false
  await db.execute(sql`delete from invitations where order_id = ${order} and slug <> ${slug} and published = false`)
  const { rows } = await db.execute(sql`
    insert into invitations (slug, order_id, details, published, rsvp_open, updated_at, created_at)
    values (${slug}, ${order}, ${JSON.stringify(details)}::jsonb, false, true, now(), now())
    on conflict (slug) do update set details = excluded.details, updated_at = now() where invitations.order_id = ${order}
    returning id`)
  return rows.length > 0
}

/** An expired order comes back to life: its link may be gone by now, so it gets the nearest free one. */
async function reserveAgain(till: Till, o: Order) {
  if (!o.slug || !hasLiveInvitation(o.product)) return o.slug
  if (await reserve(till, o.id, o.slug, o.details)) return o.slug
  for (;;) {
    const slug = await freeSuffix(till.db, o.slug)
    if (await reserve(till, o.id, slug, o.details)) return slug
  }
}

/* ─── photos ───────────────────────────────────────────────────────────── */

const photoNames = (details: unknown) => Object.values((details as Draft).photos ?? {}).flatMap((p) => (p?.src ? [photoName(p.src)] : []))

async function usePhotos({ db }: Till, names: string[]) {
  if (!names.length) return
  const list = sql.join(names.map((n) => sql`${n}`), sql`, `)
  const { rows } = await db.execute(sql`update photos set in_use = true where filename in (${list}) returning id`)
  if (rows.length < new Set(names).size) throw new Refusal('One of your photos didn’t arrive. Please add it again.', 400)
}
/** An order lets go of its photos. One that another order or a Custom Touch request also has, stays. */
async function releasePhotos({ db }: Till, order: number, names: string[]) {
  if (!names.length) return
  const list = sql.join(names.map((n) => sql`${n}`), sql`, `)
  await db.execute(sql`
    update photos p set in_use = false where p.filename in (${list})
    and not exists (select 1 from orders o where o.id <> ${order} and o.status <> 'expired' and strpos(o.details::text, p.filename) > 0)
    and not exists (select 1 from requests r where strpos(r.details::text, p.filename) > 0)
    and not exists (select 1 from requests_rels l where l.photos_id = p.id)`)
}

/* ─── making and finding an order ──────────────────────────────────────── */

export type NewOrder = {
  design: number
  product: ProductKey
  rsvpPlus: boolean
  slug: string | null
  total: number
  prices: Prices
  customerName: string
  mobile: string
  email: string
  details: Draft
  cameFrom: string
  /** The private link of the order this device made before with the same design. */
  replaces?: string
}

/** Going back to change something and coming on again keeps the same order, as long as nothing was paid. */
const replaceable = (o: Order) => ['pending_payment', 'expired', 'rejected'].includes(o.status) && !o.received

export async function placeOrder(payload: Payload, n: NewOrder) {
  await expireOld(payload)
  const before = n.replaces ? await orderByLink(payload, n.replaces) : null
  const id = await together(payload, 'the customer', async (till) => {
    const { req, db } = till
    const { replaces: _, cameFrom, ...data } = { ...n, slug: n.slug ?? null, status: 'pending_payment' as const, received: 0, expiresAt: inHours(expiryHours), consentAt: now(), paidTapAt: null, rejectReason: null }
    let order = before && (await lock(till, before.id))
    if (order && replaceable(order)) {
      await releasePhotos(till, order.id, photoNames(order.details))
      order = await change(till, order.id, data as never)
    } else {
      let code: string
      do code = `INV-${randomText(4).toUpperCase()}`
      while (code === 'INV-7K3Q' || (await db.execute(sql`select 1 from orders where code = ${code}`)).rows.length)
      order = (await req.payload.create({ collection: 'orders', data: { ...data, cameFrom, code, token: randomText(16) } as never, depth: 0, req, overrideAccess: true })) as Order
    }
    await usePhotos(till, photoNames(n.details))
    if (n.slug) {
      if (!(await reserve(till, order.id, n.slug, n.details))) throw new Refusal('Someone just took that link. Pick another one.', 409, { slug: await freeSuffix(db, n.slug) })
    } else await db.execute(sql`delete from invitations where order_id = ${order.id} and published = false`)
    return order.id
  })
  return payload.findByID({ collection: 'orders', id, depth: 0, overrideAccess: true, showHiddenFields: true })
}

/** The private link "<4 letters>-<16 letters>": the first part finds the order, the second is the key. */
export async function orderByLink(payload: Payload, link: string): Promise<Order | null> {
  const m = /^([a-z0-9]{4})-([a-z0-9]{16})$/.exec(link)
  if (!m) return null
  const { docs } = await payload.find({ collection: 'orders', where: { code: { equals: `INV-${m[1].toUpperCase()}` } }, limit: 1, depth: 0, pagination: false, overrideAccess: true, showHiddenFields: true })
  const o = docs[0]
  return o && timingSafeEqual(Buffer.from(o.token), Buffer.from(m[2])) ? o : null
}

export const linkOf = (o: Pick<Order, 'code' | 'token'>) => `${o.code.slice(4).toLowerCase()}-${o.token}`

const statusFor: Record<Order['status'], OrderStatus> = {
  pending_payment: 'awaiting-payment', awaiting_verification: 'awaiting-verification', rejected: 'rejected', expired: 'expired',
  paid: 'rendering', rendering: 'rendering', render_failed: 'rendering', delivered: 'delivered', refunded: 'expired',
}

/** What the customer's own page may know. Never the mobile number: people share this link with family. */
export function forCustomer(o: Order, design: string): ShopOrder {
  return {
    code: o.code, id: o.code.slice(4).toLowerCase(), token: o.token, template: design, product: o.product, rsvpPlus: !!o.rsvpPlus, slug: o.slug ?? null,
    name: o.customerName, mobile: '', email: '', total: o.total, prices: o.prices as Prices, createdAt: o.createdAt, status: statusFor[o.status],
    paidTapAt: o.paidTapAt ?? undefined, deliveredAt: o.deliveredAt ?? undefined, fixesUsed: o.fixesUsed ?? 0, expiresAt: o.expiresAt,
    ...(o.status === 'rejected' && { reject: { reason: o.rejectReason ?? '', ...(o.received && { received: o.received }) } }),
    // an earlier part payment still counts once they pay the rest
    ...(o.status !== 'rejected' && o.received > 0 && o.received < o.total && { reject: { reason: '', received: o.received } }),
    origin: process.env.SITE_URL || `https://${siteHost}`,
  }
}

/* ─── the customer's steps ─────────────────────────────────────────────── */

/** "I've paid". Also for an order that ran out while the page was open: the money may be on its way. */
export const sayPaid = (payload: Payload, id: number) =>
  together(payload, 'the customer', async (till) => {
    const o = await lock(till, id)
    if (!['pending_payment', 'rejected', 'expired'].includes(o.status)) return
    const slug = o.status === 'expired' ? await reserveAgain(till, o) : o.slug
    await change(till, id, { status: 'awaiting_verification', slug, paidTapAt: now(), expiresAt: null, rejectReason: null })
    await till.req.payload.create({ collection: 'payments', data: { order: id, status: 'to check', due: o.total - o.received }, req: till.req, overrideAccess: true })
  })

export const startAgain = (payload: Payload, id: number) =>
  together(payload, 'the customer', async (till) => {
    const o = await lock(till, id)
    if (o.status !== 'expired') return
    await change(till, id, { status: 'pending_payment', slug: await reserveAgain(till, o), expiresAt: inHours(expiryHours) })
    await usePhotos(till, photoNames(o.details)).catch(() => {}) // very old photos may be gone; the design's artwork shows instead
  })

let lastLook = 0
/** FR-28: orders nobody paid stop after 24 hours, and their link is free again. Runs whenever it matters. */
export async function expireOld(payload: Payload, atMostEvery = 0) {
  if (Date.now() - lastLook < atMostEvery) return
  lastLook = Date.now()
  const { rows } = await payload.db.drizzle.execute(sql`select id from orders where status in ('pending_payment', 'rejected') and received = 0 and expires_at < now() limit 200`)
  for (const { id } of rows as { id: number }[]) {
    await together(payload, 'the system', async (till) => {
      const o = await lock(till, id)
      if (!['pending_payment', 'rejected'].includes(o.status) || o.received || !o.expiresAt || new Date(o.expiresAt) > new Date()) return
      await change(till, id, { status: 'expired' })
      await till.db.execute(sql`delete from invitations where order_id = ${id} and published = false`)
      await releasePhotos(till, id, photoNames(o.details))
    })
  }
}

/* ─── the partner's steps ──────────────────────────────────────────────── */

const paidStates: Order['status'][] = ['paid', 'rendering', 'render_failed', 'delivered', 'refunded']

/** "1234 567 890123" → "1234567890123" */
export function tidyReference(raw: unknown) {
  const ref = String(raw ?? '').replace(/[\s.-]/g, '').toUpperCase()
  if (!/^(?=.*\d)[A-Z0-9]{8,25}$/.test(ref)) throw new Refusal('Copy the reference number from GCash. It has 13 digits.', 400, { field: 'reference' })
  return ref
}
function tidyAmount(raw: unknown) {
  const n = Math.round(Number(String(raw ?? '').replace(/[₱,\s]/g, '')) * 100) / 100
  if (!Number.isFinite(n) || n <= 0 || n > 999_999) throw new Refusal('Type the amount that arrived in GCash.', 400, { field: 'received' })
  return n
}

/** Writes the money down: on the payment the customer told us about, else on a new line. */
async function writeDown({ req, db }: Till, o: Order, data: { status: 'confirmed' | 'too little' | 'not found' | 'other problem'; reference?: string; received?: number }) {
  if (data.reference) {
    const { rows } = await db.execute(sql`select o.code from payments p join orders o on o.id = p.order_id where p.reference = ${data.reference}`)
    if (rows.length) throw new Refusal(`This reference number was already used for ${String(rows[0].code)}. Every payment has its own.`, 409, { field: 'reference' })
  }
  const by = req.user as unknown as { name?: string; email?: string } | null
  const line = { ...data, checkedAt: now(), checkedBy: by?.name || by?.email || 'the system' }
  const { docs } = await req.payload.find({ collection: 'payments', where: { and: [{ order: { equals: o.id } }, { status: { equals: 'to check' } }] }, limit: 1, depth: 0, req, overrideAccess: true })
  if (docs[0]) await req.payload.update({ collection: 'payments', id: docs[0].id, data: line, req, overrideAccess: true })
  else await req.payload.create({ collection: 'payments', data: { order: o.id, due: o.total - o.received, ...line }, req, overrideAccess: true })
}

/** The unique column in the database has the last word when two people type the same number at once. */
const sameSecond = (e: unknown): never => {
  if (e instanceof Refusal) throw e
  if (/reference|unique|duplicate/i.test(`${(e as Error).message} ${JSON.stringify((e as { data?: unknown }).data ?? '')}`)) throw new Refusal('This reference number was already used.', 409, { field: 'reference' })
  throw e
}

export const approve = (payload: Payload, by: PayloadRequest, id: number, body: { reference?: unknown; received?: unknown; more?: unknown }) =>
  together(payload, by, async (till) => {
    const o = await lock(till, id)
    if (paidStates.includes(o.status)) return { already: true }
    const reference = tidyReference(body.reference)
    const received = tidyAmount(body.received)
    const due = o.total - o.received
    if (received < due) throw new Refusal(`₱${received} is ₱${due - received} too little. Choose “something’s wrong”, then “not enough arrived”.`, 409, { field: 'received', short: true })
    if (received > due && body.more !== true) throw new Refusal(`That’s ₱${received - due} more than the order. If it’s right, confirm it and send ₱${received - due} back in GCash.`, 409, { field: 'received', over: received - due })
    await writeDown(till, o, { status: 'confirmed', reference, received })
    // An order can be paid after it ran out (the money came without a tap): its link may be gone.
    const slug = o.status === 'expired' ? await reserveAgain(till, o) : o.slug
    if (o.status === 'expired') await usePhotos(till, photoNames(o.details)).catch(() => {})
    await change(till, id, { status: 'paid', slug, received: o.received + received, paidAt: now(), expiresAt: null, rejectReason: null })
    return { already: false, newLink: slug !== o.slug }
  }).catch(sameSecond)

export const reject = (payload: Payload, by: PayloadRequest, id: number, body: { why?: unknown; reference?: unknown; received?: unknown; note?: unknown }) =>
  together(payload, by, async (till) => {
    const o = await lock(till, id)
    if (paidStates.includes(o.status)) throw new Refusal('This order is already confirmed.')
    if (!['awaiting_verification', 'pending_payment'].includes(o.status)) return { already: true }
    const due = o.total - o.received
    if (body.why === 'short') {
      const reference = tidyReference(body.reference)
      const received = tidyAmount(body.received)
      if (received >= due) throw new Refusal(`₱${received} is enough. Confirm the payment instead.`, 400, { field: 'received' })
      await writeDown(till, o, { status: 'too little', reference, received })
      await change(till, id, { status: 'rejected', received: o.received + received, expiresAt: null, rejectReason: `₱${received} arrived, so ₱${due - received} is still missing.` })
    } else {
      const note = String(body.note ?? '').trim().slice(0, 200)
      if (body.why !== 'missing' && note.length < 5) throw new Refusal('Tell the customer what’s wrong, in a few words.', 400, { field: 'note' })
      await writeDown(till, o, { status: body.why === 'missing' ? 'not found' : 'other problem' })
      await change(till, id, { status: 'rejected', expiresAt: o.received ? null : inHours(expiryHours), rejectReason: body.why === 'missing' ? 'We couldn’t find this payment in GCash yet.' : note })
    }
    return { already: false }
  }).catch(sameSecond)
