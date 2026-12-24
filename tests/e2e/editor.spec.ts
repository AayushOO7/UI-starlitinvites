import { type Page } from '@playwright/test'
import { expect, keepSamples, test } from './helpers'

const url = '/ph/create/blush-letter'

/** Tap a text in the preview to edit it. On a phone, lower the controls first (half → full → low). */
async function tapToEdit(page: Page, what: string) {
  if (await page.getByRole('button', { name: 'Raise the controls' }).isVisible()) {
    await page.getByRole('button', { name: 'Raise the controls' }).click()
    await page.getByRole('button', { name: 'Lower the controls' }).click()
    await expect(page.getByRole('button', { name: 'Raise the controls' })).toBeVisible()
  }
  await page.getByRole('button', { name: `Edit the ${what}` }).click()
}

test('changes show in the preview and survive closing the page', async ({ page }) => {
  await page.goto(url)
  await tapToEdit(page, 'name')
  const field = page.getByRole('textbox').first()
  await field.fill('Isabel Reyes')
  await expect(page.getByRole('button', { name: 'Edit the name' })).toContainText('Isabel')
  await expect.poll(() => page.evaluate(() => localStorage.getItem('starlit:draft:blush-letter'))).toContain('Isabel Reyes')
  await page.reload()
  await expect(page.getByRole('button', { name: 'Edit the name' })).toContainText('Isabel')
})

test('a missing venue stops you, and takes you to the field', async ({ page }) => {
  await page.goto(url)
  await tapToEdit(page, 'venue')
  const venue = page.getByRole('textbox', { name: /^venue/ })
  await venue.fill('')
  await page.getByRole('button', { name: /preview & continue/ }).click()
  await expect(page).toHaveURL(url)
  await expect(venue).toHaveAttribute('aria-invalid', 'true')
  await expect(venue).toBeFocused()
  await venue.fill('Casa Real')
  await page.getByRole('button', { name: /preview & continue/ }).click()
  await keepSamples(page)
  await expect(page).toHaveURL('/ph/checkout?template=blush-letter')
})

test('a draft link opens the same design on another device', async ({ page, browser }) => {
  await page.goto(url)
  await tapToEdit(page, 'name')
  await page.getByRole('textbox').first().fill('Niña Peña')
  await page.getByRole('button', { name: 'draft link' }).click()
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain('draft=')
  const link = new URL(await page.evaluate(() => navigator.clipboard.readText()))
  const other = await browser.newContext()
  const there = await other.newPage()
  await there.goto(new URL(url, page.url()).origin + link.pathname + link.search)
  await expect(there.getByRole('button', { name: 'Edit the name' })).toContainText('Niña')
  await other.close()
})

test('a broken draft link still opens the design', async ({ page }) => {
  await page.goto(`${url}?draft=%%%broken`.replace('%%%', 'xx'))
  await expect(page.getByRole('button', { name: 'Edit the name' })).toContainText('Bea')
})

test('a damaged saved draft still opens the design', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('starlit:draft:blush-letter', '{"fields":'))
  await page.goto(url)
  await expect(page.getByRole('button', { name: 'Edit the name' })).toContainText('Bea')
})

test('a page kept in a cache for months still starts with a date to come', async ({ page }) => {
  await page.route(`**${url}`, async (route) => {
    const res = await route.fetch()
    await route.fulfill({ response: res, body: (await res.text()).replace(/data-today="[\d-]+"/, 'data-today="2026-01-01"') })
  })
  await page.goto(url)
  await page.getByRole('button', { name: /preview & continue/ }).click()
  await keepSamples(page)
  await expect(page).toHaveURL('/ph/checkout?template=blush-letter')
})

test('the palette picked on the design page comes along', async ({ page }) => {
  await page.goto('/ph/templates/capiz-at-dusk')
  const before = await page.getByRole('link', { name: /customize this design/ }).first().getAttribute('href')
  await page.locator('[role=radio], button[aria-pressed]').filter({ visible: true }).nth(1).click()
  const link = page.getByRole('link', { name: /customize this design/ }).first()
  await expect(link).not.toHaveAttribute('href', before!)
  await expect(link).toHaveAttribute('href', /palette=/)
})
