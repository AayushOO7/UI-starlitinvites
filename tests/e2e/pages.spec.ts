import { type Page } from '@playwright/test'
import { designs, everythingHasAName, expect, noSidewaysScroll, orderUrl, payUrl, test } from './helpers'

// Every page opens, cleanly, at both sizes.
const pages = [
  '/', '/ph/debut', '/ph/christening', '/ph/birthday', '/ph/wedding', '/ph/parties', '/ph/templates', '/ph/templates?occasion=parties',
  ...designs.flatMap((d) => [`/ph/templates/${d}`, `/ph/create/${d}`, `/ph/create/${d}/preview`]),
  '/ph/checkout', '/ph/checkout?template=capiz-at-dusk', payUrl, `${payUrl}?upgrade=complete`, `${payUrl}?addon=rsvp-plus`, orderUrl,
  ...['overview', 'guests', 'edit', 'settings', 'plus'].map((t) => `${orderUrl}/dashboard#${t}`),
  '/ph/custom', '/ph/custom?template=golden-hour', '/ph/find-my-order', '/ph/faq', '/ph/legal/terms', '/ph/legal/refunds', '/ph/legal/privacy',
  '/bea-debut-2027', '/kat-jomar-2027', '/bea-debut-2027?preview=1',
]
const missing = ['/this-does-not-exist', '/ph/nope', '/admin', '/api', '/us', '/ph/templates/nope', '/ph/create/nope', '/ph/legal/nope']

const linksOk = new Map<string, number>() // checked once per worker

async function linksWork(page: Page) {
  const hrefs = await page.locator('a[href^="/"]').evaluateAll((as) => [...new Set(as.map((a) => a.getAttribute('href')!.split('#')[0] || '/'))])
  await Promise.all(
    hrefs.filter((h) => !linksOk.has(h)).map(async (h) => {
      linksOk.set(h, (await page.request.get(h)).status())
    }),
  )
  expect(hrefs.filter((h) => linksOk.get(h) !== 200), 'broken links').toEqual([])
}

for (const path of pages) {
  test(`${path} opens cleanly`, async ({ page }) => {
    const res = await page.goto(path)
    expect(res!.status()).toBe(200)
    await expect(page.locator('h1').first()).toBeAttached()
    await page.waitForLoadState('networkidle')
    await expect(page).toHaveTitle(/starlit|·/i)
    await noSidewaysScroll(page)

    // words the site must never use (Block A): other ways to pay, accounts, the old brand
    const text = await page.locator('body').innerText()
    expect(text).not.toMatch(/\b(maya|paymaya|credit card|VAT|subscri\w+|sign[- ]?up|log[- ]?in|paanyaya|undefined|NaN)\b/i)
    if (!path.includes('/legal/')) expect(text).not.toMatch(/lorem ipsum/i) // legal wording: placeholder until reviewed

    await everythingHasAName(page)

    await linksWork(page)

    const anchors = await page.locator('a[href^="#"]').evaluateAll((as) => as.map((a) => a.getAttribute('href')!.slice(1)).filter((id) => id && !document.getElementById(id)))
    expect(anchors, 'links to a missing section').toEqual([])
  })
}

for (const path of missing) {
  test(`${path} is a friendly 404`, async ({ page }) => {
    const res = await page.goto(path)
    expect(res!.status()).toBe(404)
    await expect(page.locator('h1')).toContainText('wandered off')
    await noSidewaysScroll(page)
    await everythingHasAName(page)
    await linksWork(page)
    await page.getByRole('link', { name: 'see the designs' }).click()
    await expect(page).toHaveURL('/ph/templates')
  })
}
