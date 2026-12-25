import { expect, test, type APIRequestContext, type Browser, type BrowserContext, type Page } from '@playwright/test'
import { codeFor, stepAt } from '@/cms/totp'

// The partner and the owner at work, on the practice database (scripts/test-db.mts). In order, one
// after another: every test puts back what it changed.
test.describe.configure({ mode: 'serial' })

type Role = 'owner' | 'admin'
const login = (role: Role) => ({ email: `${role}@test.invalid`, password: `practice ${role} password` })
const secrets = {} as Record<Role, string>
const lastStep: Record<Role, number> = { owner: 0, admin: 0 }
const contexts = {} as Record<Role, BrowserContext>
const site = 'http://localhost:3100'

/** A code that hasn't been used yet (each one works once). */
async function freshCode(role: Role) {
  while (stepAt(Date.now()) + 1 <= lastStep[role]) await new Promise((r) => setTimeout(r, 500))
  const step = Math.max(stepAt(Date.now()), lastStep[role] + 1)
  lastStep[role] = step
  return codeFor(secrets[role], step)
}

async function offline(context: BrowserContext, asked: string[] = []) {
  await context.route((u) => u.hostname !== 'localhost', (r) => {
    asked.push(new URL(r.request().url()).hostname)
    return r.abort()
  })
}

async function password(page: Page, role: Role) {
  await page.goto('/admin/login')
  await page.locator('input[name=email]').fill(login(role).email)
  await page.locator('input[name=password]').fill(login(role).password)
  await page.locator('form button[type=submit]').click()
}

// a login only counts for requests that come from our own site
const headers = { Origin: site }
const get = (api: APIRequestContext, path: string) => api.get(path, { headers })
const send = (api: APIRequestContext, method: 'PATCH' | 'POST' | 'DELETE', path: string, data: object = {}) => api.fetch(`/api${path}`, { method, headers, data })
const designId = async (slug: string) => (await (await get(contexts.owner.request, `/api/designs?where[slug][equals]=${slug}`)).json()).docs[0].id as number
const occasionId = async (slug: string) => (await (await get(contexts.owner.request, `/api/occasions?where[slug][equals]=${slug}`)).json()).docs[0].id as number

/** The site as any visitor sees it, asked again until it says what we expect ("within a minute"). */
const visitor = (request: APIRequestContext, path: string) => expect.poll(async () => (await request.get(path)).text(), { timeout: 60_000 })

test.beforeAll(async ({ browser }: { browser: Browser }) => {
  if (!process.env.DATABASE_URL?.endsWith('_test')) throw new Error('These tests need the practice database: run them with `pnpm check`.')
  for (const role of ['owner', 'admin'] as const) {
    contexts[role] = await browser.newContext({ baseURL: site })
    await offline(contexts[role])
  }
})
test.afterAll(async () => {
  for (const c of Object.values(contexts)) await c.close()
})

test('nobody can make themselves the first owner', async ({ request }) => {
  for (const path of ['/staff', '/staff/first-register']) {
    const r = await send(request, 'POST', path, { email: 'thief@test.invalid', password: 'a long enough password', name: 'Thief', role: 'owner' })
    expect(r.status(), path).toBe(403)
  }
})

test('no password reset by email: there is no email', async ({ request }) => {
  expect((await send(request, 'POST', '/staff/forgot-password', { email: login('owner').email })).status()).toBe(403)
})

test('a password alone opens nothing', async () => {
  const api = contexts.owner.request
  expect((await send(api, 'POST', '/staff/login', login('owner'))).status()).toBe(200)
  expect((await (await get(api, '/api/staff/two-step')).json()).state).toBe('setup')
  for (const c of ['designs', 'occasions', 'orders', 'payments', 'requests', 'photos', 'drafts', 'tries', 'invitations', 'replies', 'globals/custom-touch', 'staff', 'changes', 'login-checks', 'globals/prices']) expect((await get(api, `/api/${c}`)).status(), c).toBe(403)
  expect((await send(api, 'POST', '/globals/prices', { complete: 1 })).status()).toBe(403)
  await send(api, 'POST', '/staff/logout')
})

