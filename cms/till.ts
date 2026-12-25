import { randomInt, timingSafeEqual } from 'node:crypto'
import { sql } from '@payloadcms/db-postgres'
import { createLocalReq, type Payload, type PayloadRequest } from 'payload'
import { getInvitation } from '@/lib/invitations'
import { expiryHours, fileKinds, freeFixStatus, hasLiveInvitation, siteHost, slugProblem, upgradePrice, type ExtraKind, type FileKind, type Order as ShopOrder, type OrderStatus, type ProductKey, type SlugState } from '@/lib/orders'
import { photoName, sameDraft } from '@/lib/draft-clean'
import type { Prices } from '@/lib/pricing'
import type { Draft, Template } from '@/lib/templates'
import type { Job, Order } from './types'

// The till: the only place where an order is made or moves on (docs/functional-requirements.md §7).
// Every step locks the order first, so two taps or two people at once can't do something twice, and
// writes its line in the change log in the same transaction. The file maker's own steps are in
// cms/queue.ts, built from the same parts.

/** A refusal with words for the person on the other side. */
export class Refusal extends Error {
  constructor(message: string, public status = 409, public more: Record<string, unknown> = {}) {
    super(message)
  }
}

const letters = 'abcdefghjkmnpqrstuvwxyz23456789' // no 0/o, 1/i/l: codes are read out and typed over
export const randomText = (length: number) => Array.from({ length }, () => letters[randomInt(letters.length)]).join('')
export const inHours = (h: number) => new Date(Date.now() + h * 36e5).toISOString()
export const now = () => new Date().toISOString()

type Db = Payload['db']['drizzle']
export type Till = { req: PayloadRequest; db: Db }

/** Everything in `work` happens, or nothing does. */
export async function together<T>(payload: Payload, who: string | PayloadRequest, work: (till: Till) => Promise<T>): Promise<T> {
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

export async function lock({ req, db }: Till, id: number): Promise<Order> {
  await db.execute(sql`select id from orders where id = ${id} for update`)
  return req.payload.findByID({ collection: 'orders', id, depth: 0, req, overrideAccess: true })
}

export const change = ({ req }: Till, id: number, data: Partial<Order>) => req.payload.update({ collection: 'orders', id, data, depth: 0, req, overrideAccess: true })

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
  return (await isFree(db, slug, mine && ['pending_payment', 'expired', 'rejected'].includes(mine.status) && !mine.received ? mine.id : undefined)) ? { kind: 'available' } : { kind: 'taken', suggestion: await freeSuffix(db, slug) }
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

export const photoNames = (details: unknown) => Object.values((details as Draft).photos ?? {}).flatMap((p) => (p?.src ? [photoName(p.src)] : []))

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
  /** The design as it is today. */
  look: Template
  cameFrom: string
  /** The private link of the order this device made before with the same design. */
  replaces?: string
}

/** Going back to change something and coming on again keeps the same order, as long as nothing was paid. */
const replaceable = (o: Order) => ['pending_payment', 'expired', 'rejected'].includes(o.status) && !o.received && !o.parent

async function newCode(db: Db) {
  for (;;) {
    const code = `INV-${randomText(4).toUpperCase()}`
    if (code !== 'INV-7K3Q' && !(await db.execute(sql`select 1 from orders where code = ${code}`)).rows.length) return code
  }
}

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
      const code = await newCode(db)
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
  paid: 'rendering', rendering: 'rendering', render_failed: 'rendering', delivered: 'delivered', refunded: 'refunded',
}
/** Paid more than this long ago and still no files: we say so, here and on the partner's screen. */
export const lateAfterMinutes = 10


