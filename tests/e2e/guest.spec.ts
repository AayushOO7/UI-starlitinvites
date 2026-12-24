import { type Page } from '@playwright/test'
import { designs, everythingHasAName, expect, noSidewaysScroll, test } from './helpers'

const guestUrl = '/bea-debut-2027'
async function enter(page: Page, url = guestUrl) {
  await page.goto(url)
  await page.getByRole('button', { name: 'skip opening' }).click()
  await expect(page.locator('#rsvp')).toBeAttached()
}
const rsvp = (page: Page) => page.locator('#rsvp')

async function reply(page: Page, name: string, choice: RegExp) {
  const form = rsvp(page)
  await form.getByLabel('first, who’s replying?').fill(name)
  await form.locator('label').filter({ hasText: choice }).click()
}
async function send(page: Page) {
  await rsvp(page).getByRole('checkbox').check()
  await rsvp(page).getByRole('button', { name: 'send my reply' }).click()
}

for (const url of [guestUrl, '/kat-jomar-2027']) {
  test(`${url}: the envelope or doors open with one tap`, async ({ page }) => {
    await page.goto(url)
    await page.getByRole('button', { name: /^Open the invitation/ }).click()
    await expect(page.getByRole('button', { name: 'skip opening' })).toBeHidden({ timeout: 15_000 })
    await expect(page.locator('h1')).toBeVisible()
  })
}

// one design per kind of opening: letter, doors, envelope
for (const url of [guestUrl, '/kat-jomar-2027', '/ph/create/little-star/preview', '/ph/create/banderitas-sa-bakuran/preview']) {
  test(`${url}: the whole opening fits on the screen`, async ({ page }) => {
    await page.goto(url)
    const opening = page.getByRole('dialog')
    await expect(opening.getByRole('button', { name: /^Open the invitation/ })).toBeInViewport({ ratio: 0.95 })
    await expect(opening.getByText(/tap (the seal )?to open/)).toBeInViewport({ ratio: 1 })
    await expect(opening.getByText(/binyag|birthday|debut|Kat/).filter({ visible: true }).first()).toBeInViewport({ ratio: 1 })
  })
}

test('scratching the heart reveals the date', async ({ page }) => {
  await enter(page)
  const section = page.getByRole('region', { name: 'Scratch to reveal the date' })
  await section.scrollIntoViewIfNeeded()
  const canvas = section.locator('canvas')
  await expect(canvas).toBeVisible()
  await expect(section.getByText(/days to go/)).toBeHidden()
  await canvas.scrollIntoViewIfNeeded()
  await page.waitForTimeout(800) // the foil is painted as it scrolls in
  const box = (await canvas.boundingBox())!
  await page.mouse.move(box.x + 5, box.y + 5)
  await page.mouse.down()
  for (let y = 10; y < box.height; y += 18) {
    await page.mouse.move(box.x + 5, box.y + y, { steps: 2 })
    await page.mouse.move(box.x + box.width - 5, box.y + y, { steps: 8 })
  }
  await page.mouse.up()
  await expect(section.getByText(/days? to go/)).toBeVisible()
})

test('"reveal it for me" works too', async ({ page }) => {
  await enter(page)
  await page.getByRole('button', { name: 'reveal it for me' }).click()
  await expect(page.getByRole('region', { name: 'Scratch to reveal the date' }).getByText(/days? to go/)).toBeVisible()
})

test('a guest replies, comes back, and changes the reply', async ({ page }) => {
  await enter(page)
  await reply(page, 'Tita Cora Reyes', /count me in/)
  await expect(rsvp(page)).toContainText('hi, Tita Cora')
  await rsvp(page).getByRole('button', { name: 'One grown-up more' }).click()
  await send(page)
  await expect(rsvp(page)).toContainText('Tita Cora Reyes · party of 2')

  await enter(page) // opens the link again tomorrow
  await expect(rsvp(page)).toContainText('Tita Cora Reyes · party of 2')
  await rsvp(page).getByRole('button', { name: 'change my reply' }).click()
  await rsvp(page).locator('label').filter({ hasText: /sending love/ }).click()
  await expect(rsvp(page).getByText('how many in your party?')).toBeHidden()
  await send(page)
  await expect(rsvp(page)).toContainText('replied as Tita Cora Reyes')
  await expect(rsvp(page)).not.toContainText('party of')

  // and can come after all, counting at least themselves
  await enter(page)
  await rsvp(page).getByRole('button', { name: 'change my reply' }).click()
  await rsvp(page).locator('label').filter({ hasText: /count me in/ }).click()
  await send(page)
  await expect(rsvp(page)).toContainText('party of 1')
})

test('a reply needs a name, an answer and consent', async ({ page }) => {
  await enter(page)
  await rsvp(page).getByRole('button', { name: 'send my reply' }).click()
  await expect(rsvp(page)).toContainText('Type your name first')
  await expect(rsvp(page)).toContainText('Pick a reply.')
  await rsvp(page).locator('label').filter({ hasText: /count me in/ }).click()
  await expect(rsvp(page).getByRole('radio', { name: /count me in/ })).not.toBeChecked()
  await reply(page, 'Jun', /count me in/)
  await rsvp(page).getByRole('button', { name: 'send my reply' }).click()
  await expect(rsvp(page)).not.toContainText('replied as')
})

test('the party can’t be bigger than the host allows', async ({ page }) => {
  await enter(page)
  await reply(page, 'Jun', /try my best/)
  const more = rsvp(page).getByRole('button', { name: 'One grown-up more' })
  for (let i = 0; i < 3; i++) await more.click()
  await expect(more).toBeDisabled()
  await expect(rsvp(page).getByRole('button', { name: 'One kid more' })).toBeDisabled()
  await expect(rsvp(page).locator('output')).toHaveText(['4', '0'])
})

test('a preview takes no replies', async ({ page }) => {
  await enter(page, `${guestUrl}?preview=1`)
  await expect(rsvp(page)).toContainText('This is a preview')
  await expect(rsvp(page).getByRole('button', { name: 'send my reply' })).toBeDisabled()
})

for (const design of designs) {
  test(`${design}: the full preview opens and shows the sample`, async ({ page }) => {
    await page.goto(`/ph/create/${design}/preview`)
    await page.getByRole('button', { name: 'skip opening' }).click()
    await expect(page.locator('h1')).toBeVisible()
    await expect(rsvp(page)).toContainText('This is a preview')
    await everythingHasAName(page)
    await noSidewaysScroll(page)
  })
}
