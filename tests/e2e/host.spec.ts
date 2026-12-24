import { readFileSync } from 'node:fs'
import { expect, hoursAgo, orderUrl, seedOrder, test } from './helpers'

const dash = `${orderUrl}/dashboard`

test('two free fixes within 48 hours, then ₱49', async ({ page }) => {
  await seedOrder(page, { status: 'delivered', deliveredAt: hoursAgo(1), fixesUsed: 1 })
  await page.goto(orderUrl)
  const card = page.getByRole('region').filter({ has: page.locator('#fix-title') })
  await expect(card.getByRole('link', { name: /fix a typo/ })).toBeVisible()
  await page.evaluate((iso) => {
    const o = JSON.parse(localStorage.getItem('starlit:order:INV-7K3Q')!)
    localStorage.setItem('starlit:order:INV-7K3Q', JSON.stringify({ ...o, deliveredAt: iso }))
  }, hoursAgo(49))
  await page.reload()
  await expect(card).toContainText('₱49')
  await expect(card.getByRole('link', { name: /fix a typo/ })).toHaveCount(0)
})

test('the invitation link and message can be copied', async ({ page }) => {
  await seedOrder(page, { status: 'delivered', deliveredAt: hoursAgo(1) })
  await page.goto(orderUrl)
  await page.getByRole('button', { name: /copy (the )?link/ }).first().click()
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain('starlitinvites.com/')
})

test('the host adds, finds and removes a reply', async ({ page, isMobile }) => {
  await page.goto(`${dash}#guests`)
  await page.getByRole('button', { name: /add a reply/ }).first().click()
  const form = page.locator('dialog[open]')
  await form.getByRole('button', { name: 'add reply' }).click()
  await expect(form).toContainText('a name, so the list stays tidy')
  await form.getByLabel(/^name/).fill('Lola Pilar')
  await form.getByRole('button', { name: 'One more' }).click()
  await form.getByRole('button', { name: 'add reply' }).click()
  await expect(form).toBeHidden()

  await page.getByRole('searchbox').or(page.getByPlaceholder(/search/)).first().fill('pilar')
  const row = page.getByRole('listitem').filter({ hasText: 'Lola Pilar' })
  await expect(row).toContainText('party of 2')
  await expect(row).toContainText('added by you')
  await page.reload()
  await expect(row).toBeVisible()

  const remove = async () => {
    if (isMobile) await row.getByRole('button', { name: 'Actions for Lola Pilar' }).click()
    await row.getByRole('button', { name: /remove/i }).click()
    await expect(row).toHaveCount(0)
  }
  await remove()
  await page.getByRole('button', { name: 'undo' }).click()
  await expect(row).toBeVisible()
})

test('a changed venue reaches the invitation, and the files are flagged', async ({ page }) => {
  await seedOrder(page, { status: 'delivered', deliveredAt: hoursAgo(1) })
  await page.goto(`${dash}#edit`)
  await page.getByLabel(/^venue/).first().fill('Casa Real, Malolos')
  await expect(page.getByText(/still show the old venue/)).toBeVisible()
  await expect(page.getByText('saved', { exact: false }).first()).toBeVisible()
  await expect.poll(() => page.evaluate(() => localStorage.getItem('starlit:draft:capiz-at-dusk'))).toContain('Casa Real')
  await page.goto('/ph/create/capiz-at-dusk/preview')
  await page.getByRole('button', { name: 'skip opening' }).click()
  await expect(page.getByRole('heading', { name: 'Casa Real, Malolos' })).toBeVisible()
})

test('RSVP Plus exports the guest list', async ({ page }) => {
  await seedOrder(page, { status: 'delivered', deliveredAt: hoursAgo(1), rsvpPlus: true, total: 598 })
  await page.goto(`${dash}#plus`)
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /export|download/i }).first().click()])
  const csv = readFileSync(await file.path(), 'utf8')
  expect(csv).toContain('name,reply,party size')
  expect(csv.trim().split('\n')).toHaveLength(21)
})

test('a file-only order has no guest list', async ({ page }) => {
  await seedOrder(page, { product: 'image', total: 49, slug: null, status: 'delivered', deliveredAt: hoursAgo(1) })
  await page.goto(dash)
  await expect(page.locator('body')).toContainText('the guest list comes with the Live Invitation')
})
