import { createHmac } from 'node:crypto'
import { sql } from '@payloadcms/db-postgres'
import type { Payload } from 'payload'

// "Not too often": counts tries in the database, so it also holds across restarts. Each try is
// counted before we look at what was asked, so many at once can't slip through.

const scramble = (payload: Payload, key: string) => createHmac('sha256', payload.secret).update(key).digest('hex')

/** Counts one try and says if it is still within the limit for this hour. */
export async function allowed(payload: Payload, what: string, who: string, perHour: number) {
  const { rows } = await payload.db.drizzle.execute(sql`
    insert into tries (key, count, until) values (${scramble(payload, `${what}:${who}`)}, 1, now() + interval '1 hour')
    on conflict (key) do update set
      count = case when tries.until < now() then 1 else tries.count + 1 end,
      until = case when tries.until < now() then now() + interval '1 hour' else tries.until end
    returning count`)
  return Number(rows[0]?.count) <= perHour
}

export const forgive = (payload: Payload, what: string, who: string) => payload.db.drizzle.execute(sql`delete from tries where key = ${scramble(payload, `${what}:${who}`)}`)

/** The visitor's address: Cloudflare says it, else the server in front of us. Many phones share one, so limits per address are wide. */
export const address = (headers: Headers) => headers.get('cf-connecting-ip') ?? headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'unknown'