/** What the customer's own page may know. Never the mobile number: people share this link with family. */
export function forCustomer(o: Order, design: string): ShopOrder {
  return {
    code: o.code, id: o.code.slice(4).toLowerCase(), token: o.token, template: design, product: o.product, rsvpPlus: !!o.rsvpPlus, slug: o.slug ?? null,
    name: o.customerName, mobile: '', email: '', total: o.total, prices: o.prices as Prices, createdAt: o.createdAt, status: statusFor[o.status],
    paidTapAt: o.paidTapAt ?? undefined, deliveredAt: o.deliveredAt ?? undefined, fixesUsed: o.fixesUsed ?? 0, expiresAt: o.expiresAt,
    ...(o.status === 'rejected' && { reject: { reason: o.rejectReason ?? '', ...(o.received && { received: o.received }) } }),
    // an earlier part payment still counts once they pay the rest
    ...(o.status !== 'rejected' && o.received > 0 && o.received < o.total && { reject: { reason: '', received: o.received } }),
    // while new files are made, the order page stays the delivered one
    ...(o.deliveredAt && ['rendering', 'render_failed'].includes(o.status) && { status: 'delivered' as const, remaking: true }),
    ...(o.photosGone && { photosGone: true }),
    published: false,
    origin: process.env.SITE_URL || `https://${siteHost}`,
  }
}

export const idOf = (x: number | { id: number }) => (typeof x === 'object' ? x.id : x)

