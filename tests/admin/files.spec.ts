import { spawn, type ChildProcess } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, renameSync } from 'node:fs'
import path from 'node:path'
import { expect, request, test, type APIRequestContext, type Browser, type BrowserContext } from '@playwright/test'
import { db, draft, headers, n, offline, order, phone, post, reference, signIn, site } from './helpers'

// Section 4 for real: the partner confirms a payment, the file maker makes the files, the customer
// downloads them. The file maker here is the real one, with a reel of 1.5 seconds and short waits.
test.describe.configure({ mode: 'serial', timeout: 120_000 })

let desk: BrowserContext
let visitor: APIRequestContext
const makers: ChildProcess[] = []

/** Starts a file maker the way the server does, as a program of its own. */
function startMaker() {
  const p = spawn('node', ['scripts/cms.mjs', 'run', 'scripts/worker.mts'], { env: { ...process.env, WORKER: 'practice' }, detached: true, stdio: ['ignore', 'pipe', 'inherit'] })
  let said = ''
  p.stdout!.on('data', (d: Buffer) => (said += d))
  makers.push(p)
  return { p, said: () => said, ready: () => expect.poll(() => said, { timeout: 90_000 }).toContain('ready (') }
}
/** Pulls the plug: no goodbye, its browser gone too. */
const unplug = (p: ChildProcess) => {
  if (p.exitCode === null && p.signalCode === null) process.kill(-p.pid!, 'SIGKILL')
}

type View = { status: string; product: string; total: number; slug: string | null; late?: boolean; remaking?: boolean; making?: string[]; files?: { kind: string; bytes: number }[]; fixesUsed: number; deliveredAt?: string; open?: { kind: string; link: string; total: number } }
const place = async (patch: object = {}) => {
  const res = await post(visitor, '/shop/orders', order(patch))
  expect(res.status(), await res.text()).toBe(200)
  const o = (await res.json()).order as { code: string; id: string; token: string; total: number; slug: string }
  return { ...o, link: `${o.id}-${o.token}` }
}
const look = async (link: string) => (await (await visitor.get(`/api/shop/orders/${link}`)).json()).order as View
const idOf = (link: string) => Number(db(`select id from orders where code = 'INV-${link.slice(0, 4).toUpperCase()}'`))
const confirm = async (link: string, received: number) => {
  const res = await post(desk.request, `/desk/${idOf(link)}/confirm`, { reference: reference(), received })
  expect(res.status(), await res.text()).toBe(200)
}
const paid = async (patch: object = {}, total = 499) => {
  const o = await place({ seen: total, ...patch })
  await confirm(o.link, total)
  return o
}
const file = (link: string, kind: string, more: object = {}) => visitor.get(`/api/shop/orders/${link}/files/${kind}`, more)
const delivered = (link: string) => expect.poll(async () => { const o = await look(link); return `${o.status}${o.remaking ? ' remaking' : ''}` }, { timeout: 90_000 }).toBe('delivered')
const print = async (link: string, kind = 'feed') => createHash('sha1').update(await (await file(link, kind)).body()).digest('hex')

test.beforeAll(async ({ browser }: { browser: Browser }) => {
  desk = await browser.newContext(phone)
  visitor = await request.newContext({ baseURL: site })
  await offline(desk)
  await signIn(desk.request, 'files')
})
test.afterAll(async () => {
  makers.forEach(unplug)
  await Promise.all([desk.close(), visitor.dispose()])
})

let kat: Awaited<ReturnType<typeof place>>
let maker: ReturnType<typeof startMaker>

test('nobody gets a file before the payment is confirmed', async () => {
  kat = await place()
  for (const kind of ['feed', 'story', 'reel', 'print']) expect((await file(kat.link, kind)).status()).toBe(404)
  await post(visitor, `/shop/orders/${kat.link}/paid`)
  expect((await file(kat.link, 'feed')).status()).toBe(404)
  // and the queue stays empty: saying "I've paid" makes nothing
  expect(db(`select count(*) from jobs where order_id = ${idOf(kat.link)}`)).toBe('0')
  expect((await visitor.get('/api/files')).status()).toBe(403)
  expect((await visitor.get('/api/jobs')).status()).toBe(403)
})

