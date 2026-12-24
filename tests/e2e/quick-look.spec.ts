import type { Page } from '@playwright/test'
import { designs, everythingHasAName, expect, noSidewaysScroll, test } from './helpers'

// "See a sample": one click from the home page to the finished invitation, playing.

const look = (page: Page) => page.locator('dialog[open]')
const guest = (page: Page) => page.frameLocator('iframe[title="The sample Live Invitation"]')
const press = (page: Page, name: string | RegExp) => look(page).getByRole('button', { name }).locator('visible=true').click()

test('home: one click opens a sample invitation, and it opens by itself', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'See a sample invitation' }).click()
  await expect(look(page)).toBeVisible()
  // nothing else is tapped: the envelope opens and the page is there
  await expect(guest(page).getByRole('button', { name: 'replay opening' })).toBeVisible()
  await expect(guest(page).getByRole('dialog')).toHaveCount(0)
  await expect(guest(page).locator('main')).toContainText('Bea Santos')
  await expect(guest(page).getByRole('button', { name: 'Play the music' })).toBeVisible()
  await expect(guest(page).getByText('This is a sample.')).toHaveCount(1)
  await noSidewaysScroll(page)
  await everythingHasAName(page)
})

test('every piece of the set is one more tap, clean and without a watermark', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'See Capiz at Dusk live' }).click()
  for (const piece of ['image', 'reel', 'print']) {
    await press(page, new RegExp(`^${piece}`))
    await expect(look(page).locator('iframe')).toHaveCount(0)
    await expect(look(page)).toContainText('Bea Santos')
    await expect(look(page)).not.toContainText('preview · starlit')
    const face = look(page).locator('.\\@container').filter({ hasText: 'Bea Santos' }).first()
    const box = (await face.boundingBox())!
    expect(box.width, `${piece} is big enough to see`).toBeGreaterThan(200)
    expect(box.y + box.height, `${piece} fits the screen`).toBeLessThanOrEqual(page.viewportSize()!.height)
  }
  await press(page, /^live/i)
  await expect(look(page).locator('iframe')).toHaveCount(1)
})

test('next and previous walk through the designs', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'See Capiz at Dusk live' }).click()
  await press(page, 'Next design: Blush Letter')
  await expect(look(page)).toHaveAccessibleName(/Blush Letter/)
  await press(page, 'Previous design: Capiz at Dusk')
  await press(page, 'Previous design: Open Doors')
  await expect(look(page)).toHaveAccessibleName(/Open Doors/)
})

test('back, Escape and the cross all close it and stay on the same page', async ({ page }) => {
  await page.goto('/ph/templates')
  const card = page.getByRole('button', { name: 'See Capiz at Dusk live' })
  const closers = [
    () => page.goBack(),
    () => page.keyboard.press('Escape'),
    () => press(page, 'Close the sample'),
    // with the focus inside the sample itself
    async () => {
      await guest(page).getByRole('button', { name: 'replay opening' }).focus()
      await page.keyboard.press('Escape')
    },
  ]
  for (const close of closers) {
    await card.click()
    await expect(look(page)).toBeVisible()
    await close()
    await expect(look(page)).toHaveCount(0)
    await expect(page).toHaveURL('/ph/templates')
    await expect(card).toBeFocused()
    await page.waitForTimeout(300) // let the browser finish its step back
  }
})

test('"use this design" goes straight to making it, and the name still opens the details', async ({ page }) => {
  await page.goto('/ph/templates')
  await page.getByRole('button', { name: 'See Parol Nights live' }).click()
  await look(page).getByRole('link', { name: /use this design/ }).locator('visible=true').click()
  await expect(page).toHaveURL('/ph/create/parol-nights')
  await page.goto('/ph/templates')
  await page.getByRole('link', { name: 'Parol Nights' }).click()
  await expect(page).toHaveURL('/ph/templates/parol-nights')
})

test('a sample is always ours, never the visitor’s own draft', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('starlit:draft:golden-hour', JSON.stringify({ template: 'golden-hour', fields: { name: 'Private Name' } })))
  await page.goto('/ph/look/golden-hour')
  await expect(page.getByRole('button', { name: 'replay opening' })).toBeVisible()
  await expect(page.locator('main')).toContainText('Anna & Paolo')
  await expect(page.locator('body')).not.toContainText('Private Name')
})

for (const design of designs) {
  test(`the ${design} sample opens by itself`, async ({ page }) => {
    await page.goto(`/ph/look/${design}`)
    await expect(page.getByRole('button', { name: 'replay opening' })).toBeVisible()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await noSidewaysScroll(page)
  })
}

test('with less motion, the sample still opens and the reel shows its scenes standing still', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.getByRole('button', { name: 'See Capiz at Dusk live' }).click()
  await expect(guest(page).getByRole('button', { name: 'replay opening' })).toBeVisible()
  await press(page, /^reel/)
  await expect(look(page).getByText('is turning eighteen')).toBeVisible()
  await page.waitForTimeout(500)
  expect(await look(page).evaluate((d) => d.getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length)).toBe(0)
})
