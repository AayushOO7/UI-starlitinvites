import { execFileSync } from 'node:child_process'
import { expect, request, test, type APIRequestContext, type Browser, type BrowserContext, type Page } from '@playwright/test'
import { codeFor, stepAt } from '@/cms/totp'
import { newDraft, templates, type Draft } from '@/lib/templates'

// Section 3 for real, on the practice database: Kat orders on her phone, the partner checks GCash on
// hers. Both are at 390 px, because that is where it happens.
test.describe.configure({ mode: 'serial' })

const site = 'http://localhost:3100'
const headers = { Origin: site }
const phone = { baseURL: site, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, permissions: ['clipboard-read', 'clipboard-write'] }
let kat: BrowserContext
let desk: BrowserContext
let visitor: APIRequestContext

const day = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10)
/** A finished invitation, in the host's own words. */
function draft(name = 'Trina & Jom', design = 'pina-and-promise'): Draft {
  const d = newDraft(templates[design])
  return {
    ...d, secondOn: false, dressColors: [], lists: Object.fromEntries(Object.entries(d.lists).map(([k, l]) => [k, { ...l, names: [] }])),
    fields: { ...d.fields, name, line: 'are saying yes', hosts: '', hosts2: '', date: day(133), rsvpBy: day(113), time: '14:30', endTime: '', venue: 'San Agustin Church, Intramuros', message: '', dressCode: '' },
  }
}
const n = () => Math.random().toString(36).slice(2, 8)
const reference = () => String(Math.floor(Math.random() * 9e12) + 1e12)
const order = (patch: object = {}) => ({ design: 'pina-and-promise', draft: draft(), product: 'complete', rsvpPlus: false, slug: `kat-${n()}`, name: 'Katrina Ramos', mobile: '9175550101', email: '', consent: true, seen: 499, ...patch })
const post = (api: APIRequestContext, path: string, data: object = {}) => api.post(`/api${path}`, { headers, data })
const place = async (patch: object = {}) => {
  const res = await post(visitor, '/shop/orders', order(patch))
  expect(res.status(), await res.text()).toBe(200)
  const o = (await res.json()).order as { code: string; id: string; token: string; slug: string; status: string; total: number }
  return { ...o, link: `${o.id}-${o.token}` }
}
const look = async (link: string) => (await (await visitor.get(`/api/shop/orders/${link}`)).json()).order
const inAdmin = async (code: string) => (await (await desk.request.get(`/api/orders?where[code][equals]=${code}`, { headers })).json()).docs[0]
const db = (q: string) => execFileSync('psql', [process.env.DATABASE_URL!, '-v', 'ON_ERROR_STOP=1', '-Atc', q]).toString().trim()

