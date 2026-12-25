import { type Page } from '@playwright/test'
import { expect, hoursAgo, noSidewaysScroll, orderUrl, orderedAnything, seedDraft, seedOrder, test } from './helpers'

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
  await seedDraft(page)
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

/* ─── the six must-fixes (approved 2026-12-24) ─────────────────────────── */

const step = async (page: Page, name: string) => {
  await expect(page.getByText('saved on this device')).toBeVisible()
  await page.getByRole('navigation', { name: 'Editor steps' }).getByRole('button', { name }).click()
}
const openPreview = async (page: Page, slug: string) => {
  await page.goto(`/ph/create/${slug}/preview`)
  await page.getByRole('button', { name: 'skip opening' }).click()
}

test('Kat adds the reception and both sets of parents, and guests get a map for each stop', async ({ page }) => {
  await seedDraft(page, { template: 'pina-and-promise', lists: { sponsors: { on: true, names: [] }, entourage: { on: true, names: [] } }, fields: { name: 'Kat & Jomar', line: 'are getting married', time: '14:00' } })
  await page.goto('/ph/create/pina-and-promise')
  await step(page, 'details')
  await page.getByLabel(/^Kat’s parents/).fill('Rey & Lorna Ramos')
  await page.getByLabel(/^Jomar’s parents/).fill('Dante & Mila Dizon')
  await page.getByRole('switch', { name: /a second place: the reception/ }).click()
  await page.getByRole('button', { name: /preview & continue/ }).click()
  await expect(page.getByText('Add its time, or switch the second place off.')).toBeVisible()
  await page.locator('#field-secondTime').click()
  await page.locator('dialog[open]').getByRole('button', { name: '6:00pm' }).first().click()
  await page.locator('dialog[open]').getByRole('button', { name: 'done' }).click()
  await page.locator('#field-secondVenue').fill('Marco Polo Davao')
  await expect.poll(() => page.evaluate(() => localStorage.getItem('starlit:draft:pina-and-promise'))).toContain('Marco Polo Davao')

  await openPreview(page, 'pina-and-promise')
  await expect(page.locator('main')).toContainText('together with their parents')
  await expect(page.locator('main')).toContainText('Dante & Mila Dizon')
  const where = page.getByRole('region', { name: 'Venue' })
  await expect(where).toContainText('the ceremony')
  await expect(where).toContainText('the reception6:00pm')
  await expect(where.getByRole('link', { name: 'Google Maps to the reception' })).toHaveAttribute('href', /Marco%20Polo%20Davao/)
  await noSidewaysScroll(page)
})

test('Jen changes one word and forgets the rest: nothing of ours gets paid for', async ({ page }) => {
  await page.goto('/ph/create/sampaguita-morning')
  await step(page, 'details')
  await page.locator('#field-name').fill('Elijah Santos')
  await page.getByRole('button', { name: /preview & continue/ }).click()
  const sheet = page.locator('dialog[open]')
  await expect(sheet).toContainText('Basilica del Santo Niño, Cebu')
  await expect(sheet).toContainText('Tito Ben, Tito Carlo')
  await expect(sheet).not.toContainText('Elijah')
  await expect(sheet.getByRole('button', { name: /left to check/ })).toBeDisabled()
  await sheet.getByRole('button', { name: /remove the \d+ optional ones/ }).click()
  await expect(sheet).not.toContainText('Tito Ben')
  await sheet.getByRole('button', { name: 'Change the venue' }).click()
  await expect(page.locator('#field-venue')).toBeFocused()
  await page.locator('#field-venue').fill('Our Lady of Lourdes, Tagaytay')
  await page.getByRole('button', { name: /preview & continue/ }).click()
  await expect(page.locator('dialog[open]')).not.toContainText('Basilica')
})

test('a direct link to checkout can’t skip the check', async ({ page }) => {
  await page.goto('/ph/checkout?template=capiz-at-dusk')
  await expect(page.getByText('still our samples')).toBeVisible()
  await page.getByRole('button', { name: /continue to GCash/ }).last().click()
  await expect(page).toHaveURL(/checkout/)
  expect(await orderedAnything(page)).toBe(false)
  await page.getByRole('link', { name: 'check them first' }).click()
  await expect(page.locator('dialog[open]')).toContainText('are these really yours?')
})