test('confirmed: the files are made, and arrive on a phone that has the link', async ({ browser }) => {
  const his = await browser.newContext(phone)
  await offline(his)
  const page = await his.newPage()
  await confirm(kat.link, 499)
  await page.goto(`/o/${kat.link}`)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('making your')
  await expect(page.locator('main ol li')).toHaveCount(3)
  // paid, but still being made: nothing half-finished gets out
  expect((await file(kat.link, 'feed')).status()).toBe(404)
  maker = startMaker()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('your files are ready', { timeout: 100_000 })
  await expect(page.getByRole('link', { name: /feed · 4:5/ })).toContainText(/\d MB/)

  const download = page.waitForEvent('download')
  await page.getByRole('link', { name: /story · 9:16/ }).click()
  expect((await download).suggestedFilename()).toBe('trina-jom-story.png')
  // the invitation itself opens in Section 5: until then the page doesn't ask anyone to share a dead link
  await expect(page.locator('main')).toContainText('isn’t open for guests yet')
  await expect(page.locator('main')).not.toContainText('send this link to your')
  await his.close()
})

test('the four files are real, and only the private link opens them', async () => {
  const start = { feed: '89504e47', story: '89504e47', print: '25504446' }
  for (const [kind, magic] of Object.entries(start)) {
    const res = await file(kat.link, kind)
    expect(res.status()).toBe(200)
    expect((await res.body()).subarray(0, 4).toString('hex')).toBe(magic)
    expect(res.headers()['cache-control']).toContain('no-store')
  }
  // a phone fetches a video in pieces
  const piece = await file(kat.link, 'reel', { headers: { Range: 'bytes=4-7' } })
  expect(piece.status()).toBe(206)
  expect((await piece.body()).toString()).toBe('ftyp')

  const wrong = `${kat.link.slice(0, -1)}${kat.link.endsWith('a') ? 'b' : 'a'}`
  expect((await file(wrong, 'feed')).status()).toBe(404)
  expect((await file(kat.link, 'print/../../x')).status()).toBe(404)
  const stored = db(`select filename from files where order_id = ${idOf(kat.link)} and kind = 'feed'`)
  expect((await visitor.get(`/api/files/file/${stored}`)).status()).toBe(403)
  expect(db(`select string_agg(details, ' ') from changes where "where" = 'order · ${kat.code}'`)).toMatch(/paid → rendering|rendering → delivered/)
})

test('one piece gets only its own files; a Live Invitation alone has none', async ({ browser }) => {
  const image = await paid({ product: 'image', slug: '' }, 49)
  const live = await paid({ product: 'live' }, 399)
  expect(await look(live.link)).toMatchObject({ status: 'delivered', files: [] })
  await delivered(image.link)
  expect((await look(image.link)).files!.map((f) => f.kind).sort()).toEqual(['feed', 'story'])
  expect((await file(image.link, 'reel')).status()).toBe(404)
  expect((await file(live.link, 'feed')).status()).toBe(404)
  // fixing a typo on an image shows the image, not the pieces they didn't buy
  const c = await browser.newContext(phone)
  const page = await c.newPage()
  await page.goto(`/o/${image.link}/fix`)
  await expect(page.getByRole('tab')).toHaveText(['Image'])
  await expect(page.getByText('made with starlitinvites.com')).toBeAttached() // as on the file: no QR code without a page
  await expect(page.getByRole('navigation', { name: 'Editor steps' }).getByRole('button')).toHaveText([/details/, /photos/, /look/])
  await c.close()
})

test('the plug is pulled halfway: the order isn’t lost, and nothing is made twice', async () => {
  unplug(maker.p)
  const o = await paid()
  const first = startMaker()
  await expect.poll(() => first.said(), { timeout: 90_000 }).toContain('feed in')
  unplug(first.p)
  expect((await look(o.link)).status).toBe('rendering')
  // two at once now: they share the work, one order each
  const other = await paid({ product: 'image', slug: '' }, 49)
  ;[maker] = [startMaker(), startMaker()]
  await Promise.all([delivered(o.link), delivered(other.link)])
  expect(db(`select count(*), count(distinct kind) from files where order_id = ${idOf(o.link)} and current`)).toBe('4|4')
  expect(db(`select tries, status from jobs where order_id = ${idOf(o.link)}`)).toBe('2|done')
  expect(db(`select tries from jobs where order_id = ${idOf(other.link)}`)).toBe('1')
  unplug(makers.at(-1)!)
})