async function offline(c: BrowserContext) {
  await c.route((u) => u.hostname !== 'localhost', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<p>outside</p>' }))
}

test.beforeAll(async ({ browser }: { browser: Browser }) => {
  kat = await browser.newContext(phone)
  desk = await browser.newContext(phone)
  visitor = await request.newContext({ baseURL: site })
  await Promise.all([offline(kat), offline(desk)])
  const api = desk.request
  expect((await post(api, '/staff/login', { email: 'desk@test.invalid', password: 'practice desk password' })).status()).toBe(200)
  const { secret } = await (await post(api, '/staff/two-step/start')).json()
  expect((await post(api, '/staff/two-step/confirm', { code: codeFor(secret, stepAt(Date.now())) })).status()).toBe(200)
})
test.afterAll(async () => {
  await Promise.all([kat.close(), desk.close(), visitor.dispose()])
})

/** A picture taken on this phone, as the editor keeps it. */
const picture = (page: Page) =>
  page.evaluate(() => {
    const c = document.createElement('canvas')
    c.width = 800
    c.height = 1000
    const x = c.getContext('2d')!
    x.fillStyle = '#c0583f'
    x.fillRect(0, 0, 800, 1000)
    return c.toDataURL('image/jpeg', 0.8)
  })
async function useDraft(page: Page, d: Draft) {
  await page.goto('/ph/faq')
  d.photos.hero = { src: await picture(page), zoom: 1.2, x: 2, y: 0 }
  await page.evaluate((x) => localStorage.setItem(`starlit:draft:${x.template}`, JSON.stringify(x)), d)
}

let katsPage: Page
let katsLink: string
let katsCode: string

test('Kat orders on her phone, and her fiancé opens it on his', async ({ browser }) => {
  katsPage = await kat.newPage()
  await katsPage.goto('/ph/wedding?utm_source=facebook&utm_campaign=wedding-dec')
  await expect.poll(() => katsPage.evaluate(() => localStorage.getItem('starlit:from'))).toContain('wedding-dec')
  await useDraft(katsPage, draft())
  await katsPage.goto('/ph/checkout?template=pina-and-promise')
  await expect(katsPage.locator('#co-slug-status')).toContainText('available')
  await katsPage.locator('#co-name').fill('Katrina Ramos')
  await katsPage.locator('#co-mobile').fill('0917 555 0101')
  await katsPage.locator('label:has(#co-consent)').click({ position: { x: 8, y: 8 } })
  await katsPage.getByRole('button', { name: /continue to GCash/ }).last().click()
  await expect(katsPage).toHaveURL(/\/ph\/pay\/[a-z0-9]{4}-[a-z0-9]{16}$/)
  katsLink = katsPage.url().split('/').pop()!
  katsCode = `INV-${katsLink.slice(0, 4).toUpperCase()}`
  await expect(katsPage.locator('main')).toContainText(katsCode)

  const his = await browser.newContext(phone)
  await offline(his)
  const page = await his.newPage()
  const photo = page.waitForResponse((r) => r.url().includes('/api/photos/file/'))
  await page.goto(`/o/${katsLink}`)
  await expect(page.locator('main')).toContainText('Trina & Jom')
  await expect(page.locator('main')).toContainText('₱499')
  expect((await photo).status()).toBe(200)
  await page.getByRole('link', { name: /go to the payment page/ }).click()
  await expect(page.locator('main')).toContainText(katsCode)
  // and her design came along, photo included
  await page.goto('/ph/create/pina-and-promise')
  await expect(page.getByRole('button', { name: 'Edit the name' })).toContainText('Trina')
  await his.close()

  const o = await inAdmin(katsCode)
  expect(o).toMatchObject({ status: 'pending_payment', total: 499, customerName: 'Katrina Ramos', mobile: '9175550101', cameFrom: 'ad: facebook · wedding-dec' })
  expect(JSON.stringify(o.details)).not.toContain('data:')
})

test('going back to change something keeps one order, one code and one link', async () => {
  const page = await kat.newPage()
  await page.goto('/ph/checkout?template=pina-and-promise')
  const slug = (await inAdmin(katsCode)).slug
  await expect(page.locator('#co-slug')).toHaveValue(slug)
  await expect(page.locator('#co-slug-status')).toContainText('available')
  await page.locator('label').filter({ hasText: 'add RSVP Plus' }).click()
  await page.locator('label:has(#co-consent)').click({ position: { x: 8, y: 8 } })
  await page.getByRole('button', { name: /continue to GCash/ }).last().click()
  await expect(page).toHaveURL(`/ph/pay/${katsLink}`)
  await expect(page.locator('main')).toContainText('₱598')
  await page.close()
  await katsPage.reload()
  await expect(katsPage.locator('main')).toContainText('₱598')
})

test('the browser can’t set the price, or skip what checkout asks', async () => {
  const bad: [string, object, number][] = [
    ['a price of ₱1', { seen: 1 }, 409], ['no price', { seen: undefined }, 409], ['the image price for the set', { seen: 49 }, 409],
    ['RSVP Plus for nothing', { rsvpPlus: true, seen: 499 }, 409], ['an unknown product', { product: 'toString', seen: 0 }, 400], ['no design', { design: 'nope' }, 400],
    ['no consent', { consent: 'yes' }, 400], ['no name', { name: ' ' }, 400], ['a wrong number', { mobile: '123' }, 400], ['our samples', { draft: newDraft(templates['pina-and-promise']) }, 400],
    ['a past date', { draft: { ...draft(), fields: { ...draft().fields, date: day(-5) } } }, 400], ['a reserved link', { slug: 'admin' }, 409], ['a taken link', { slug: 'bea-debut-2027' }, 409],
    ['a photo we don’t have', { draft: { ...draft(), photos: { hero: { src: `/api/photos/file/${'a'.repeat(26)}.jpg`, zoom: 1, x: 0, y: 0 } } } }, 400],
  ]
  const before = db('select count(*) from orders')
  for (const [what, patch, status] of bad) expect((await post(visitor, '/shop/orders', order(patch))).status(), what).toBe(status)
  expect(db('select count(*) from orders')).toBe(before)
  // prices sent along are ignored
  const o = await place({ total: 1, prices: { complete: 1 }, received: 499, status: 'paid' })
  expect([o.total, o.status]).toEqual([499, 'awaiting-payment'])
})

test('two families want the same link at the same moment: one gets it', async () => {
  const slug = `cruz-${n()}`
  const answers = await Promise.all(Array.from({ length: 6 }, () => post(visitor, '/shop/orders', order({ slug }))))
  expect(answers.map((a) => a.status()).sort()).toEqual([200, 409, 409, 409, 409, 409])
  const taken = await (await visitor.get(`/api/shop/links?slug=${slug}`)).json()
  expect(taken.state.kind).toBe('taken')
  expect((await (await visitor.get(`/api/shop/links?slug=${taken.state.suggestion}`)).json()).state.kind).toBe('available')
})

test('nobody gets at orders, photos or drafts without their link', async () => {
  const wrong = `${katsLink.slice(0, 5)}${'a'.repeat(16)}`
  expect((await visitor.get(`/api/shop/orders/${wrong}`)).status()).toBe(404)
  expect(await (await visitor.get(`/o/${wrong}`)).text()).toContain('this order.')
  expect(await (await visitor.get(`/ph/pay/${katsCode}`)).text(), 'the code alone shows nothing').not.toContain('Katrina')
  for (const c of ['orders', 'payments', 'photos', 'requests', 'drafts', 'tries', 'invitations']) expect((await visitor.get(`/api/${c}`, { headers })).status(), c).toBe(403)
  // the customer's page never carries the mobile number: the link gets passed around
  expect(JSON.stringify(await look(katsLink))).not.toContain('9175550101')
  expect(await (await visitor.get(`/o/${katsLink}`)).text()).not.toContain('9175550101')
  for (const path of ['confirm', 'reject']) expect((await post(visitor, `/desk/1/${path}`, { received: 499, reference: reference() })).status()).toBe(403)
  // not even staff can change an order outside the payments screen
  const o = await inAdmin(katsCode)
  expect((await desk.request.patch(`/api/orders/${o.id}`, { headers, data: { status: 'paid' } })).status()).toBe(403)
  expect(JSON.stringify(o)).not.toContain(katsLink.slice(5))
})

test('photos: real pictures only, and not too big', async () => {
  const send = (data: Buffer) => visitor.post('/api/shop/photos', { headers: { 'Content-Type': 'image/jpeg' }, data })
  expect((await send(Buffer.from('<html><script>alert(1)</script></html>'.repeat(9)))).status()).toBe(400)
  expect((await send(Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(4_100_000)]))).status()).toBe(413)
})

