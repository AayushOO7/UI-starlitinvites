import './desk.css'
import { DefaultTemplate } from '@payloadcms/next/templates'
import { sql } from '@payloadcms/db-postgres'
import type { AdminViewServerProps, Payload, PayloadRequest, ServerProps } from 'payload'
import { hasLiveInvitation, isWithinHours, productName, siteHost } from '@/lib/orders'
import { passed } from '../access'
import { expireOld, linkOf } from '../till'
import type { Design, Order, Payment } from '../types'
import { DeskCards, KeepFresh, type DeskOrder } from './desk-cards'

// "payments": where the partner checks GCash and confirms or refuses (FR-66). Made for her phone.
// Longest wait first. Everything here is asked again on the server when a button is pressed.

const site = process.env.SITE_URL || `https://${siteHost}`

async function toCheck(payload: Payload) {
  await expireOld(payload)
  return (await payload.count({ collection: 'orders', where: { status: { equals: 'awaiting_verification' } }, overrideAccess: true })).totalDocs
}

function toDesk(o: Order, payments: Payment[]): DeskOrder {
  const d = o.design as Design
  const details = o.details as { fields?: { name?: string } }
  return {
    id: o.id, code: o.code, status: o.status, name: o.customerName, mobile: o.mobile, party: details.fields?.name ?? '', design: d.name,
    what: productName[o.product] + (o.rsvpPlus && hasLiveInvitation(o.product) ? ' + RSVP Plus' : ''),
    total: o.total, received: o.received, link: `${site}/o/${linkOf(o)}`, slug: o.slug ?? '', reason: o.rejectReason ?? '',
    madeAt: o.createdAt, saidAt: o.paidTapAt ?? null, paidAt: o.paidAt ?? null, cameFrom: o.cameFrom ?? '',
    payments: payments.filter((p) => p.status !== 'to check').map((p) => ({ id: p.id, status: p.status, received: p.received ?? null, reference: p.reference ?? '', by: p.checkedBy ?? '', at: p.checkedAt ?? p.createdAt })),
  }
}

async function find(payload: Payload, tab: string, q: string) {
  const db = payload.db.drizzle
  let ids: number[] | null = null
  if (q) {
    // code, name, number, amount, invitation link or GCash reference
    const like = `%${q.replace(/[\\%_]/g, '\\$&')}%`
    const digits = q.replace(/\D/g, '').replace(/^(63|0)(?=9)/, '')
    const { rows } = await db.execute(sql`
      select distinct o.id from orders o left join payments p on p.order_id = o.id
      where o.code ilike ${like} or o.customer_name ilike ${like} or o.slug ilike ${like} or o.details->'fields'->>'name' ilike ${like}
        or (${digits.length >= 4} and (o.mobile like ${`%${digits}%`} or p.reference like ${`%${digits}%`}))
        or (${/^₱?\d{2,5}$/.test(q)} and o.total = ${Number(digits) || 0})
      order by o.id desc limit 30`)
    ids = (rows as { id: number }[]).map((r) => r.id)
  }
  const week = new Date(Date.now() - 7 * 864e5).toISOString()
  const { docs } = await payload.find({
    collection: 'orders',
    where: ids
      ? { id: { in: ids.length ? ids : [0] } }
      : tab === 'unpaid'
        ? { and: [{ status: { in: ['pending_payment', 'rejected', 'expired'] } }, { createdAt: { greater_than: week } }] }
        : tab === 'paid'
          ? { status: { in: ['paid', 'rendering', 'render_failed', 'delivered', 'refunded'] } }
          : { status: { equals: 'awaiting_verification' } },
    sort: ids || tab === 'unpaid' ? '-createdAt' : tab === 'paid' ? '-paidAt' : 'paidTapAt',
    limit: 50,
    depth: 1,
    overrideAccess: true,
    showHiddenFields: true, // the private link, to send it again in chat
  })
  const { docs: payments } = await payload.find({ collection: 'payments', where: { order: { in: docs.length ? docs.map((o) => o.id) : [0] } }, depth: 0, pagination: false, sort: 'createdAt', overrideAccess: true })
  return docs.map((o) => toDesk(o, payments.filter((p) => p.order === o.id)))
}

const tabs = [['check', 'to check'], ['unpaid', 'not paid yet'], ['paid', 'paid']] as const

export async function Desk({ initPageResult, params, searchParams }: AdminViewServerProps) {
  const { req, permissions, visibleEntities, locale } = initPageResult
  const inside = await passed(req)
  const one = (k: string) => String([searchParams?.[k]].flat()[0] ?? '')
  const q = one('q').trim().slice(0, 60)
  const tab = tabs.find(([id]) => id === one('show'))?.[0] ?? 'check'
  const [count, orders] = inside ? [await toCheck(req.payload), await find(req.payload, tab, q)] : [0, []]
  return (
    <DefaultTemplate i18n={req.i18n} locale={locale} params={params} payload={req.payload} permissions={permissions} searchParams={searchParams} user={req.user ?? undefined} visibleEntities={visibleEntities} req={req}>
      {inside && (
        <div className="desk">
          <h1>payments</h1>
          <form action="/admin/payments" className="desk-search" role="search">
            <label htmlFor="desk-q">find an order</label>
            <div>
              <input id="desk-q" name="q" type="search" defaultValue={q} placeholder="INV-…, name, number or amount" autoComplete="off" />
              <button>find</button>
            </div>
          </form>
          {q ? (
            <p className="desk-found">
              {orders.length === 0 ? `Nothing found for “${q}”.` : `${orders.length} found for “${q}”.`} <a href="/admin/payments">back to the list</a>
            </p>
          ) : (
            <nav className="desk-tabs" aria-label="Which orders">
              {tabs.map(([id, label]) => (
                <a key={id} href={`/admin/payments?show=${id}`} aria-current={tab === id ? 'page' : undefined}>
                  {label}
                  {id === 'check' && count > 0 && <b>{count}</b>}
                </a>
              ))}
            </nav>
          )}
          {!q && orders.length === 0 && (
            <p className="desk-empty">
              {tab === 'check' ? 'All checked. New payments show up here by themselves.' : tab === 'unpaid' ? 'Nobody is waiting to pay.' : 'No payments confirmed yet.'}
            </p>
          )}
          <DeskCards orders={orders} />
          <KeepFresh />
          {!q && tab === 'check' && <p className="desk-tip">Money in GCash but no order here? Find it by the code in the GCash message, or by name, and confirm it all the same.{!isWithinHours() && ' It’s outside 8am–10pm: customers were told we answer from 8am.'}</p>}
        </div>
      )}
    </DefaultTemplate>
  )
}

const mayLook = async (props: ServerProps) => {
  // the home page and menu give us the person, not the whole request
  const user = props.user
  return !!user && (await passed({ user, payload: props.payload } as unknown as PayloadRequest))
}

export async function DeskNav(props: ServerProps) {
  const count = (await mayLook(props)) ? await toCheck(props.payload) : 0
  return (
    <a className="desk-nav" href="/admin/payments">
      payments {count > 0 && <b>{count}</b>}
    </a>
  )
}

export async function DeskCard(props: ServerProps) {
  if (!(await mayLook(props))) return null
  const count = await toCheck(props.payload)
  return (
    <a className="desk-home" href="/admin/payments">
      <strong>{count === 0 ? 'No payments to check' : `${count} payment${count === 1 ? '' : 's'} to check`}</strong>
      <span>{count === 0 ? 'open payments' : 'check them in GCash, then confirm'}</span>
    </a>
  )
}
