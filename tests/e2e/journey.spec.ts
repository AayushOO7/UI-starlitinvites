import { designs, expect, keepSamples, noSidewaysScroll, orderUrl, placedOrder, real, seedOrder, tapPaid, test } from './helpers'

// The whole customer journey, for each of the 9 designs, saying our sample words are right:
// home → occasion → design → editor → checkout → pay → order page → dashboard.
const occasionOf: Record<(typeof designs)[number], string> = {
  'capiz-at-dusk': 'debut', 'blush-letter': 'debut', 'pina-and-promise': 'wedding', 'golden-hour': 'wedding', 'sampaguita-morning': 'christening',
  'little-star': 'christening', 'banderitas-sa-bakuran': 'birthday', 'parol-nights': 'parties', 'open-doors': 'parties',
}

for (const design of designs) {
  test(`${design}: from the home page to the dashboard`, async ({ page }) => {
    await page.goto('/')
    await page.locator(`#occasions a[href="/ph/${occasionOf[design]}"]`).first().click()
    await expect(page).toHaveURL(`/ph/${occasionOf[design]}`)
    await page.locator('#landing-cta').click()
    await page.locator(`#designs a[href="/ph/templates/${design}"]`).first().click()
    await expect(page).toHaveURL(`/ph/templates/${design}`)
    await page.getByRole('link', { name: /customize this design/ }).first().click()
    await expect(page).toHaveURL(new RegExp(`/ph/create/${design}`))

    await page.getByRole('button', { name: /preview & continue/ }).click()
    await keepSamples(page)
    await expect(page).toHaveURL(`/ph/checkout?template=${design}`)
    await expect(page.locator('#co-slug-status')).toContainText('available')
    await noSidewaysScroll(page)
    await page.locator('#co-name').fill('Grace Santos')
    await page.locator('#co-mobile').fill('0917 123 4567')
    await page.locator('label:has(#co-consent)').click({ position: { x: 8, y: 8 } })
    await page.getByRole('button', { name: /continue to GCash/ }).last().click()

    const order = await placedOrder(page)
    expect(order).toMatchObject({ template: design, product: 'complete', total: 499, name: 'Grace Santos', status: 'awaiting-payment' })
    const message = await tapPaid(page)
    expect(message).toContain(order.code)
    expect(message).toContain('₱499')
    await expect(page.locator('h1')).toContainText(/confirming|got it|after 8am/i)

    // nothing to download until the partner confirms the payment
    await page.getByRole('link', { name: /open my order page/ }).click()
    await expect(page.locator('h1')).toContainText('confirming your payment')
    await expect(page.getByRole('button', { name: /download/i })).toHaveCount(0)

    // The partner approves it (for real in tests/admin/orders.spec.ts). Files and guest list are
    // still the sample's until Sections 4 and 5.
    if (real) {
      await seedOrder(page, { template: design, status: 'rendering' })
      await page.goto(orderUrl)
    } else {
      await page.evaluate(() => {
        const o = JSON.parse(localStorage.getItem('starlit:order:INV-7K3Q')!)
        localStorage.setItem('starlit:order:INV-7K3Q', JSON.stringify({ ...o, status: 'rendering' }))
      })
      await page.reload()
    }
    await expect(page.locator('h1')).toContainText('your set is ready', { timeout: 20_000 })
    await noSidewaysScroll(page)
    await page.getByRole('link', { name: /track your RSVPs/ }).click()
    await expect(page).toHaveURL(/\/dashboard/)
    await expect(page.locator('h1')).toContainText('coming up')
  })
}