test('the partner confirms the payment on her phone, and Kat’s page changes by itself', async () => {
  const popup = kat.waitForEvent('page')
  await katsPage.getByRole('link', { name: /I’ve paid/ }).first().click()
  const chat = await popup
  await chat.close()
  await expect(katsPage.locator('h1')).toContainText(/confirming|after 8am/)
  await expect.poll(async () => (await look(katsLink)).status).toBe('awaiting-verification')

  const page = await desk.newPage()
  await page.goto('/admin')
  await page.getByRole('link', { name: /to check/ }).click()
  const card = page.locator(`[data-order=${katsCode}]`)
  await expect(card).toContainText('just now')
  db(`update orders set paid_tap_at = now() - interval '125 minutes' where code = '${katsCode}'`)
  await page.reload()
  await expect(card).toContainText('waiting 2 h 5 min')
  await expect(card).toContainText('₱598')
  await expect(card).toContainText('0917 555 0101')
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1)

  await card.getByRole('button', { name: 'the money arrived' }).click()
  const ref = reference()
  const confirm = card.getByRole('button', { name: 'confirm the payment' })
  await expect(confirm).toBeDisabled()
  // a slip of the thumb
  await card.getByLabel('amount that arrived in GCash').fill('499')
  await card.getByLabel('GCash reference number').fill(`${ref.slice(0, 4)} ${ref.slice(4, 7)} ${ref.slice(7)}`)
  await confirm.click()
  await expect(card.getByRole('alert')).toContainText('₱99 too little')
  await card.getByLabel('amount that arrived in GCash').fill('698')
  await confirm.click()
  await expect(card.getByRole('alert')).toContainText('₱100 more than the order')
  await expect(confirm).toBeDisabled()
  expect((await look(katsLink)).status).toBe('awaiting-verification')
  await card.getByLabel('amount that arrived in GCash').fill('598')
  await confirm.click()
  await expect(card).toContainText(`${katsCode} is paid`)
  await card.getByRole('button', { name: 'copy this reply for the chat' }).click()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(`${site}/o/${katsLink}`)

  // she comes back from Messenger: the page looks straight away
  await katsPage.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await expect(katsPage).toHaveURL(`/o/${katsLink}`)
  await expect(katsPage.locator('main')).toContainText('payment confirmed')

  // the same reference number never works twice
  const second = await place()
  await post(visitor, `/shop/orders/${second.link}/paid`)
  await page.goto(`/admin/payments?q=${second.code}`)
  const other = page.locator(`[data-order=${second.code}]`)
  await other.getByRole('button', { name: 'the money arrived' }).click()
  await other.getByLabel('amount that arrived in GCash').fill('499')
  await other.getByLabel('GCash reference number').fill(ref)
  await other.getByRole('button', { name: 'confirm the payment' }).click()
  await expect(other.getByRole('alert')).toContainText(`already used for ${katsCode}`)
  await page.close()
  await katsPage.close()
})