test('it goes wrong three times: the partner sees it, helps, and the customer was told', async ({ browser }) => {
  const page = await (await browser.newContext({ baseURL: site })).newPage()
  await page.goto('/ph/faq')
  const real = Buffer.from((await page.evaluate(() => { const c = document.createElement('canvas'); c.width = c.height = 300; c.getContext('2d')!.fillRect(0, 0, 300, 300); return c.toDataURL('image/jpeg') })).split(',')[1], 'base64')
  const { src } = await (await visitor.post('/api/shop/photos', { headers: { ...headers, 'Content-Type': 'image/jpeg' }, data: real })).json()
  const d = draft('Baby Lucia', 'little-star')
  d.photos.hero = { src, zoom: 1, x: 0, y: 0 }
  const o = await place({ design: 'little-star', draft: d, product: 'image', slug: '', seen: 49 })
  const photos = process.env.PHOTOS_DIR ?? '.data/photos'
  const kept = path.join(photos, src.split('/').pop())
  expect(existsSync(kept)).toBe(true)
  renameSync(kept, `${kept}.away`)
  await confirm(o.link, 49)

  await expect.poll(async () => (await look(o.link)).late, { timeout: 60_000 }).toBe(true)
  await page.goto(`/o/${o.link}`)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('taking a little longer')
  await expect(page.locator('main')).toContainText('full refund')
  expect(db(`select tries, status from jobs where order_id = ${idOf(o.link)}`)).toBe('3|failed')
  await page.context().close()

  renameSync(`${kept}.away`, kept)
  const hers = await desk.newPage()
  await hers.goto('/admin')
  await hers.getByRole('link', { name: /paid order(s)? ha(s|ve) no files yet/ }).click()
  const card = hers.locator(`[data-order="${o.code}"]`)
  await expect(card).toContainText('files failed')
  await expect(card).toContainText('One of the customer’s photos is missing')
  await card.getByRole('button', { name: 'make the files again' }).click()
  await card.getByRole('button', { name: 'yes, make them again' }).click()
  await expect(card.getByRole('status')).toContainText('being made again')
  await delivered(o.link)
  await hers.goto('/admin/payments?show=help')
  await expect(hers.locator('.desk')).toContainText('Every paid order has its files.')
  await hers.close()
})

