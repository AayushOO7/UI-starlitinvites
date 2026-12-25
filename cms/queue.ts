import { sql } from '@payloadcms/db-postgres'
import type { Payload } from 'payload'
import { fileKinds, siteHost, type FileKind } from '@/lib/orders'
import { photoName } from '@/lib/draft-clean'
import type { Draft, Template } from '@/lib/templates'
import { photoAsData } from './storage'
import { change, lock, now, together, type Till } from './till'

// The file maker's side of the queue (scripts/worker.mts). A job belongs to one file maker for a
// short while, and only as long as it says "still here". If it stops, for whatever reason, the time
// runs out and the next one goes on with the files that are still missing.

/** First try + two more (FR-35), then the partner sees it. */
export const maxTries = 3
export const wait = (tries: number, practice = false) => (practice ? 1 : tries * 20)

export type Claimed = { id: number; order: number; tries: number }

/** Takes the oldest job that is free. Two file makers can never get the same one. */
export async function claim(payload: Payload, me: string, seconds: number): Promise<Claimed | null> {
  const { rows } = await payload.db.drizzle.execute(sql`
    update jobs set status = 'working', worker = ${me}, tries = tries + 1, locked_until = now() + ${`${seconds} seconds`}::interval, updated_at = now()
    where id = (select id from jobs where (status = 'waiting' and run_at <= now()) or (status = 'working' and locked_until < now()) order by created_at, id limit 1 for update skip locked)
    returning id, order_id as "order", tries`)
  if (!rows[0]) return null
  const job: Claimed = { id: Number(rows[0].id), order: Number(rows[0].order), tries: Number(rows[0].tries) }
  // Stopped in the middle three times: something about this order breaks the file maker itself.
  if (job.tries > maxTries) {
    await failed(payload, me, job, 'The file maker stopped while making these files, three times.')
    return claim(payload, me, seconds)
  }
  await together(payload, 'the file maker', async (till) => {
    const o = await lock(till, job.order)
    if ((await mine(till, me, job.id)) && o.status === 'paid') await change(till, o.id, { status: 'rendering' })
  })
  return job
}

/** "Still here." `false`: the job isn't ours anymore (it took too long, or the customer changed something), so stop. */
export async function stillHere(payload: Payload, me: string, id: number, seconds: number) {
  const { rows } = await payload.db.drizzle.execute(sql`update jobs set locked_until = now() + ${`${seconds} seconds`}::interval where id = ${id} and status = 'working' and worker = ${me} returning id`)
  return rows.length > 0
}

async function mine({ db }: Till, me: string, id: number) {
  return (await db.execute(sql`select 1 from jobs where id = ${id} and status = 'working' and worker = ${me} for update`)).rows.length > 0
}

/** What to make: the order's words and photos, on the design as it was when they ordered. */
export async function workFor(payload: Payload, job: Claimed) {
  const o = await payload.findByID({ collection: 'orders', id: job.order, depth: 1, overrideAccess: true })
  const design = typeof o.design === 'object' ? o.design.slug : ''
  const draft = structuredClone(o.details) as unknown as Draft
  await Promise.all(Object.values(draft.photos).map(async (p) => p?.src && (p.src = await photoAsData(payload, photoName(p.src)))))
  const { docs } = await payload.find({ collection: 'files', where: { job: { equals: job.id } }, depth: 0, pagination: false, overrideAccess: true })
  return {
    order: { design, draft, template: (o.look ?? undefined) as unknown as Template | undefined, link: o.slug ? `https://${siteHost}/${o.slug}` : null },
    left: fileKinds(o.product).filter((k) => !docs.some((d) => d.kind === k)),
  }
}

const types: Record<FileKind, [string, string]> = { feed: ['png', 'image/png'], story: ['png', 'image/png'], reel: ['mp4', 'video/mp4'], print: ['pdf', 'application/pdf'] }

export async function keepFile(payload: Payload, job: Claimed, kind: FileKind, data: Buffer) {
  const [end, mimetype] = types[kind]
  const name = `${job.order}-${job.id}-${kind}-${job.tries}.${end}`
  await payload.create({ collection: 'files', data: { order: job.order, job: job.id, kind, current: false }, file: { data, mimetype, name, size: data.length }, overrideAccess: true })
}

/** All files are there: the customer gets them, and older ones go. */
export async function finished(payload: Payload, me: string, job: Claimed) {
  const ok = await together(payload, 'the file maker', async (till) => {
    const o = await lock(till, job.order)
    if (!(await mine(till, me, job.id))) return false
    const { rows } = await till.db.execute(sql`update files set current = (job_id = ${job.id}), updated_at = now() where order_id = ${o.id} returning kind, current`)
    const made = new Set((rows as { kind: FileKind; current: boolean }[]).filter((r) => r.current).map((r) => r.kind))
    const missing = fileKinds(o.product).filter((k) => !made.has(k))
    if (missing.length) throw new Error(`These files are missing: ${missing.join(', ')}.`)
    const { rows: jobs } = await till.db.execute(sql`update jobs set status = 'done', finished_at = now(), locked_until = null, problem = null, updated_at = now() where id = ${job.id} returning why`)
    // An upgrade is a new delivery, with its own 48 hours and two free fixes; a fix or re-render is not.
    const fresh = jobs[0].why === 'upgrade'
    await change(till, o.id, { status: 'delivered', deliveredAt: fresh || !o.deliveredAt ? now() : o.deliveredAt, ...(fresh && { fixesUsed: 0 }) })
    return true
  })
  await clearOld(payload, job.order)
  return ok
}

/** Files of work that is over and that nobody downloads anymore. Not those of a job another file maker goes on with. */
export async function clearOld(payload: Payload, order: number) {
  const { rows } = await payload.db.drizzle.execute(sql`
    select f.id from files f join jobs j on j.id = f.job_id where f.order_id = ${order} and f.current is not true and j.status not in ('waiting', 'working')`)
  if (rows.length) await payload.delete({ collection: 'files', where: { id: { in: rows.map((r) => Number(r.id)) } }, overrideAccess: true })
}

/** Something went wrong: again in a moment, or after the third time to the partner. */
export const failed = (payload: Payload, me: string, job: Claimed, problem: string, practice = false) =>
  together(payload, 'the file maker', async (till) => {
    const o = await lock(till, job.order)
    if (!(await mine(till, me, job.id))) return
    const stop = job.tries >= maxTries
    await till.db.execute(sql`
      update jobs set status = ${stop ? 'failed' : 'waiting'}, problem = ${problem.slice(0, 1000)}, locked_until = null, run_at = now() + ${`${wait(job.tries, practice)} seconds`}::interval, finished_at = ${stop ? sql`now()` : sql`null`}, updated_at = now()
      where id = ${job.id}`)
    if (stop) await change(till, o.id, { status: 'render_failed' })
  })

/** Stopped on purpose (a new version of the site): give the job back, without counting it as a failure. */
export const giveBack = (payload: Payload, me: string, id: number) =>
  payload.db.drizzle.execute(sql`update jobs set status = 'waiting', tries = greatest(tries - 1, 0), locked_until = null, run_at = now(), updated_at = now() where id = ${id} and status = 'working' and worker = ${me}`)
