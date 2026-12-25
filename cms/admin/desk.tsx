import './desk.css'
import { DefaultTemplate } from '@payloadcms/next/templates'
import { sql } from '@payloadcms/db-postgres'
import type { AdminViewServerProps, Payload, PayloadRequest, ServerProps } from 'payload'
import { fileKinds, isWithinHours, orderWhat, siteHost, type ExtraKind } from '@/lib/orders'
import { passed } from '../access'
import { differences } from '../changes'
import { expireOld, lateAfterMinutes, linkOf } from '../till'
import type { Design, Job, Order, Payment } from '../types'
import { DeskCards, KeepFresh, type DeskOrder } from './desk-cards'

// "payments": where the partner checks GCash and confirms or refuses (FR-66). Made for her phone.
// Longest wait first. Everything here is asked again on the server when a button is pressed.

const site = process.env.SITE_URL || `https://${siteHost}`

async function toCheck(payload: Payload) {
  await expireOld(payload)
  return (await payload.count({ collection: 'orders', where: { status: { equals: 'awaiting_verification' } }, overrideAccess: true })).totalDocs
}

/** Paid orders whose files failed, or that wait too long because the file maker isn't running. */
const stuck = sql`select o.id from orders o where o.status = 'render_failed' or (o.status in ('paid', 'rendering') and exists (
  select 1 from jobs j where j.order_id = o.id and j.status in ('waiting', 'working') and j.created_at < now() - ${`${lateAfterMinutes} minutes`}::interval))`
const stuckIds = async (payload: Payload) => (await payload.db.drizzle.execute(stuck)).rows.map((r) => Number(r.id))

type Around = { payments: Payment[]; jobs: Job[]; extras: Order[] }

function toDesk(o: Order, { payments, jobs, extras }: Around): DeskOrder {
  const d = o.design as Design
  const details = o.details as { fields?: { name?: string } }
  const parent = o.parent as Order | null | undefined
  const job = jobs[0]
  const paid = ['paid', 'rendering', 'render_failed', 'delivered'].includes(o.status)
  const waiting = !!job && ['waiting', 'working'].includes(job.status)
  return {
    id: o.id, code: o.code, status: o.status, name: o.customerName, mobile: o.mobile, party: details.fields?.name ?? '', design: d.name,
    what: orderWhat({ product: o.product, rsvpPlus: !!o.rsvpPlus, extra: parent ? { kind: o.extra as ExtraKind, code: parent.code, link: '' } : undefined }),
    // a paid re-render can change any word: she sees what, before she says yes
    changed: o.extra === 'rerender' && parent && !paid ? differences(parent.details as Record<string, unknown>, o.details as Record<string, unknown>).filter((l) => !/^(updated at|started|kept)/.test(l)).map((l) => l.replace(/^fields › /, '')).slice(0, 6) : [],
    extras: extras.map((e) => ({ code: e.code, what: e.extra === 'upgrade' ? 'upgrade' : 'new files', total: e.total, status: e.status })),
    problem: o.status === 'render_failed' ? (job?.problem ?? 'We don’t know why.') : waiting && Date.now() - new Date(job.createdAt).getTime() > lateAfterMinutes * 6e4 ? 'The file maker isn’t answering. It starts again by itself when it’s back; if not, tell the owner.' : '',
    canMake: paid && !parent && !o.photosGone && !waiting && fileKinds(o.product).length > 0, canRefund: paid,
    total: o.total, received: o.received, link: `${site}/o/${linkOf(parent && paid ? parent : o)}`, slug: o.slug ?? '', reason: o.rejectReason ?? '',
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
      : tab === 'help'
        ? { id: { in: [0, ...(await stuckIds(payload))] } }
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
  const theirs = { in: docs.length ? docs.map((o) => o.id) : [0] }
  const all = { depth: 0, pagination: false, overrideAccess: true } as const
  const [{ docs: payments }, { docs: jobs }, { docs: extras }] = await Promise.all([
    payload.find({ collection: 'payments', where: { order: theirs }, sort: 'createdAt', ...all }),
    payload.find({ collection: 'jobs', where: { order: theirs }, sort: '-id', ...all }),
    payload.find({ collection: 'orders', where: { parent: theirs }, sort: 'id', ...all }),
  ])
  return docs.map((o) => toDesk(o, { payments: payments.filter((p) => p.order === o.id), jobs: jobs.filter((j) => j.order === o.id), extras: extras.filter((e) => e.parent === o.id) }))
}

const tabs = [['check', 'to check'], ['unpaid', 'not paid yet'], ['paid', 'paid'], ['help', 'needs help']] as const

export async function Desk({ initPageResult, params, searchParams }: AdminViewServerProps) {
  const { req, permissions, visibleEntities, locale } = initPageResult
  const inside = await passed(req)
  const one = (k: string) => String([searchParams?.[k]].flat()[0] ?? '')
  const q = one('q').trim().slice(0, 60)
  const tab = tabs.find(([id]) => id === one('show'))?.[0] ?? 'check'
  const [count, help, orders] = inside ? [await toCheck(req.payload), (await stuckIds(req.payload)).length, await find(req.payload, tab, q)] : [0, 0, []]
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
              {tabs.filter(([id]) => id !== 'help' || help > 0 || tab === 'help').map(([id, label]) => (
                <a key={id} href={`/admin/payments?show=${id}`} aria-current={tab === id ? 'page' : undefined}>
                  {label}
                  {id === 'check' && count > 0 && <b>{count}</b>}
                  {id === 'help' && help > 0 && <b>{help}</b>}
                </a>
              ))}
            </nav>
          )}
          {!q && orders.length === 0 && (
            <p className="desk-empty">
              {tab === 'check' ? 'All checked. New payments show up here by themselves.' : tab === 'unpaid' ? 'Nobody is waiting to pay.' : tab === 'help' ? 'Every paid order has its files.' : 'No payments confirmed yet.'}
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
  const count = (await mayLook(props)) ? (await toCheck(props.payload)) + (await stuckIds(props.payload)).length : 0
  return (
    <a className="desk-nav" href="/admin/payments">
      payments {count > 0 && <b>{count}</b>}
    </a>
  )
}

export async function DeskCard(props: ServerProps) {
  if (!(await mayLook(props))) return null
  const [count, help] = [await toCheck(props.payload), (await stuckIds(props.payload)).length]
  return (
    <>
    {help > 0 && (
      <a className="desk-home desk-alarm" href="/admin/payments?show=help">
        <strong>{help === 1 ? 'One paid order has no files yet' : `${help} paid orders have no files yet`}</strong>
        <span>see what happened, then try again</span>
      </a>
    )}
    <a className="desk-home" href="/admin/payments">
      <strong>{count === 0 ? 'No payments to check' : `${count} payment${count === 1 ? '' : 's'} to check`}</strong>
      <span>{count === 0 ? 'open payments' : 'check them in GCash, then confirm'}</span>
    </a>
    </>
  )
}