for (const role of ['owner', 'admin'] as const) {
  test(`the ${role} sets up two-step login on the first visit`, async () => {
    const page = await contexts[role].newPage()
    await password(page, role)
    await expect(page.getByRole('heading', { name: 'protect your login' })).toBeVisible()
    await page.getByText('on this phone? add it by hand').click()
    secrets[role] = (await page.locator('.gate code').innerText()).replace(/\s/g, '')
    await page.getByLabel('6-digit code').fill('000000')
    await page.getByRole('button', { name: 'continue' }).click()
    await expect(page.getByRole('alert').filter({ hasText: 'isn’t right' })).toBeVisible()
    await page.getByLabel('6-digit code').fill(await freshCode(role))
    await page.getByRole('button', { name: 'continue' }).click()
    await expect(page.getByRole('link', { name: /designs/ }).first()).toBeVisible()
    await page.close()
  })
}

test('the next login asks for the code, never shows the secret again, and a code works once', async ({ browser }) => {
  const c = await browser.newContext({ baseURL: site })
  await offline(c)
  const page = await c.newPage()
  await password(page, 'admin')
  await expect(page.getByRole('heading', { name: 'enter your code' })).toBeVisible()
  expect((await send(c.request, 'POST', '/staff/two-step/start')).status()).toBe(409)
  const used = codeFor(secrets.admin, lastStep.admin)
  expect((await send(c.request, 'POST', '/staff/two-step/confirm', { code: used })).status()).toBe(400)
  expect((await send(c.request, 'POST', '/staff/two-step/confirm', { code: await freshCode('admin') })).status()).toBe(200)
  expect((await get(c.request, '/api/designs')).status()).toBe(200)
  await c.close()
})

test('the partner changes a price and the site shows it within a minute', async ({ request }) => {
  const page = await contexts.admin.newPage()
  await page.goto('/admin/globals/prices')
  const set = page.locator('input[name=complete]')
  await expect(set).toHaveValue('499')

  await set.fill('700')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.locator('.payload-toast-container').getByText(/must cost less than its pieces bought one by one/)).toBeVisible()

  await set.fill('549')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.getByText(/updated successfully/i).first()).toBeVisible()
  await visitor(request, '/').toContain('549')
  await visitor(request, '/ph/templates/blush-letter').toContain('549')
  await visitor(request, '/ph/faq').toContain('549')
  expect(/(?<![\d.])499(?!\d)/.test(await (await request.get('/')).text()), 'the old price is still somewhere').toBe(false)

  await set.fill('499')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await visitor(request, '/').toContain('499')
  await page.close()
})

test('a hidden design leaves the site, but an order made with it keeps working', async ({ page, context, request }) => {
  await offline(context)
  const id = await designId('blush-letter')
  expect((await send(contexts.admin.request, 'PATCH', `/designs/${id}`, { visible: false })).status()).toBe(200)
  await visitor(request, '/ph/templates').not.toContain('/ph/templates/blush-letter')
  await visitor(request, '/ph/debut').not.toContain('/ph/templates/blush-letter')
  await expect.poll(async () => (await request.get('/ph/templates/blush-letter')).status(), { timeout: 60_000 }).toBe(404)

  await page.goto('/ph/create/blush-letter')
  await expect(page.getByText('this design isn’t available right now')).toBeVisible()

  await page.evaluate(() =>
    localStorage.setItem('starlit:order:INV-7K3Q', JSON.stringify({ code: 'INV-7K3Q', id: '7k3q', token: 'p9x2mf4t', template: 'blush-letter', product: 'complete', rsvpPlus: false, slug: 'bea-test', name: 'Grace Santos', mobile: '9171234567', email: '', total: 499, createdAt: new Date().toISOString(), status: 'delivered', deliveredAt: new Date().toISOString() })),
  )
  await page.goto('/o/7k3q-p9x2mf4t')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('ready')
  await page.goto('/ph/create/blush-letter')
  await expect(page.getByText('this design isn’t available right now')).toHaveCount(0)

  expect((await send(contexts.admin.request, 'PATCH', `/designs/${id}`, { visible: true })).status()).toBe(200)
  await visitor(request, '/ph/templates').toContain('/ph/templates/blush-letter')
})