test('confirming ten times at once counts once, and one number pays for one order', async () => {
  const [a, b] = [await place(), await place()]
  const [ida, idb] = [(await inAdmin(a.code)).id, (await inAdmin(b.code)).id]
  const pay = (id: number, ref: string) => post(desk.request, `/desk/${id}/confirm`, { received: 499, reference: ref })
  const ref = reference()
  const all = await Promise.all([...Array(5).fill(ida), ...Array(5).fill(idb)].map((id) => pay(id, ref)))
  const states = [await look(a.link), await look(b.link)].map((o) => o.status).sort()
  expect(states).toEqual(['awaiting-payment', 'rendering'])
  expect(all.some((r) => r.status() >= 500)).toBe(false)
  expect(db(`select count(*), sum(received) from payments where reference = '${ref}'`)).toBe('1|499')
  const paid = states[0] && ((await look(a.link)).status === 'rendering' ? ida : idb)
  const again = await pay(paid as number, reference())
  expect((await again.json()).already).toBe(true)
  expect(db(`select received from orders where id = ${paid}`)).toBe('499')
  expect((await post(desk.request, `/desk/${paid}/reject`, { why: 'missing' })).status()).toBe(409)
})

test('too little arrived: Kat pays the rest, and both payments are kept', async ({ browser }) => {
  const o = await place()
  await post(visitor, `/shop/orders/${o.link}/paid`)
  const page = await desk.newPage()
  await page.goto(`/admin/payments?q=${o.code}`)
  const card = page.locator(`[data-order=${o.code}]`)
  await card.getByRole('button', { name: 'something’s wrong' }).click()
  await card.getByLabel('not enough arrived').check()
  await card.getByLabel('amount that arrived in GCash').fill('400')
  await card.getByLabel('GCash reference number').fill(reference())
  await card.getByRole('button', { name: 'tell the customer' }).click()
  await expect(card).toContainText('back with the customer')
  await expect(card).toContainText('₱99 is still missing')

  const c = await browser.newContext(phone)
  await offline(c)
  const hers = await c.newPage()
  await hers.goto(`/ph/pay/${o.link}`)
  await expect(hers.locator('main')).toContainText('₱400 arrived, so ₱99 is still missing.')
  await hers.getByRole('button', { name: 'pay the difference · ₱99' }).click()
  const popup = c.waitForEvent('page')
  await hers.getByRole('link', { name: /I’ve paid/ }).first().click()
  await (await popup).close()
  await expect.poll(async () => (await look(o.link)).status).toBe('awaiting-verification')
  await c.close()

  await page.reload()
  await expect(card).toContainText('₱99 still to pay')
  const id = (await inAdmin(o.code)).id
  expect((await post(desk.request, `/desk/${id}/confirm`, { received: 99, reference: reference() })).status()).toBe(200)
  expect(await inAdmin(o.code)).toMatchObject({ status: 'paid', received: 499 })
  expect(db(`select string_agg(status::text || ' ' || received, ', ' order by id) from payments where order_id = ${id}`)).toBe('too little 400, confirmed 99')
  await page.close()
})