test('two free fixes from the order page, then ₱49, and nothing changes before that is paid', async ({ browser }) => {
  const phoneOfKat = await browser.newContext(phone)
  await offline(phoneOfKat)
  const page = await phoneOfKat.newPage()
  const before = await print(kat.link)
  const change = async (name: string) => {
    await page.goto(`/o/${kat.link}/fix`)
    await page.locator('#field-name').fill(name)
    await page.getByRole('button', { name: 'make my new files' }).click()
    await expect(page.getByRole('dialog', { name: 'read it once more.' })).toContainText(name)
  }
  await page.goto(`/o/${kat.link}`)
  await expect(page.locator('main')).toContainText('2 free fixes left')
  await page.getByRole('link', { name: 'fix a typo' }).click()
  await expect(page).toHaveURL(/\/fix$/)
  // changing nothing doesn't cost a fix
  await page.getByRole('button', { name: 'make my new files' }).click()
  await page.getByRole('button', { name: 'go on editing' }).click()

  await change('Trina & Jomar')
  await page.getByRole('button', { name: 'yes, make my new files' }).click()
  await expect(page).toHaveURL(`/o/${kat.link}`)
  await expect(page.locator('main')).toContainText('Making your new files')
  await expect(page.getByRole('link', { name: /feed · 4:5/ })).toHaveCount(0) // not the old ones with the typo
  await expect(page.getByRole('link', { name: /feed · 4:5/ })).toBeVisible({ timeout: 60_000 })
  expect(await print(kat.link)).not.toBe(before)
  await expect(page.locator('main')).toContainText('1 free fix left')
  expect(db(`select count(*) from files where order_id = ${idOf(kat.link)}`)).toBe('4') // the old ones are gone

  await change('Trina & Jomari')
  await page.getByRole('button', { name: 'yes, make my new files' }).click()
  await expect(page).toHaveURL(`/o/${kat.link}`)
  await delivered(kat.link)
  const second = await print(kat.link)

  // the third costs ₱49, whatever the browser says
  const d = draft('Trina & Jo', 'pina-and-promise')
  expect((await post(visitor, `/shop/orders/${kat.link}/fix`, { draft: d })).status()).toBe(409)
  expect((await post(visitor, `/shop/orders/${kat.link}/rerender`, { draft: d, seen: 1 })).status()).toBe(409)
  await change('Trina & Joaquin')
  await page.getByRole('button', { name: 'pay ₱49 with GCash' }).click()
  await expect(page).toHaveURL(/\/ph\/pay\//)
  await expect(page.locator('main')).toContainText('₱49')
  await expect(page.locator('main')).toContainText(`new files for ${kat.code}`)
  const extra = page.url().split('/').pop()!
  await page.goto(`/o/${kat.link}`)
  await expect(page.locator('main')).toContainText('Not paid yet')
  await post(visitor, `/shop/orders/${extra}/paid`)
  expect(await print(kat.link)).toBe(second)

  const hers = await desk.newPage()
  await hers.goto('/admin/payments')
  const card = hers.locator(`[data-order="INV-${extra.slice(0, 4).toUpperCase()}"]`)
  await expect(card).toContainText('Trina & Jomari → Trina & Joaquin')
  await card.getByRole('button', { name: 'the money arrived' }).click()
  await card.getByLabel('amount that arrived in GCash').fill('49')
  await card.getByLabel('GCash reference number').fill(reference())
  await card.getByRole('button', { name: 'confirm the payment' }).click()
  await expect(card.getByRole('status')).toContainText('is paid')
  await hers.close()
  await delivered(kat.link)
  expect(await print(kat.link)).not.toBe(second)
  expect(await look(kat.link)).toMatchObject({ fixesUsed: 2, total: 499 })
  // the small order leads back to the real one
  await page.goto(`/o/${extra}`)
  await expect(page).toHaveURL(`/o/${kat.link}`)
  await phoneOfKat.close()
})

test('48 hours later the free fixes are over', async () => {
  const o = await paid({ product: 'image', slug: '' }, 49)
  await delivered(o.link)
  db(`update orders set delivered_at = now() - interval '49 hours' where code = '${o.code}'`)
  const res = await post(visitor, `/shop/orders/${o.link}/fix`, { draft: draft('Trina & Jomar') })
  expect(res.status()).toBe(409)
  expect(await res.json()).toMatchObject({ paid: true })
})

test('from an image to the complete set, for the difference', async ({ browser }) => {
  const o = await paid({ product: 'image', slug: '', draft: draft('Mia & Paolo') }, 49)
  await delivered(o.link)
  const credit = await print(o.link)
  const c = await browser.newContext(phone)
  await offline(c)
  const page = await c.newPage()
  await page.goto(`/o/${o.link}`)
  await page.getByRole('button', { name: 'upgrade for ₱450' }).click()
  const sheet = page.getByRole('dialog', { name: 'pick your invitation link.' })
  await expect(sheet.locator('#co-slug-status')).toContainText('available')
  const slug = `mia-${n()}`
  await sheet.locator('#co-slug').fill(slug)
  await expect(sheet.locator('#co-slug-status')).toContainText('available')
  await sheet.getByRole('button', { name: 'pay ₱450 with GCash' }).click()
  await expect(page).toHaveURL(/\/ph\/pay\//)
  await expect(page.locator('main')).toContainText('₱450')
  const extra = page.url().split('/').pop()!
  // tapped twice: still one small order
  expect((await (await post(visitor, `/shop/orders/${o.link}/upgrade`, { slug, seen: 450 })).json()).order.token).toBe(extra.slice(5))
  await confirm(extra, 450)
  await delivered(o.link)
  const now = await look(o.link)
  expect(now).toMatchObject({ product: 'complete', slug, fixesUsed: 0 })
  expect(now.files!.map((f) => f.kind).sort()).toEqual(['feed', 'print', 'reel', 'story'])
  expect(await print(o.link)).not.toBe(credit) // a QR code instead of our small credit
  expect(db(`select order_id from invitations where slug = '${slug}'`)).toBe(String(idOf(o.link)))
  await page.goto(`/o/${o.link}`)
  await expect(page.getByRole('link', { name: /5×7 in/ })).toBeVisible()
  await c.close()
})

test('the design changes later: files made again are exactly the same', async () => {
  const o = await paid({ product: 'image', slug: '' }, 49)
  await delivered(o.link)
  const [feed, story] = [await print(o.link), await print(o.link, 'story')]
  // the partner gives the design other colours and words
  const design = (await (await desk.request.get('/api/designs?where[slug][equals]=pina-and-promise', { headers })).json()).docs[0]
  const patch = async (data: object) => expect((await desk.request.patch(`/api/designs/${design.id}`, { headers, data })).status()).toBe(200)
  await patch({ palettes: ['sky-pearl'], wording: { ...design.wording, kicker: 'a wedding, finally' } })
  try {
    const res = await post(desk.request, `/desk/${idOf(o.link)}/again`)
    expect(res.status(), await res.text()).toBe(200)
    await delivered(o.link)
    expect([await print(o.link), await print(o.link, 'story')]).toEqual([feed, story])
  } finally {
    await patch({ palettes: design.palettes, wording: design.wording })
  }
})

test('refunded: files and link stop working', async ({ browser }) => {
  const o = await paid({ product: 'image', slug: '' }, 49)
  await delivered(o.link)
  const hers = await desk.newPage()
  await hers.goto(`/admin/payments?q=${o.code}`)
  const card = hers.locator(`[data-order="${o.code}"]`)
  await card.getByText('something else').click()
  await card.getByRole('button', { name: 'I refunded this' }).click()
  await expect(card.getByLabel('amount you sent back')).toHaveValue('49')
  await card.getByLabel('GCash reference number').fill(reference())
  await card.getByRole('button', { name: 'yes, I sent it back' }).click()
  await expect(card.getByRole('status')).toContainText('marked as refunded')
  await hers.close()
  expect((await file(o.link, 'feed')).status()).toBe(404)
  expect(db(`select count(*) from files where order_id = ${idOf(o.link)}`)).toBe('0')
  const c = await browser.newContext(phone)
  const page = await c.newPage()
  await page.goto(`/o/${o.link}`)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('was refunded')
  expect((await post(visitor, `/shop/orders/${o.link}/fix`, { draft: draft('Trina & Jomar') })).status()).toBe(409)
  await c.close()
})

test('30 days after delivery the photos are deleted, and the files stay', async ({ browser }) => {
  const shot = await (await browser.newPage()).screenshot({ type: 'jpeg' })
  const send = async () => (await (await visitor.post('/api/shop/photos', { headers: { ...headers, 'Content-Type': 'image/jpeg' }, data: shot })).json()).src as string
  const d = draft('Lia & Marco')
  d.photos.hero = { src: await send(), zoom: 1, x: 0, y: 0 }
  const [image, set] = [await paid({ product: 'image', slug: '', draft: d }, 49), await paid({ draft: { ...d, photos: { ...d.photos, hero: { ...d.photos.hero!, src: await send() } } } })]
  await Promise.all([delivered(image.link), delivered(set.link)])
  db(`update orders set delivered_at = now() - interval '31 days' where code in ('${image.code}', '${set.code}'); delete from tries`)
  await send() // the next photo that arrives also tidies up
  await expect.poll(() => db(`select photos_gone from orders where code = '${image.code}'`)).toBe('t')
  await expect.poll(async () => (await visitor.get(d.photos.hero!.src)).status()).not.toBe(200)
  expect((await file(image.link, 'feed')).status()).toBe(200)
  // a complete set still shows them on its page
  expect(db(`select photos_gone from orders where code = '${set.code}'`)).toBe('f')
  const c = await browser.newContext({ ...phone })
  const page = await c.newPage()
  await page.goto(`/o/${image.link}`)
  await expect(page.getByAltText('Your feed image')).toBeVisible()
  await c.close()
})

test('nothing half-made is left behind', async () => {
  await expect.poll(() => db(`select count(*) from files where current is not true`)).toBe('0')
  const kept = readdirSync(process.env.FILES_DIR ?? '.data/files').length
  expect(kept).toBeGreaterThanOrEqual(Number(db('select count(*) from files')))
})