test('an occasion hides outside its season, and comes back', async ({ request }) => {
  const id = await occasionId('parties')
  const now = Number(new Intl.DateTimeFormat('en', { timeZone: 'Asia/Manila', month: 'numeric' }).format(new Date()))
  const other = String((now % 12) + 1)
  const patch = (data: object) => send(contexts.admin.request, 'PATCH', `/occasions/${id}`, data)
  expect((await patch({ seasonFrom: other, seasonUntil: null })).status(), 'one month is not a season').toBe(400)
  expect((await patch({ seasonFrom: other, seasonUntil: other })).status()).toBe(200)
  await visitor(request, '/ph/templates').not.toContain('/ph/templates/parol-nights')
  await visitor(request, '/').not.toContain('href="/ph/parties"')
  expect((await patch({ seasonFrom: String(now), seasonUntil: String(now) })).status()).toBe(200)
  await visitor(request, '/ph/templates').toContain('/ph/templates/parol-nights')
  expect((await patch({ seasonFrom: null, seasonUntil: null })).status()).toBe(200)
})

test('words that would break an invitation are refused', async () => {
  const id = await designId('capiz-at-dusk')
  const words = (title: string) => send(contexts.admin.request, 'PATCH', `/designs/${id}`, { wording: { title } })
  expect((await words('a debut')).status()).toBe(400)
  expect((await words('{firts}’s debut for {name}')).status()).toBe(400)
  expect((await send(contexts.admin.request, 'PATCH', `/designs/${id}`, { name: 'x'.repeat(60) })).status()).toBe(400)
  const { doc } = await (await send(contexts.admin.request, 'PATCH', `/designs/${id}`, { slug: 'other', occasion: 'wedding', lists: [] })).json()
  expect([doc.slug, doc.occasion, doc.lists.length]).toEqual(['capiz-at-dusk', 'debut', 3])
})

test('an admin can’t do what only an owner may', async () => {
  const api = contexts.admin.request
  const { docs } = await (await get(contexts.owner.request, '/api/staff')).json()
  const [me, boss] = ['admin', 'owner'].map((r) => docs.find((d: { email: string }) => d.email === login(r as Role).email).id)
  expect((await (await get(api, '/api/staff')).json()).docs.map((d: { role: string }) => d.role)).toEqual(['admin'])
  expect((await send(api, 'POST', '/staff', { email: 'x@test.invalid', password: 'a long enough password', name: 'X', role: 'owner' })).status()).toBe(403)
  expect([403, 404]).toContain((await send(api, 'PATCH', `/staff/${boss}`, { name: 'Hacked' })).status())
  expect((await send(api, 'DELETE', `/staff/${boss}`)).status()).toBe(403)
  await send(api, 'PATCH', `/staff/${me}`, { role: 'owner', newPhone: true })
  expect((await (await get(contexts.owner.request, `/api/staff/${me}`)).json()).role).toBe('admin')
  expect((await get(api, '/api/designs')).status(), 'still signed in').toBe(200)
  for (const who of [api, contexts.owner.request]) {
    expect((await send(who, 'POST', '/changes', { who: 'me', what: 'x', where: 'y' })).status()).toBe(403)
    expect((await send(who, 'DELETE', '/changes/1')).status()).toBe(403)
    expect((await get(who, '/api/login-checks')).status()).toBe(403)
    expect((await send(who, 'DELETE', `/designs/${await designId('open-doors')}`)).status()).toBe(403)
  }
  const page = await contexts.admin.newPage()
  await page.goto('/admin/collections/staff/create')
  await expect(page.locator('input[name=password]')).toHaveCount(0)
  await page.close()
})