test('Grace writes the program before paying, then moves the party', async ({ page }) => {
  await seedDraft(page)
  await page.goto('/ph/create/capiz-at-dusk')
  await step(page, 'extras')
  await page.getByRole('button', { name: 'start with a ready-made program' }).click()
  await expect(page.getByLabel('Time for item 1', { exact: true })).toHaveValue('6:30pm')
  await page.getByLabel('Time for item 2', { exact: true }).fill('8')
  await page.getByLabel('Item 2', { exact: true }).fill('father-daughter dance')
  await expect(page.getByLabel('Time for item 2', { exact: true })).toHaveValue('8:00pm')
  await step(page, 'details')
  await page.locator('#field-time').click()
  await page.locator('dialog[open]').getByRole('button', { name: '7:00pm' }).first().click()
  await page.locator('dialog[open]').getByRole('button', { name: 'done' }).click()
  await step(page, 'extras')
  await page.getByRole('button', { name: 'move the program', exact: true }).click()
  await expect(page.getByLabel('Time for item 2', { exact: true })).toHaveValue('8:30pm')
  await openPreview(page, 'capiz-at-dusk')
  await expect(page.getByRole('region', { name: 'The program' })).toContainText('father-daughter dance')
})

test('Mark’s guests say how many kids, and he sees the total apart', async ({ page }) => {
  await openInvite(page, '/bea-debut-2027')
  const rsvp = page.locator('#rsvp')
  await rsvp.getByLabel('first, who’s replying?').fill('Mommy Trish')
  await rsvp.locator('label').filter({ hasText: /count me in/ }).click()
  await rsvp.getByRole('button', { name: 'One kid more' }).click()
  await rsvp.getByRole('button', { name: 'One kid more' }).click()
  await rsvp.getByRole('button', { name: 'One grown-up more' }).click()
  await expect(rsvp.getByRole('button', { name: 'One grown-up more' })).toBeDisabled() // 4 in all
  await expect(rsvp.getByRole('button', { name: 'One kid more' })).toBeDisabled()
  await rsvp.getByRole('checkbox').check()
  await rsvp.getByRole('button', { name: 'send my reply' }).click()
  await expect(rsvp).toContainText('party of 4, 2 kids')

  await seedOrder(page, { status: 'delivered', deliveredAt: hoursAgo(1) })
  await page.goto(`${orderUrl}/dashboard#overview`)
  await expect(page.getByRole('region', { name: 'RSVP totals' })).toContainText(/coming: \d+ grown-ups, 7 kids/)
})

test('a grown-ups-only wedding doesn’t ask about kids', async ({ page }) => {
  await openInvite(page, '/kat-jomar-2027')
  const rsvp = page.locator('#rsvp')
  await rsvp.getByLabel('first, who’s replying?').fill('Migs')
  await rsvp.locator('label').filter({ hasText: /count me in/ }).click()
  await expect(rsvp.getByRole('button', { name: 'One guest more' })).toBeVisible()
  await expect(rsvp.getByRole('button', { name: /kid/ })).toHaveCount(0)
})

test('Liza puts the exchange gift rules and the end time where everyone sees them', async ({ page }) => {
  await seedDraft(page, { template: 'parol-nights', lists: {}, fields: { name: 'Finance Team Christmas Party', line: 'merry merry!', hosts: 'the Finance team', endTime: '22:00' } })
  await page.goto('/ph/create/parol-nights')
  await step(page, 'extras')
  await page.getByRole('button', { name: 'exchange gift', exact: true }).click()
  await page.getByLabel('exchange gift', { exact: true }).fill('One wrapped gift, ₱300 to ₱500')
  await page.getByRole('button', { name: 'kids', exact: true }).click()
  await page.getByRole('switch', { name: /grown-ups only/ }).click()
  await expect(page.getByLabel('kids', { exact: true })).toHaveValue(/just for grown-ups/)
  await expect.poll(() => page.evaluate(() => localStorage.getItem('starlit:draft:parol-nights'))).toContain('grown-ups')
  await openPreview(page, 'parol-nights')
  await expect(page.locator('main')).toContainText('6:30pm – 10:00pm')
  await expect(page.locator('main')).toContainText('hosted by')
  await expect(page.getByRole('region', { name: 'Good to know' })).toContainText('One wrapped gift, ₱300 to ₱500')
})

test('after paying, a new reception venue flags the files, and no program appears by itself', async ({ page }) => {
  await seedDraft(page, { template: 'pina-and-promise', secondOn: true, lists: {}, fields: { name: 'Kat & Jomar', secondName: 'the reception', secondTime: '20:00', secondVenue: 'Casa Reyes' } })
  await seedOrder(page, { template: 'pina-and-promise', status: 'delivered', deliveredAt: hoursAgo(1) })
  await page.goto(`${orderUrl}/dashboard#edit`)
  await page.getByLabel(/^its venue/).fill('Marco Polo Davao')
  await expect(page.getByText(/still show the old reception/)).toBeVisible()
  await expect.poll(() => page.evaluate(() => localStorage.getItem('starlit:draft:pina-and-promise'))).toContain('Marco Polo Davao')
  await expect(page.getByRole('button', { name: 'start with a ready-made program' })).toBeVisible()
  await openPreview(page, 'pina-and-promise')
  await expect(page.getByRole('region', { name: 'Venue' })).toContainText('Marco Polo Davao')
  await expect(page.getByRole('region', { name: 'The program' })).toHaveCount(0)
})

