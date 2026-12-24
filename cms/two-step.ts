import { sql } from '@payloadcms/db-postgres'
import type { CollectionConfig, Endpoint, PayloadRequest } from 'payload'
import { nobody, passed } from './access'
import { matchCode, newSecret, setupLink } from './totp'

// Two-step login. After the password, the admin asks for the code from the person's phone. The
// secret, the wrong tries and which logins gave a code are kept in their own table that nobody can
// open through the admin or its API.

export const LoginChecks: CollectionConfig = {
  slug: 'login-checks',
  admin: { hidden: true },
  access: { read: nobody, create: nobody, update: nobody, delete: nobody },
  timestamps: false,
  fields: [
    { name: 'person', type: 'relationship', relationTo: 'staff', required: true, unique: true, index: true },
    { name: 'secret', type: 'text', required: true },
    { name: 'confirmed', type: 'checkbox', defaultValue: false },
    { name: 'sessions', type: 'json' },
    { name: 'lastStep', type: 'number', defaultValue: 0 },
    { name: 'tries', type: 'number', defaultValue: 0 },
    { name: 'lastTry', type: 'date' },
  ],
}

const maxTries = 5
const lockMinutes = 15

type Me = { id: number; email: string; name?: string; _sid?: string }
const say = (body: object, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

async function mine(req: PayloadRequest) {
  const me = req.user as unknown as Me | null
  if (!me?._sid) return null
  const { docs } = await req.payload.find({ collection: 'login-checks', where: { person: { equals: me.id } }, limit: 1, depth: 0, pagination: false, overrideAccess: true })
  return { me: me as Me & { _sid: string }, check: docs[0] }
}

export const twoStepEndpoints: Endpoint[] = [
  {
    path: '/two-step',
    method: 'get',
    handler: async (req) => {
      const it = await mine(req)
      if (!it) return say({ state: 'signed-out' })
      return say({ state: (await passed(req)) ? 'done' : it.check?.confirmed ? 'code' : 'setup' })
    },
  },
  {
    // First time: a secret for the authenticator app. Once confirmed it is never shown again.
    path: '/two-step/start',
    method: 'post',
    handler: async (req) => {
      const it = await mine(req)
      if (!it) return say({ message: 'Please sign in first.' }, 401)
      if (it.check?.confirmed) return say({ message: 'Two-step login is already set up.' }, 409)
      const secret = it.check ? req.payload.decrypt(it.check.secret) : newSecret()
      if (!it.check) {
        await req.payload.create({ collection: 'login-checks', data: { person: it.me.id, secret: req.payload.encrypt(secret), confirmed: false, sessions: [], lastStep: 0, tries: 0 }, overrideAccess: true })
      }
      return say({ secret, link: setupLink(secret, it.me.email) })
    },
  },
  {
    path: '/two-step/confirm',
    method: 'post',
    handler: async (req) => {
      const it = await mine(req)
      if (!it?.check) return say({ message: 'Please sign in first.' }, 401)
      const { me, check } = it
      const db = req.payload.db.drizzle

      // Count this try before looking at the code, in one step, so many tries at once can't slip through.
      const { rows } = await db.execute(sql`
        update login_checks
        set tries = case when last_try is null or last_try < now() - make_interval(mins => ${lockMinutes}) then 1 else tries + 1 end, last_try = now()
        where id = ${check.id} returning tries`)
      if (Number(rows[0]?.tries) > maxTries) return say({ message: `Too many wrong codes. Wait ${lockMinutes} minutes, then try again.` }, 429)

      const body = (await req.json?.().catch(() => null)) as { code?: unknown } | null
      const step = matchCode(req.payload.decrypt(check.secret), String(body?.code ?? ''))
      const wrong = () => say({ message: 'That code isn’t right. Use the newest one in your app.' }, 400)
      if (step === null) return wrong()

      // A code works once: only a newer one than last time is accepted.
      const sessions = [...(Array.isArray(check.sessions) ? (check.sessions as string[]) : []), me._sid].slice(-20)
      const used = await db.execute(sql`
        update login_checks set last_step = ${step}, tries = 0, confirmed = true, sessions = ${JSON.stringify(sessions)}::jsonb
        where id = ${check.id} and last_step < ${step} returning id`)
      if (!used.rows.length) return say({ message: 'That code was just used. Wait for the next one.' }, 400)

      await req.payload.create({
        collection: 'changes',
        data: { who: me.name || me.email, what: check.confirmed ? 'signed in' : 'set up two-step login', where: 'login', details: '' },
        overrideAccess: true,
      })
      return say({ state: 'done' })
    },
  },
]