test('there is always an owner', async () => {
  const api = contexts.owner.request
  const { docs } = await (await get(api, '/api/staff?where[role][equals]=owner')).json()
  expect((await send(api, 'PATCH', `/staff/${docs[0].id}`, { role: 'admin' })).status()).toBe(400)
  expect((await send(api, 'DELETE', `/staff/${docs[0].id}`)).status()).toBe(400)
})

test('the log says who changed what', async () => {
  const page = await contexts.owner.newPage()
  await page.goto('/admin/collections/changes?limit=100')
  await expect(page.getByText('complete: 499 → 549').first()).toBeVisible()
  await expect(page.getByText('visible: yes → no').first()).toBeVisible()
  const { docs } = await (await get(contexts.owner.request, '/api/changes?limit=100')).json()
  const line = docs.find((d: { details?: string }) => d.details === 'complete: 499 → 549')
  expect([line.who, line.what, line.where]).toEqual(['Test Partner', 'changed', 'prices'])
  expect(JSON.stringify(docs)).not.toContain(secrets.owner)
  await page.close()
})

test('a lost phone: the owner lets them set it up again', async () => {
  const { docs } = await (await get(contexts.owner.request, `/api/staff?where[email][equals]=${login('admin').email}`)).json()
  expect((await send(contexts.owner.request, 'PATCH', `/staff/${docs[0].id}`, { newPhone: true })).status()).toBe(200)
  expect((await get(contexts.admin.request, '/api/designs')).status()).toBe(403)
  expect((await (await get(contexts.admin.request, '/api/staff/two-step')).json()).state).toBe('setup')
})

test('five wrong codes, then a pause', async () => {
  const api = contexts.admin.request
  await send(api, 'POST', '/staff/two-step/start')
  const tries = await Promise.all(Array.from({ length: 8 }, () => send(api, 'POST', '/staff/two-step/confirm', { code: '000000' })))
  expect(tries.map((r) => r.status()).sort()).toEqual([400, 400, 400, 400, 400, 429, 429, 429])
})

test('pictures: only pictures, and never one that is still in use', async ({ request }) => {
  const api = contexts.owner.request
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')
  const upload = (name: string, mimeType: string, buffer: Buffer) => api.post('/api/pictures', { headers, multipart: { file: { name, mimeType, buffer }, _payload: JSON.stringify({ alt: 'a dot' }) } })
  expect((await upload('bad.svg', 'image/svg+xml', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'))).status()).toBe(400)
  expect((await upload('page.png', 'image/png', Buffer.from('<html><script>alert(1)</script></html>'))).status()).toBe(400)
  const { doc } = await (await upload('dot.png', 'image/png', png)).json()
  const id = await occasionId('debut')
  expect((await send(api, 'PATCH', `/occasions/${id}`, { picture: doc.id })).status()).toBe(200)
  await visitor(request, '/').toContain(encodeURIComponent(doc.filename))
  expect((await send(api, 'DELETE', `/pictures/${doc.id}`)).status()).toBe(400)
  const html = await (await request.get('/')).text()
  const src = html.match(/\/_next\/image\?url=[^"&]*dot[^" ]*/)![0].replaceAll('&amp;', '&')
  expect((await request.get(src)).status(), 'the picture loads').toBe(200)
  await send(api, 'PATCH', `/occasions/${id}`, { picture: null })
  expect((await send(api, 'DELETE', `/pictures/${doc.id}`)).status()).toBe(200)
})

test('the admin asks nobody outside for anything, and fits a phone', async ({ browser }) => {
  const c = await browser.newContext({ baseURL: site, viewport: { width: 390, height: 844 }, storageState: await contexts.owner.storageState() })
  const asked: string[] = []
  await offline(c, asked)
  const page = await c.newPage()
  for (const path of ['/admin', '/admin/globals/prices', `/admin/collections/designs/${await designId('capiz-at-dusk')}`]) {
    await page.goto(path)
    await expect(page.locator('.gate')).toHaveCount(0)
    await expect(page.locator('main, form, .dashboard').first()).toBeVisible()
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(over, path).toBeLessThanOrEqual(1)
  }
  expect(asked).toEqual([])
  await c.close()
})