for (const [design, long] of [['pina-and-promise', 'Maria Katrina & Jose Fernando'.slice(0, 28)], ['parol-nights', 'The Villanueva-Santos Reunion 27']] as const) {
  test(`${design}: with every field filled to its limit, nothing falls off the image, reel or print`, async ({ page }) => {
    const place = 'The Grand Glass Garden Events Pavilion, Barangay Kapitolyo, '.slice(0, 59) + 'x'
    const people = 'Engr. Reynaldo Villanueva & Dr. Maria Lorna Villanueva-Santos'.slice(0, 60)
    await seedDraft(page, { template: design, secondOn: true, lists: {}, fields: { name: long, line: 'are finally getting married today', hosts: people, hosts2: design === 'pina-and-promise' ? people : '', time: '10:30', endTime: '22:30', venue: place, secondName: 'the reception and dinner', secondTime: '17:30', secondVenue: place } })
    await page.goto(`/ph/create/${design}`)
    // Image and print: every line stays inside the gold frame. Reel: every scene, when it is on screen.
    for (const [tab, seconds] of [['Image', 0], ['Print', 0], ['Reel', 7.5], ['Reel', 12.5], ['Reel', 17.5], ['Reel', 22.5]] as const) {
      await page.getByRole('tab', { name: tab }).click()
      const { spill, seen } = await page.evaluate((at) => {
        const shown = (b: Element) => getComputedStyle(b).visibility === 'visible' && b.getAttribute('aria-label') !== 'Edit the main photo'
        const card = document.querySelector('button[aria-label="Edit the venue"], button[aria-label="Edit the time and venue"]')!.closest('.\\@container')!
        if (at) for (const a of card.getAnimations({ subtree: true })) { a.pause(); a.currentTime = at * 1000 }
        const frame = at ? card : [...card.querySelectorAll('span')].find((x) => /border-foil/.test(x.className) && /inset-\[/.test(x.className))!
        const room = frame.getBoundingClientRect()
        const lines = [...card.querySelectorAll('button')].filter(shown)
        return {
          seen: lines.length,
          spill: lines.filter((b) => { const r = b.getBoundingClientRect(); return r.top < room.top || r.bottom > room.bottom || r.left < room.left - 1 || r.right > room.right + 1 }).map((b) => b.getAttribute('aria-label')),
        }
      }, seconds)
      expect(seen, `${tab} ${seconds}: something to read`).toBeGreaterThan(0)
      expect(spill, `${tab} ${seconds}`).toEqual([])
    }
  })
}

for (const design of ['pina-and-promise', 'sampaguita-morning', 'golden-hour']) {
  test(`long names, four parents and two places stay inside the print’s frame: ${design}`, async ({ page }) => {
    await page.goto(`/ph/create/${design}`)
    await expect.poll(() => page.evaluate((d) => !!localStorage.getItem(`starlit:draft:${d}`), design)).toBe(true)
    await page.evaluate((d) => {
      const key = `starlit:draft:${d}`
      const draft = JSON.parse(localStorage.getItem(key)!)
      const venue = 'The Glass Garden Events Venue, 32 Evangelista Avenue, Pasig'
      Object.assign(draft.fields, { name: 'Bernadette & Maria Christina', line: 'are finally getting married', hosts: 'Maximiliano & Guadalupe Villanueva-Dela Cruz', hosts2: 'Bartholomew & Concepcion Evangelista-Santos', venue, secondVenue: venue, secondTime: '18:00' })
      draft.secondOn = true
      localStorage.setItem(key, JSON.stringify(draft))
    }, design)
    await page.reload()
    await page.getByRole('tab', { name: 'Print' }).click()
    const caption = page.getByText(/scan for the map/).last()
    await expect(caption).toBeVisible()
    const room = await caption.evaluate((p) => {
      const card = p.closest('[class*="aspect-[5/7]"]')!
      const frame = card.querySelector(':scope > span')!.getBoundingClientRect()
      const photo = p.parentElement!.firstElementChild!.getBoundingClientRect()
      return { under: frame.bottom - p.getBoundingClientRect().bottom, over: photo.top - frame.top }
    })
    expect(room.under).toBeGreaterThan(4)
    expect(room.over).toBeGreaterThan(4)
  })
}