/** The order with everything its page shows: files, work going on, a re-render or upgrade still to pay. */
export async function customerView(payload: Payload, o: Order, design: string): Promise<ShopOrder> {
  const view = forCustomer(o, design)
  const db = payload.db.drizzle
  if (o.parent) {
    const parent = await payload.findByID({ collection: 'orders', id: idOf(o.parent), depth: 0, overrideAccess: true, showHiddenFields: true })
    return { ...view, extra: { kind: o.extra as ExtraKind, code: parent.code, link: linkOf(parent) } }
  }
  if (!paidStates.includes(o.status) || o.status === 'refunded') return view
  const [{ rows: files }, { rows: jobs }, { docs: extras }] = await Promise.all([
    db.execute(sql`select f.kind, f.filesize, f.current, f.job_id from files f where f.order_id = ${o.id} order by f.id`),
    db.execute(sql`select id, created_at < now() - ${`${lateAfterMinutes} minutes`}::interval as late from jobs where order_id = ${o.id} and status in ('waiting', 'working') order by id desc limit 1`),
    payload.find({ collection: 'orders', where: { and: [{ parent: { equals: o.id } }, { status: { in: ['pending_payment', 'awaiting_verification', 'rejected'] } }] }, sort: '-updatedAt', limit: 1, depth: 0, overrideAccess: true, showHiddenFields: true }),
  ])
  const job = jobs[0] as { id: number; late: boolean } | undefined
  const list = files as { kind: FileKind; filesize: string | number; current: boolean; job_id: number }[]
  return {
    ...view,
    files: o.status === 'delivered' ? list.filter((f) => f.current).map((f) => ({ kind: f.kind, bytes: Number(f.filesize) })) : [],
    ...(o.status !== 'delivered' && { making: list.filter((f) => !f.current && f.job_id === job?.id).map((f) => f.kind), late: o.status === 'render_failed' || !!job?.late }),
    ...(extras[0] && { open: { kind: extras[0].extra as ExtraKind, link: linkOf(extras[0]), status: statusFor[extras[0].status], total: extras[0].total - extras[0].received } }),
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
    const parent = await lockParent(till, id)
    const o = await lock(till, id)
    if (paidStates.includes(o.status)) return { already: true }
    if (parent?.status === 'refunded') throw new Refusal(`${parent.code} was refunded, so this can’t go on. Send the money back in GCash, then choose “something’s wrong”.`)
    const reference = tidyReference(body.reference)
    const received = tidyAmount(body.received)
    const due = o.total - o.received
    if (received < due) throw new Refusal(`₱${received} is ₱${due - received} too little. Choose “something’s wrong”, then “not enough arrived”.`, 409, { field: 'received', short: true })
    if (received > due && body.more !== true) throw new Refusal(`That’s ₱${received - due} more than the order. If it’s right, confirm it and send ₱${received - due} back in GCash.`, 409, { field: 'received', over: received - due })
    await writeDown(till, o, { status: 'confirmed', reference, received })
    // An order can be paid after it ran out (the money came without a tap): its link may be gone.
    const slug = o.status === 'expired' ? await reserveAgain(till, o) : o.slug
    if (o.status === 'expired') await usePhotos(till, photoNames(o.details)).catch(() => {})
    const paid = { slug, received: o.received + received, paidAt: now(), expiresAt: null, rejectReason: null }
    if (parent) {
      // An extra is done the moment it is paid: what it buys happens on the order it belongs to.
      await change(till, id, { ...paid, status: 'delivered', deliveredAt: now() })
      await applyExtra(till, parent, { ...o, slug })
    } else {
      await change(till, id, { ...paid, status: 'paid' })
      await startFiles(till, o, 'paid')
    }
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

/* ─── files ────────────────────────────────────────────────────────────── */

/** Puts the order in the file maker's queue. Older work for it is dropped: only the latest words count. */
export async function startFiles(till: Till, o: Pick<Order, 'id' | 'product' | 'deliveredAt'>, why: Job['why']) {
  await till.db.execute(sql`update jobs set status = 'replaced', finished_at = now(), updated_at = now() where order_id = ${o.id} and status in ('waiting', 'working')`)
  // A Live Invitation alone has no files.
  if (!fileKinds(o.product).length) return change(till, o.id, { status: 'delivered', deliveredAt: o.deliveredAt ?? now() })
  await till.req.payload.create({ collection: 'jobs', data: { order: o.id, why, status: 'waiting', tries: 0, runAt: now() }, req: till.req, overrideAccess: true })
  if (why !== 'paid') await change(till, o.id, { status: 'rendering' })
}

/** New words and photos for a paid order, on its files and its invitation page. */
async function newDetails(till: Till, o: Order, details: Draft) {
  await usePhotos(till, photoNames(details))
  await change(till, o.id, { details: details as never, photosGone: false })
  await till.db.execute(sql`update invitations set details = ${JSON.stringify(details)}::jsonb, updated_at = now() where order_id = ${o.id}`)
  const kept = new Set(photoNames(details))
  await releasePhotos(till, o.id, photoNames(o.details).filter((n) => !kept.has(n)))
}

const nothingNew = (o: Order, details: Draft) => {
  if (sameDraft(o.details as unknown as Draft, details)) throw new Refusal('Nothing changed yet. Change a word or a photo first.', 400)
}
const canChange = (o: Order) => {
  if (o.status === 'refunded' || !paidStates.includes(o.status) || o.parent) throw new Refusal('This order can’t be changed anymore.')
  if (!fileKinds(o.product).length) throw new Refusal('This order has no files.')
  if (o.status !== 'delivered') throw new Refusal('We’re still making your files. Change them when they’re ready.')
}

/** FR-34: one of the two free fixes within 48 hours. */
export const useFix = (payload: Payload, id: number, details: Draft) =>
  together(payload, 'the customer', async (till) => {
    const o = await lock(till, id)
    canChange(o)
    nothingNew(o, details)
    if (!freeFixStatus({ deliveredAt: o.deliveredAt ?? undefined, fixesUsed: o.fixesUsed ?? 0 }).free) throw new Refusal('Your free fixes are over, so new files have a small price now.', 409, { paid: true })
    await newDetails(till, o, details)
    await change(till, id, { fixesUsed: (o.fixesUsed ?? 0) + 1 })
    await startFiles(till, o, 'fix')
  })

/** A ₱49 re-render or an upgrade for the difference: a small order of its own. It keeps the first order's private link safe: nothing changes there until the money is found. */
export async function placeExtra(payload: Payload, parentId: number, n: { kind: ExtraKind; details?: Draft; slug?: string | null; price: number; seen: unknown }) {
  await expireOld(payload)
  const id = await together(payload, 'the customer', async (till) => {
    const { req, db } = till
    const parent = await lock(till, parentId)
    const upgrade = n.kind === 'upgrade'
    if (upgrade) {
      if (!paidStates.includes(parent.status) || parent.status === 'refunded' || parent.parent) throw new Refusal('This order can’t be upgraded anymore.')
      if (parent.product === 'complete') throw new Refusal('You already have the complete set.')
      if (parent.photosGone) throw new Refusal('Your photos were deleted 30 days after delivery. Message us, and we’ll upgrade it together.')
    } else {
      canChange(parent)
      nothingNew(parent, n.details!)
      if (freeFixStatus({ deliveredAt: parent.deliveredAt ?? undefined, fixesUsed: parent.fixesUsed ?? 0 }).free) throw new Refusal('You still have a free fix. Use that first.', 409, { free: true })
    }
    const total = upgrade ? upgradePrice({ product: parent.product, prices: parent.prices as Prices }, parent.prices as Prices) : n.price
    if (n.seen !== total) throw new Refusal(`The price is ₱${total} now. Please check it, then continue.`, 409, { total })
    const { docs } = await req.payload.find({ collection: 'orders', where: { and: [{ parent: { equals: parentId } }, { extra: { equals: n.kind } }, { status: { in: ['pending_payment', 'awaiting_verification', 'rejected', 'expired'] } }] }, sort: '-id', limit: 1, depth: 0, req, overrideAccess: true })
    const before = docs[0] && (await lock(till, docs[0].id))
    if (before && (before.status === 'awaiting_verification' || (before.received && !paidStates.includes(before.status)))) throw new Refusal('You already told us you paid for this. We’re checking it.', 409, { waiting: true })
    const details = n.details ?? (parent.details as unknown as Draft)
    const slug = upgrade && !hasLiveInvitation(parent.product) ? (n.slug ?? null) : null
    if (upgrade && !hasLiveInvitation(parent.product) && !slug) throw new Refusal('Pick a link for your invitation.', 400)
    const data = { product: upgrade ? 'complete' : parent.product, details, slug, total, status: 'pending_payment', received: 0, expiresAt: inHours(expiryHours), paidTapAt: null, rejectReason: null }
    let order: Order
    if (before && !paidStates.includes(before.status)) {
      const kept = new Set(photoNames(details))
      await releasePhotos(till, before.id, photoNames(before.details).filter((x) => !kept.has(x)))
      order = await change(till, before.id, data as never)
    } else {
      order = (await req.payload.create({
        collection: 'orders',
        data: { ...data, extra: n.kind, parent: parentId, code: await newCode(db), token: randomText(16), design: parent.design, look: parent.look, prices: parent.prices, rsvpPlus: false, customerName: parent.customerName, mobile: parent.mobile, email: parent.email, consentAt: parent.consentAt } as never,
        depth: 0, req, overrideAccess: true,
      })) as Order
    }
    await usePhotos(till, photoNames(details))
    if (slug && !(await reserve(till, order.id, slug, details))) throw new Refusal('Someone just took that link. Pick another one.', 409, { slug: await freeSuffix(db, slug) })
    return order.id
  })
  return payload.findByID({ collection: 'orders', id, depth: 0, overrideAccess: true, showHiddenFields: true })
}

/** The earlier order is always locked before its extra, so two steps can never wait for each other. */
async function lockParent(till: Till, id: number) {
  const { rows } = await till.db.execute(sql`select parent_id from orders where id = ${id}`)
  const parent = rows[0]?.parent_id as number | null | undefined
  return parent ? lock(till, parent) : null
}

async function applyExtra(till: Till, parent: Order, extra: Order) {
  if (extra.extra === 'rerender') {
    await newDetails(till, parent, extra.details as unknown as Draft)
    return startFiles(till, parent, 'rerender')
  }
  await till.db.execute(sql`update invitations set order_id = ${parent.id}, details = ${JSON.stringify(parent.details)}::jsonb, updated_at = now() where order_id = ${extra.id}`)
  await change(till, parent.id, { product: 'complete', slug: parent.slug ?? extra.slug })
  await startFiles(till, { ...parent, product: 'complete' }, 'upgrade')
}

/** The partner's “try again” (FR-68), after a failure or when a customer asks for the same files once more. */
export const makeAgain = (payload: Payload, by: PayloadRequest, id: number) =>
  together(payload, by, async (till) => {
    const o = await lock(till, id)
    if (o.parent || !fileKinds(o.product).length || !paidStates.includes(o.status) || o.status === 'refunded') throw new Refusal('This order has no files to make.')
    if (['paid', 'rendering'].includes(o.status)) return { already: true }
    if (o.photosGone) throw new Refusal('The customer’s photos were deleted 30 days after delivery, so new files would look different. The first files are still on the order page.')
    await startFiles(till, o, 'again')
    return { already: false }
  })

/** FR-68: the money went back by hand in GCash. Files and link stop working. */
export async function refund(payload: Payload, by: PayloadRequest, id: number, body: { reference?: unknown; received?: unknown }) {
  const done = await together(payload, by, async (till) => {
    const parent = await lockParent(till, id)
    const o = await lock(till, id)
    if (o.status === 'refunded') return { already: true }
    if (!paidStates.includes(o.status)) throw new Refusal('This order isn’t paid.')
    const reference = tidyReference(body.reference)
    const received = tidyAmount(body.received)
    const person = by.user as unknown as { name?: string; email?: string } | null
    const { rows } = await till.db.execute(sql`select 1 from payments where reference = ${reference}`)
    if (rows.length) throw new Refusal('This reference number is already in our list. Use the one GCash gave you when you sent the money back.', 409, { field: 'reference' })
    await till.req.payload.create({ collection: 'payments', data: { order: id, status: 'sent back', due: 0, received, reference, checkedAt: now(), checkedBy: person?.name || person?.email || 'the system' }, req: till.req, overrideAccess: true })
    await change(till, id, { status: 'refunded' })
    if (parent) return { already: false }
    await till.db.execute(sql`update jobs set status = 'replaced', finished_at = now(), updated_at = now() where order_id = ${id} and status in ('waiting', 'working')`)
    await till.db.execute(sql`delete from invitations where order_id = ${id} and published = false`)
    await releasePhotos(till, id, photoNames(o.details))
    return { already: false, files: true }
  }).catch(sameSecond)
  if ('files' in done) await payload.delete({ collection: 'files', where: { order: { equals: id } }, overrideAccess: true })
  return done
}

/** 30 days after delivery the photos of an order without a page are deleted (§7). Its finished files stay. */
export async function forgetPhotos(payload: Payload) {
  const { rows } = await payload.db.drizzle.execute(sql`
    select id from orders where parent_id is null and product in ('image', 'reel') and status = 'delivered' and delivered_at < now() - interval '30 days' and photos_gone is not true and details::text like '%/api/photos/file/%'
    and not exists (select 1 from orders e where e.parent_id = orders.id and e.status in ('pending_payment', 'awaiting_verification', 'rejected')) limit 50`)
  for (const { id } of rows as { id: number }[]) {
    const names = await together(payload, 'the system', async (till) => {
      const o = await lock(till, id)
      const mine = photoNames(o.details)
      await change(till, id, { photosGone: true })
      const list = sql.join(mine.map((n) => sql`${n}`), sql`, `)
      // not the ones another customer's order or a Custom Touch request still needs
      const { rows: free } = await till.db.execute(sql`
        select p.filename from photos p where p.filename in (${list})
        and not exists (select 1 from orders x where x.id <> ${id} and x.parent_id is distinct from ${id} and x.status <> 'expired' and x.photos_gone is not true and strpos(x.details::text, p.filename) > 0)
        and not exists (select 1 from requests r where strpos(r.details::text, p.filename) > 0)
        and not exists (select 1 from requests_rels l where l.photos_id = p.id)`)
      return (free as { filename: string }[]).map((f) => f.filename)
    })
    if (names.length) await payload.delete({ collection: 'photos', where: { filename: { in: names } }, overrideAccess: true })
  }
}
