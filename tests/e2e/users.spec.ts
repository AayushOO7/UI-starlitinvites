import { type Page } from '@playwright/test'
import { expect, seedOrder, test } from './helpers'

// The people in docs/users.md. Each test is something one of them came to do, or was let down by.

async function openInvite(page: Page, url: string) {
  await page.goto(url)
  await page.getByRole('button', { name: 'skip opening' }).click()
  await expect(page.locator('#rsvp')).toBeAttached()
}

const extras = async (page: Page) => {
  await expect(page.getByRole('navigation', { name: 'Editor steps' })).toBeVisible()
  await page.getByRole('navigation', { name: 'Editor steps' }).getByRole('button').last().click()
  await page.getByRole('button', { name: 'paste many names' }).click()
}
const people = (n: number) => Array.from({ length: n }, (_, i) => `Tito Number ${i + 1}`)
const roses = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('starlit:draft:capiz-at-dusk') ?? '{}').lists?.roses.names)

test('Grace pastes her 18 roses: all 18 are there, and no stranger’s family', async ({ page }) => {
  await page.goto('/ph/create/capiz-at-dusk')
  await extras(page)
  await page.locator('#paste-names').fill(people(18).join('\n'))
  await page.getByRole('button', { name: 'add 18 names' }).click()
  await expect.poll(() => roses(page)).toEqual(people(18))
})

test('Grace pastes 20 names for 18 roses: she is told, and the last two stay in the box', async ({ page }) => {
  await page.goto('/ph/create/capiz-at-dusk')
  await extras(page)
  await page.locator('#paste-names').fill(people(20).join('\n'))
  await expect(page.getByText('This list holds 18. 2 names won’t fit.')).toBeVisible()
  await page.getByRole('button', { name: 'add 18 names' }).click()
  await expect(page.locator('#paste-names')).toHaveValue('Tito Number 19\nTito Number 20')
})

test('Grace reads the terms at checkout without losing her place', async ({ page, context }) => {
  await page.goto('/ph/checkout?template=capiz-at-dusk')
  await page.locator('#co-name').fill('Grace Santos')
  const popup = context.waitForEvent('page')
  await page.locator('label:has(#co-consent)').getByRole('link', { name: 'refund policy' }).click()
  await (await popup).close()
  await expect(page.locator('#co-name')).toHaveValue('Grace Santos')
})

for (const design of ['capiz-at-dusk', 'blush-letter']) {
  test(`${design}: the opening keeps the date secret for the scratch reveal`, async ({ page }) => {
    await page.goto(`/ph/create/${design}/preview`)
    const opening = page.getByRole('dialog')
    await expect(opening).toContainText('Bea')
    await expect(opening).not.toContainText(/20\d\d/)
  })
}

test('Kat’s wedding has no scratch reveal, so its opening shows the date', async ({ page }) => {
  await page.goto('/kat-jomar-2027')
  await expect(page.getByRole('dialog')).toContainText(/20\d\d/)
  await expect(page.getByRole('dialog')).toContainText('together with their families')
})

test('Kat’s message to the family GC says it is a wedding', async ({ page }) => {
  await seedOrder(page, { template: 'pina-and-promise', status: 'delivered', deliveredAt: new Date().toISOString() })
  await page.goto('/o/7k3q-p9x2mf4t')
  await expect(page.getByRole('textbox').filter({ hasText: /invited to/ }).or(page.locator('textarea')).first()).toHaveValue(/Kat & Jomar’s wedding/)
})

test('Liza’s Christmas party speaks for the hosts, in letters you can read', async ({ page }) => {
  await page.goto('/ph/create/parol-nights/preview')
  const opening = page.getByRole('dialog')
  await expect(opening).toContainText('from your hosts')
  await expect(opening).not.toContainText(/family|stars/)
  // light writing on the dark red envelope
  const title = opening.getByText('from your hosts').locator('..')
  expect(await title.evaluate((el) => el.classList.contains('text-paper'))).toBe(true)
  await expect(opening.getByText('tap the seal to open')).toHaveClass(/text-paper/)
  await page.getByRole('button', { name: 'skip opening' }).click()
  await expect(page.locator('main')).not.toContainText('with love, the family')
})

test('Lola sends her reply: she sees the thank-you, and is not asked again', async ({ page }) => {
  await openInvite(page, '/bea-debut-2027')
  const rsvp = page.locator('#rsvp')
  await rsvp.getByLabel('first, who’s replying?').fill('Lola Cora & Lolo Ramon')
  await rsvp.locator('label').filter({ hasText: /count me in/ }).click()
  await rsvp.getByRole('checkbox').check()
  await rsvp.getByRole('button', { name: 'send my reply' }).click()
  await expect(rsvp.getByText(/replied as/)).toBeInViewport({ ratio: 1 })
  await expect(rsvp).toContainText('party of 2') // two names, two seats, without counting
  await page.getByRole('link', { name: 'Back to the top' }).click()
  await expect(page.locator('h1')).toBeInViewport()
  await expect(page.getByRole('link', { name: 'reply to the invitation' })).toHaveCount(0)
})

test('Lola can read it: nothing on the invitation is smaller than 13 px', async ({ page }) => {
  await openInvite(page, '/kat-jomar-2027')
  const small = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('main *')]
      .filter((e) => !e.closest('[aria-hidden=true], .sr-only') && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()))
      .filter((e) => parseFloat(getComputedStyle(e).fontSize) < 13)
      .map((e) => e.textContent!.trim().slice(0, 40)),
  )
  expect(small).toEqual([])
})

test.describe('in Dubai', () => {
  test.use({ timezoneId: 'Asia/Dubai' })
  test('Carlo sees Philippine time and his own, and can say no warmly', async ({ page }) => {
    await openInvite(page, '/kat-jomar-2027')
    await expect(page.locator('main')).toContainText('3:00pm Philippine time · 11:00am where you are')
    const rsvp = page.locator('#rsvp')
    await rsvp.getByLabel('first, who’s replying?').fill('Carlo Mendoza')
    await rsvp.locator('label').filter({ hasText: /sending love/ }).click()
    await expect(rsvp.getByRole('button', { name: /can’t wait/ })).toHaveCount(0)
    await rsvp.getByRole('button', { name: '+ congratulations!' }).click()
  })
})

test('the partner can tell from the message alone who paid, and for what', async ({ page }) => {
  await seedOrder(page)
  await page.goto('/ph/pay/INV-7K3Q')
  const href = decodeURIComponent((await page.getByRole('link', { name: /I’ve paid/ }).first().getAttribute('href'))!.replace(/\+/g, ' '))
  for (const part of ['INV-7K3Q', 'Grace Santos', 'complete set', '₱499']) expect(href.toLowerCase()).toContain(part.toLowerCase())
})
