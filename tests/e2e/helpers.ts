import { expect, test as base, type Page } from '@playwright/test'

export const designs = [
  'capiz-at-dusk', 'blush-letter', 'pina-and-promise', 'golden-hour', 'sampaguita-morning', 'little-star', 'banderitas-sa-bakuran', 'parol-nights', 'open-doors',
] as const

/** Every test runs offline from the outside world, and fails if the page throws or logs an error. */
export const test = base.extend<{ problems: string[] }>({
  problems: [
    async ({ context, page }, use) => {
      const problems: string[] = []
      // every test is its own visitor, so the server's limits per visitor don't add up over a run
      await context.setExtraHTTPHeaders({ 'cf-connecting-ip': `test-${Math.random()}` })
      // Messenger, maps, calendars: never really contacted.
      await context.route((url) => url.hostname !== 'localhost', (route) => route.fulfill({ status: 200, contentType: 'text/html', body: '<p>outside</p>' }))
      await context.route('**/_vercel/**', (route) => route.fulfill({ status: 200, contentType: 'text/javascript', body: '' }))
      page.on('pageerror', (e) => problems.push(`page error: ${e.message}`))
      page.on('console', (m) => {
        if (m.type() !== 'error') return
        // a page that is meant to be a 404 logs its own 404
        if (/status of 404/.test(m.text()) && m.location().url === page.url()) return
        // our server saying "not found" or "taken" is an answer, not a fault
        if (/status of 4\d\d/.test(m.text()) && new URL(m.location().url).pathname.startsWith('/api/shop/')) return
        problems.push(`console: ${m.text()} ${m.location().url}`)
      })
      await use(problems)
      expect(problems, 'errors on the page').toEqual([])
    },
    { auto: true },
  ],
})
export { expect }

export async function noSidewaysScroll(page: Page) {
  const { wide, view } = await page.evaluate(() => ({ wide: document.documentElement.scrollWidth, view: document.documentElement.clientWidth }))
  expect(wide, 'the page scrolls sideways').toBeLessThanOrEqual(view + 1)
}

export type SavedOrder = Record<string, unknown>
export const hoursAgo = (h: number) => new Date(Date.now() - h * 36e5).toISOString()

/** Put an order on this device, as if it had been placed earlier. */
export async function seedOrder(page: Page, patch: SavedOrder = {}) {
  const order = {
    code: 'INV-7K3Q', id: '7k3q', token: 'p9x2mf4t', template: 'capiz-at-dusk', product: 'complete', rsvpPlus: false, slug: 'bea-test', name: 'Grace Santos',
    mobile: '9171234567', email: '', total: 499, createdAt: hoursAgo(0), status: 'awaiting-payment', ...patch,
  }
  await page.addInitScript((o) => {
    if (sessionStorage.getItem('seeded')) return
    sessionStorage.setItem('seeded', '1')
    localStorage.setItem(`starlit:order:${o.code}`, JSON.stringify(o))
  }, order as { code: string })
}

export const savedOrder = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('starlit:order:INV-7K3Q') ?? 'null'))
/** With a database the server keeps the orders; without one they stay on the device, always as INV-7K3Q. */
export const real = !!process.env.DATABASE_URL
export const anyPayUrl = real ? /\/ph\/pay\/[a-z0-9]{4}-[a-z0-9]{16}$/ : /\/ph\/pay\/INV-7K3Q$/

/** The order just placed at checkout, once the pay page is open. */
export async function placedOrder(page: Page): Promise<SavedOrder & { code: string }> {
  await expect(page).toHaveURL(anyPayUrl)
  if (!real) return savedOrder(page)
  const res = await page.request.get(`/api/shop/orders/${page.url().split('/').pop()}`)
  expect(res.status()).toBe(200)
  return (await res.json()).order
}
/** Did this device order anything? */
export const orderedAnything = (page: Page) => page.evaluate(() => Object.keys(localStorage).some((k) => /^starlit:(order|mine):/.test(k)))
export const payUrl = '/ph/pay/INV-7K3Q'
export const orderUrl = '/o/7k3q-p9x2mf4t'

/** A finished invitation on this device: every word is the host's own (none of our samples). */
export async function seedDraft(page: Page, patch: { fields?: Record<string, string> } & Record<string, unknown> = {}) {
  const day = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10)
  const names = { on: true, names: [] }
  const draft = {
    template: 'capiz-at-dusk', secondOn: false, lists: { roses: names, candles: names, treasures: names }, dressColors: [], ...patch,
    fields: { name: 'Isabel Cruz', line: 'is turning eighteen', hosts: '', date: day(120), time: '18:30', venue: 'Casa Real, Malolos', mapLink: '', message: '', rsvpBy: day(100), dressCode: '', ...patch.fields },
  }
  await page.addInitScript((d) => {
    if (sessionStorage.getItem('drafted')) return
    sessionStorage.setItem('drafted', '1')
    localStorage.setItem(`starlit:draft:${d.template}`, JSON.stringify(d))
  }, draft)
}

/** At "are these really yours?": say every sample word is right, then go on to checkout. */
export async function keepSamples(page: Page) {
  const sheet = page.locator('dialog[open]')
  await expect(sheet.getByRole('heading', { name: 'are these really yours?' })).toBeVisible()
  const keep = sheet.getByRole('button', { name: /^Keep the/ })
  for (let n = await keep.count(); n > 0; n--) {
    await keep.first().click()
    await expect(keep).toHaveCount(n - 1)
  }
  await sheet.getByRole('button', { name: 'continue to checkout' }).click()
}

/** Tap "I've paid"; Messenger opens in its own tab, which we close. */
export async function tapPaid(page: Page) {
  const link = page.getByRole('link', { name: /I’ve paid/ }).first()
  const href = decodeURIComponent((await link.getAttribute('href'))!.replace(/\+/g, ' '))
  const popup = page.context().waitForEvent('page')
  await link.click()
  await (await popup).close()
  return href
}

/** Everything you can tap or type in has a name a screen reader can say, and pictures have alt text. */
export async function everythingHasAName(page: Page) {
  const nameless = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('a[href], button, input:not([type=hidden]), select, textarea, [role=button], [role=tab], [role=radio], [role=switch]')]
      .filter((el) => !el.closest('[aria-hidden=true], [inert]') && el.checkVisibility())
      .filter((el) => {
        const by = (el.getAttribute('aria-labelledby') ?? '').split(' ').map((id) => (id && document.getElementById(id)?.textContent) || '').join('')
        const labels = [...((el as HTMLInputElement).labels ?? [])].map((l) => l.textContent).join('')
        const alt = [...el.querySelectorAll('img')].map((i) => i.alt).join('')
        const field = /INPUT|TEXTAREA|SELECT/.test(el.tagName)
        return !(el.getAttribute('aria-label') || by || labels || el.title || (!field && (el.textContent || alt)) || '').trim()
      })
      .map((el) => el.outerHTML.slice(0, 140)),
  )
  expect(nameless, 'controls without a label').toEqual([])
  expect(await page.locator('img:not([alt])').count(), 'pictures without alt text').toBe(0)
}
