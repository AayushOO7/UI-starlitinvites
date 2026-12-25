import { expect, orderUrl, test } from './helpers'

test('find my order: wrong code, wrong number, then the right one', async ({ page }) => {
  await page.goto('/ph/find-my-order')
  const open = page.getByRole('button', { name: 'open my order' })
  await open.click()
  await expect(page.getByText('it looks like INV- and 4 letters or numbers')).toBeVisible()
  await page.locator('#fo-code').fill(`INV-ZZ${10 + Math.floor(Math.random() * 90)}`)
  await page.locator('#fo-mobile').fill(`917${1000000 + Math.floor(Math.random() * 8999999)}`)
  await open.click()
  await expect(page.getByText(/we couldn’t find that order/)).toBeVisible()
  await page.locator('#fo-code').fill('inv 7k3q')
  await page.locator('#fo-mobile').fill('9990000000')
  await open.click()
  await expect(page.getByText(/we couldn’t find that order/)).toBeVisible()
  await page.locator('#fo-mobile').fill('0917 123 4567')
  await open.click()
  await expect(page).toHaveURL(orderUrl)
})

test('FAQ search finds answers, or says there are none', async ({ page }) => {
  await page.goto('/ph/faq')
  const search = page.locator('input[type=search]')
  await search.fill('gcash')
  await expect(page.locator('details[open]').first()).toContainText(/gcash/i)
  await search.fill('zzzzzz')
  await expect(page.locator('details')).toHaveCount(0)
})

test('the gallery filters by occasion', async ({ page }) => {
  await page.goto('/ph/templates?occasion=wedding')
  await expect(page.locator('a[href="/ph/templates/golden-hour"]').first()).toBeVisible()
  await expect(page.locator('a[href="/ph/templates/capiz-at-dusk"]')).toHaveCount(0)
})

test('an empty Custom Touch request says what is missing', async ({ page }) => {
  await page.goto('/ph/custom')
  await page.getByRole('button', { name: /send|request/ }).last().click()
  await expect(page.getByText(/a PH mobile number/)).toBeVisible()
  await expect(page.getByText(/CT-/)).toHaveCount(0)
})