test('no money in GCash: she tells them why, and the log has every step', async () => {
  const o = await place()
  await post(visitor, `/shop/orders/${o.link}/paid`)
  const id = (await inAdmin(o.code)).id
  expect((await post(desk.request, `/desk/${id}/reject`, { why: 'other', note: '' })).status()).toBe(400)
  expect((await post(desk.request, `/desk/${id}/reject`, { why: 'missing' })).status()).toBe(200)
  expect((await look(o.link)).reject.reason).toContain('couldn’t find this payment')
  await post(visitor, `/shop/orders/${o.link}/paid`)
  expect((await post(desk.request, `/desk/${id}/confirm`, { received: 499, reference: reference() })).status()).toBe(200)
  const { docs } = await (await desk.request.get(`/api/changes?limit=20&sort=createdAt&where[where][equals]=order · ${o.code}`, { headers })).json()
  const steps = docs.map((d: { who: string; what: string; details: string }) => `${d.who}: ${/status: .*/.exec(d.details)?.[0] ?? d.what}`)
  expect(steps).toEqual([
    'the customer: added', 'the customer: status: pending_payment → awaiting_verification', 'Test Cashier: status: awaiting_verification → rejected',
    'the customer: status: rejected → awaiting_verification', 'Test Cashier: status: awaiting_verification → paid',
  ])
})

test('nobody pays for 24 hours: the order stops and its link is free; money that comes later still counts', async ({ browser }) => {
  const [a, b, tapped] = [await place(), await place(), await place()]
  await post(visitor, `/shop/orders/${tapped.link}/paid`)
  db(`update orders set expires_at = now() - interval '1 minute' where code in ('${a.code}', '${b.code}', '${tapped.code}') and expires_at is not null`)
  expect((await (await visitor.get(`/api/shop/links?slug=${a.slug}`)).json()).state.kind).toBe('available')
  expect((await look(a.link)).status).toBe('expired')
  expect((await look(tapped.link)).status, '“I’ve paid” stops the clock').toBe('awaiting-verification')

  // somebody else takes A's link; A starts again and gets the nearest one
  await place({ slug: a.slug })
  const c = await browser.newContext(phone)
  await offline(c)
  const page = await c.newPage()
  await page.goto(`/ph/pay/${a.link}`)
  await expect(page.locator('h1')).toContainText('expired')
  await page.getByRole('button', { name: /start payment again/ }).click()
  await expect(page.getByRole('link', { name: /I’ve paid/ }).first()).toBeVisible()
  const now = await look(a.link)
  expect(now.status).toBe('awaiting-payment')
  expect(now.slug).toMatch(new RegExp(`^${a.slug}-`))
  await c.close()

  // B's money is in GCash though B never tapped anything: the partner finds the order by its code
  const id = (await inAdmin(b.code)).id
  expect((await post(desk.request, `/desk/${id}/confirm`, { received: 499, reference: reference() })).status()).toBe(200)
  expect(await look(b.link)).toMatchObject({ status: 'rendering', slug: b.slug })
})

