import { expect, test } from './helpers'

// Usable with a keyboard, and calm for people who ask for less motion.

test('a guest can open the invitation and reply with the keyboard only', async ({ page }) => {
  await page.goto('/bea-debut-2027')
  await page.getByRole('button', { name: 'skip opening' }).focus()
  await page.keyboard.press('Enter')
  const form = page.locator('#rsvp')
  await form.getByLabel('first, who’s replying?').focus()
  await page.keyboard.type('Kuya Migs')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Space')
  await expect(form.getByRole('radio').first()).toBeChecked()
  await form.getByRole('checkbox').focus()
  await page.keyboard.press('Space')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(form).toContainText('replied as Kuya Migs')
})

test('while the invitation is sealed, the keyboard stays on the opening', async ({ page }) => {
  await page.goto('/bea-debut-2027')
  await expect(page.getByRole('button', { name: 'skip opening' })).toBeVisible()
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press('Tab')
    const label = await page.evaluate(() => (document.activeElement === document.body ? '' : (document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent ?? '')))
    expect(label === '' || /open the invitation|skip opening/i.test(label), `focus went behind the envelope: "${label}"`).toBe(true)
  }
})

test('sheets close with Escape and give the focus back', async ({ page }) => {
  await page.goto('/')
  const button = page.locator('main button').filter({ hasText: /create/ }).first()
  await button.click()
  await expect(page.locator('dialog[open]')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('dialog[open]')).toHaveCount(0)
  await expect(button).toBeFocused()
})

for (const path of ['/', '/ph/debut', '/ph/templates', '/ph/create/capiz-at-dusk', '/bea-debut-2027', '/kat-jomar-2027']) {
  test(`${path} holds still for reduced motion`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(path)
    if (/-2027/.test(path)) {
      await page.getByRole('button', { name: /^Open the invitation/ }).click()
      await expect(page.getByRole('button', { name: 'skip opening' })).toBeHidden()
      await expect(page.locator('#rsvp')).toBeVisible()
    }
    await page.waitForTimeout(500)
    const moving = await page.evaluate(() =>
      document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.getTiming().iterations === Infinity && Number(a.effect.getTiming().duration) > 50).map((a) => (a as CSSAnimation).animationName),
    )
    expect([...new Set(moving)], 'endless animations').toEqual([])
  })
}
