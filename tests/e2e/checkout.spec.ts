import { expect, savedOrder, seedDraft, test } from './helpers'

const url = '/ph/checkout?template=capiz-at-dusk'
const go = /continue to GCash/

test.beforeEach(({ page }) => seedDraft(page))

test('the complete set comes first, at ₱499', async ({ page }) => {
  await page.goto(url)
  await expect(page.getByRole('radio').first()).toHaveAccessibleName(/complete set/)
  await expect(page.getByRole('radio').first()).toBeChecked()
  await expect(page.locator('body')).toContainText('₱499')
  await expect(page.locator('body')).toContainText('save ₱148')
})

test('an empty form says what is missing and goes nowhere', async ({ page }) => {
  await page.goto(url)
  await expect(page.locator('#co-slug-status')).toContainText('available')
  await page.getByRole('button', { name: go }).last().click()
  await expect(page.getByText('your name, so we know whose order this is')).toBeVisible()
  await expect(page.getByText('please agree to the terms to continue')).toBeVisible()
  await expect(page.locator('#co-name')).toBeFocused()
  await page.locator('#co-mobile').fill('12345')
  await expect(page.getByText(/doesn’t look like a PH mobile/)).toBeVisible()
  await page.locator('#co-email').fill('grace@')
  await expect(page.getByText('check the email, or leave it empty')).toBeVisible()
  await expect(page).toHaveURL(url)
  expect(await savedOrder(page)).toBeNull()
})

test('the link field handles taken, reserved and too short links', async ({ page }) => {
  await page.goto(url)
  const slug = page.locator('#co-slug')
  const status = page.locator('#co-slug-status')
  await slug.fill('kat-jomar-2027')
  await expect(status).toContainText('taken')
  await status.locator('..').getByRole('button', { name: /kat-jomar-2027-/ }).first().click()
  await expect(status).toContainText('available')
  await slug.fill('admin')
  await expect(status).toContainText(/reserved|another/)
  await slug.fill('ab')
  await expect(status).toContainText('at least 3')
  await slug.fill('Our Party!!')
  await expect(status).toContainText('available')
  await expect(slug).toHaveValue(/^our-party-?$/)
})

test('nothing typed on a slow phone is lost', async ({ page }) => {
  // the page shows before its code has arrived
  await page.route('**/*.js*', async (route) => {
    await new Promise((r) => setTimeout(r, 1500))
    await route.fallback()
  })
  await page.goto(url, { waitUntil: 'commit' })
  await page.locator('#co-slug').fill('kat-jomar-2027')
  await page.locator('#co-name').fill('Grace')
  await expect(page.locator('#co-slug-status')).toContainText('taken')
  await expect(page.locator('#co-name')).toHaveValue('Grace')
})

test('an image only: no link, no RSVP Plus, ₱49', async ({ page }) => {
  await page.goto(url)
  await page.getByRole('radio', { name: /Invitation image/ }).locator('xpath=ancestor-or-self::*[self::label or self::button][1]').click()
  await expect(page.locator('#co-slug')).toHaveCount(0)
  await expect(page.getByText('add RSVP Plus')).toHaveCount(0)
  await page.locator('#co-name').fill('Ana')
  await page.locator('#co-mobile').fill('9171234567')
  await page.locator('label:has(#co-consent)').click({ position: { x: 8, y: 8 } })
  await page.getByRole('button', { name: go }).last().click()
  await expect(page).toHaveURL('/ph/pay/INV-7K3Q')
  expect(await savedOrder(page)).toMatchObject({ product: 'image', total: 49, slug: null, rsvpPlus: false })
})

test('RSVP Plus adds ₱99', async ({ page }) => {
  await page.goto(url)
  await expect(page.locator('#co-slug-status')).toContainText('available')
  await page.locator('label').filter({ hasText: 'add RSVP Plus' }).click()
  await page.locator('#co-name').fill('Ana')
  await page.locator('#co-mobile').fill('9171234567')
  await page.locator('label:has(#co-consent)').click({ position: { x: 8, y: 8 } })
  await page.getByRole('button', { name: go }).last().click()
  await expect(page).toHaveURL('/ph/pay/INV-7K3Q')
  expect(await savedOrder(page)).toMatchObject({ total: 598, rsvpPlus: true })
  await expect(page.locator('main')).toContainText('₱598')
})

test('without a design, checkout sends you to pick one', async ({ page }) => {
  await page.goto('/ph/checkout')
  await page.locator('main, body').getByRole('link', { name: /design/ }).first().click()
  await expect(page).toHaveURL('/ph/templates')
})