test('a photo in a paid order stays, also when another order with the same photo runs out', async () => {
  const page = await kat.newPage()
  await page.goto('/ph/faq')
  const send = async () => {
    const data = Buffer.from((await picture(page)).split(',')[1], 'base64')
    return (await (await visitor.post('/api/shop/photos', { headers: { 'Content-Type': 'image/jpeg' }, data })).json()).src as string
  }
  const [shared, alone] = [await send(), await send()]
  await page.close()
  const withPhoto = (src: string) => ({ draft: { ...draft(), photos: { hero: { src, zoom: 1, x: 0, y: 0 } } } })
  const paid = await place(withPhoto(shared))
  expect((await post(desk.request, `/desk/${(await inAdmin(paid.code)).id}/confirm`, { received: 499, reference: reference() })).status()).toBe(200)
  const [b, c] = [await place(withPhoto(shared)), await place(withPhoto(alone))]
  db(`update orders set expires_at = now() - interval '1 minute' where code in ('${b.code}', '${c.code}')`)
  expect((await look(b.link)).status).toBe('expired')
  const used = (src: string) => db(`select in_use from photos where filename = '${src.split('/').pop()}'`)
  expect([used(shared), used(alone)]).toEqual(['t', 'f'])
})

test('find my order: the right pair opens it, guessing stops after five tries', async ({ browser }) => {
  const mobile = `917${Math.floor(Math.random() * 8999999) + 1000000}`
  const o = await place({ mobile })
  const c = await browser.newContext(phone)
  await offline(c)
  const page = await c.newPage()
  await page.goto('/ph/find-my-order')
  await page.locator('#fo-code').fill(o.code.toLowerCase().replace('-', ' '))
  await page.locator('#fo-mobile').fill(`0${mobile}`)
  await page.getByRole('button', { name: 'open my order' }).click()
  await expect(page).toHaveURL(`/o/${o.link}`)
  await c.close()

  const guess = (code: string, m: string) => post(visitor, '/shop/find', { code, mobile: m }).then((r) => r.status())
  // many codes for one number, all at once
  expect((await Promise.all(Array.from({ length: 9 }, (_, i) => guess(`INV-ZZZ${i + 2}`, mobile)))).filter((s) => s === 404)).toHaveLength(5)
  expect(await guess(o.code, mobile), 'even the right one has to wait now').toBe(429)
  // many numbers for one code
  const p = await place()
  const codes = await Promise.all(Array.from({ length: 9 }, (_, i) => guess(p.code, `91800000${10 + i}`)))
  expect(codes.filter((s) => s === 404)).toHaveLength(5)
})

test('a draft link opens on another phone, photos too', async ({ browser }) => {
  const page = await kat.newPage()
  await useDraft(page, draft('Isabel Cruz', 'capiz-at-dusk'))
  await page.goto('/ph/create/capiz-at-dusk')
  await page.getByRole('button', { name: 'draft link' }).click()
  await expect(page.getByText('It opens on any phone, photos too.')).toBeVisible()
  const link = await page.evaluate(() => navigator.clipboard.readText())
  expect(link).toMatch(/\?draft=d_[a-z0-9]{20}$/)
  await page.close()

  const c = await browser.newContext(phone)
  await offline(c)
  const there = await c.newPage()
  const photo = there.waitForResponse((r) => r.url().includes('/api/photos/file/'))
  await there.goto(link)
  await expect(there.getByRole('button', { name: 'Edit the name' })).toContainText('Isabel')
  expect((await photo).status()).toBe(200)
  await expect.poll(() => there.evaluate(() => localStorage.getItem('starlit:draft:capiz-at-dusk'))).toContain('Isabel Cruz')
  await there.goto(link.replace(/.{6}$/, 'zzzzzz'))
  await expect(there.getByText(/doesn’t work anymore/)).toBeVisible()
  await expect(there.getByRole('button', { name: 'Edit the name' }), 'what was on this phone stays').toContainText('Isabel')
  await c.close()
})

