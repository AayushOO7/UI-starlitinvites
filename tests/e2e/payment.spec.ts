import { expect, hoursAgo, orderUrl, payUrl, savedOrder, seedOrder, tapPaid, test } from './helpers'

test('paying shows the amount and the code, ready to copy', async ({ page }) => {
  await seedOrder(page)
  await page.goto(payUrl)
  await page.getByRole('button', { name: 'copy amount' }).first().click()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('499')
  await expect(page.locator('main')).toContainText('INV-7K3Q')
})

// The clock is set to a Philippine time of day; the page decides what to promise.
for (const [when, hour, words] of [['in the afternoon', 6, /confirming your/i], ['at 11pm', 15, /8am/i]] as const) {
  test(`waiting ${when}`, async ({ page }) => {
    const now = new Date()
    now.setUTCHours(hour, 0, 0, 0)
    await page.clock.setFixedTime(now)
    await seedOrder(page, { status: 'awaiting-verification' })
    await page.goto(payUrl)
    await expect(page.locator('main')).toContainText(words)
    await expect(page.getByRole('link', { name: /open my order page/ })).toBeVisible()
  })
}

test('an amount that was short: pay only the difference', async ({ page }) => {
  await seedOrder(page, { status: 'rejected', reject: { reason: 'The amount didn’t match your order.', received: 400 } })
  await page.goto(payUrl)
  await expect(page.locator('main')).toContainText('The amount didn’t match your order.')
  await page.getByRole('button', { name: 'pay the difference · ₱99' }).click()
  await expect(page.locator('main')).toContainText('₱99')
  expect(await tapPaid(page)).toContain('Amount: ₱99')
  expect(await savedOrder(page)).toMatchObject({ status: 'awaiting-verification' })
})

test('a payment we can’t find: pay the full amount again', async ({ page }) => {
  await seedOrder(page, { status: 'rejected' })
  await page.goto(payUrl)
  await page.getByRole('button', { name: 'pay again' }).click()
  await expect(page.locator('main')).toContainText('₱499')
})

test('after 24 hours the order expires, and can be started again', async ({ page }) => {
  await seedOrder(page, { createdAt: hoursAgo(25) })
  await page.goto(payUrl)
  await expect(page.locator('h1')).toContainText('expired')
  await page.getByRole('button', { name: /start payment again/ }).click()
  await expect(page.getByRole('link', { name: /I’ve paid/ }).first()).toBeVisible()
  await page.reload()
  await expect(page.getByRole('link', { name: /I’ve paid/ }).first()).toBeVisible()
})

test('an order still inside 24 hours has not expired', async ({ page }) => {
  await seedOrder(page, { createdAt: hoursAgo(23) })
  await page.goto(payUrl)
  await expect(page.getByRole('link', { name: /I’ve paid/ }).first()).toBeVisible()
})

for (const [product, diff] of [['image', 450], ['reel', 300], ['live', 100]] as const) {
  test(`${product} → complete set costs only ₱${diff}`, async ({ page }) => {
    await seedOrder(page, { product, status: 'delivered', deliveredAt: hoursAgo(1) })
    await page.goto(`${payUrl}?upgrade=complete`)
    expect(await tapPaid(page)).toContain(`Amount: ₱${diff}`)
  })
}

test('RSVP Plus bought later is ₱149 and leaves the order as it was', async ({ page }) => {
  await seedOrder(page, { status: 'delivered', deliveredAt: hoursAgo(1) })
  await page.goto(`${payUrl}?addon=rsvp-plus`)
  expect(await tapPaid(page)).toContain('Amount: ₱149')
  expect(await savedOrder(page)).toMatchObject({ status: 'delivered', total: 499 })
})

for (const status of ['awaiting-payment', 'awaiting-verification', 'rejected', 'expired'] as const) {
  test(`an order that is ${status} shows no files`, async ({ page }) => {
    await seedOrder(page, { status })
    await page.goto(orderUrl)
    await expect(page.getByRole('link', { name: /go to the payment page/ })).toBeVisible()
    await expect(page.getByRole('button', { name: /download/i })).toHaveCount(0)
    await expect(page.locator('header [aria-current=step]')).toContainText('pay') // not ticked off yet
  })
}
