import { execFileSync } from 'node:child_process'
import { expect, type APIRequestContext, type BrowserContext } from '@playwright/test'
import { codeFor, stepAt } from '@/cms/totp'
import { newDraft, templates, type Draft } from '@/lib/templates'

// Shared by the tests that place real orders on the practice database.

export const site = 'http://localhost:3100'
export const headers = { Origin: site }
export const phone = { baseURL: site, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, permissions: ['clipboard-read', 'clipboard-write'] }

export const day = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10)
/** A finished invitation, in the host's own words. */
export function draft(name = 'Trina & Jom', design = 'pina-and-promise'): Draft {
  const d = newDraft(templates[design])
  return {
    ...d, secondOn: false, dressColors: [], lists: Object.fromEntries(Object.entries(d.lists).map(([k, l]) => [k, { ...l, names: [] }])),
    fields: { ...d.fields, name, line: 'are saying yes', hosts: '', hosts2: '', date: day(133), rsvpBy: day(113), time: '14:30', endTime: '', venue: 'San Agustin Church, Intramuros', message: '', dressCode: '' },
  }
}
export const n = () => Math.random().toString(36).slice(2, 8)
export const reference = () => String(Math.floor(Math.random() * 9e12) + 1e12)
export const order = (patch: object = {}) => ({ design: 'pina-and-promise', draft: draft(), product: 'complete', rsvpPlus: false, slug: `kat-${n()}`, name: 'Katrina Ramos', mobile: '9175550101', email: '', consent: true, seen: 499, ...patch })
export const post = (api: APIRequestContext, path: string, data: object = {}) => api.post(`/api${path}`, { headers, data })
export const db = (q: string) => execFileSync('psql', [process.env.DATABASE_URL!, '-v', 'ON_ERROR_STOP=1', '-Atc', q]).toString().trim()

export async function offline(c: BrowserContext) {
  await c.route((u) => u.hostname !== 'localhost', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<p>outside</p>' }))
}

/** Signs in with a password and a 6-digit code. Each test file has its own login. */
export async function signIn(api: APIRequestContext, who: string) {
  expect((await post(api, '/staff/login', { email: `${who}@test.invalid`, password: `practice ${who} password` })).status()).toBe(200)
  const { secret } = await (await post(api, '/staff/two-step/start')).json()
  expect((await post(api, '/staff/two-step/confirm', { code: codeFor(secret, stepAt(Date.now())) })).status()).toBe(200)
}