test('a Custom Touch request reaches the partner with its pictures, and a full week says so', async () => {
  const page = await kat.newPage()
  await page.goto('/ph/custom?template=pina-and-promise')
  await page.getByRole('button', { name: /colours/ }).first().click()
  await page.locator('#ct-name-in').fill('Katrina Ramos')
  await page.locator('#ct-mobile-in').fill('9175550101')
  const file = Buffer.from((await picture(page)).split(',')[1], 'base64')
  await page.locator('input[type=file]').setInputFiles({ name: 'motif.jpg', mimeType: 'image/jpeg', buffer: file })
  await expect(page.getByRole('button', { name: /remove/i }).first()).toBeVisible()
  await page.getByRole('button', { name: 'send my request' }).click()
  const sent = page.getByText(/^request CT-/)
  await expect(sent).toBeVisible()
  const code = (await sent.innerText()).slice(8).toUpperCase()

  const { docs } = await (await desk.request.get(`/api/requests?where[code][equals]=${code}`, { headers })).json()
  expect(docs[0]).toMatchObject({ status: 'new', customerName: 'Katrina Ramos', changes: 'colours' })
  expect(docs[0].details.fields.name).toBe('Trina & Jom')
  expect(docs[0].pictures).toHaveLength(1)
  expect((await desk.request.patch(`/api/requests/${docs[0].id}`, { headers, data: { status: 'quoted', ourNotes: '₱1,499, by Friday' } })).status()).toBe(200)

  const perWeek = (x: number) => post(desk.request, '/globals/custom-touch', { perWeek: x })
  expect((await perWeek(1)).status()).toBe(200)
  await page.goto('/ph/custom')
  await expect(page.getByText('This week’s slots are full.')).toBeVisible()
  await perWeek(6)
  await page.close()
})

test('the partner’s lists open: an order, a request, the payments', async () => {
  const page = await desk.newPage()
  const id = (await inAdmin(katsCode)).id
  await page.goto(`/admin/collections/orders/${id}`)
  await expect(page.getByRole('region', { name: 'their invitation' })).toContainText('San Agustin Church')
  await expect(page.getByAltText('their photo')).toBeVisible()
  await page.getByRole('link', { name: `open ${katsCode} in payments` }).click()
  await expect(page.locator(`[data-order=${katsCode}]`)).toContainText('paid')
  for (const [show, words] of [['unpaid', /not paid yet|Nobody/], ['paid', /confirmed/]] as const) {
    await page.goto(`/admin/payments?show=${show}`)
    await expect(page.locator('.desk')).toContainText(words)
  }
  // by name, by number, by amount, by link
  for (const q of ['katrina', '0917 555', '598', (await inAdmin(katsCode)).slug]) {
    await page.goto(`/admin/payments?q=${encodeURIComponent(q)}`)
    await expect(page.locator(`[data-order=${katsCode}]`), q).toBeVisible()
  }
  await page.close()
})

test('before the 6-digit code, the payments screen shows nothing', async ({ browser }) => {
  const c = await browser.newContext(phone)
  await offline(c)
  await post(c.request, '/staff/login', { email: 'desk@test.invalid', password: 'practice desk password' })
  const html = await (await c.request.get('/admin/payments?show=paid')).text()
  expect(html).not.toContain('Katrina')
  expect((await post(c.request, '/desk/1/confirm', { received: 499, reference: reference() })).status()).toBe(403)
  await c.close()
})
