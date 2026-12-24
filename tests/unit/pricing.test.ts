import { describe, expect, it } from 'vitest'
import { hasLiveInvitation, orderTotal, stillToPay, upgradePrice, type ProductKey } from '@/lib/orders'
import { formatPeso, launchPrices as prices, priceProblem, saving, separately, upgradeDifference } from '@/lib/pricing'

describe('prices', () => {
  it('match the launch prices in the FR doc', () => {
    expect(prices).toEqual({ complete: 499, live: 399, image: 49, reel: 199, rsvpPlus: 99, rsvpPlusLater: 149, customFrom: 999, rerender: 49 })
  })

  it('the complete set saves ₱148 on ₱647', () => {
    expect(separately(prices)).toBe(647)
    expect(saving(prices)).toBe(148)
  })

  it('peso amounts have a thousands comma', () => {
    expect(formatPeso(999)).toBe('999')
    expect(formatPeso(1499)).toBe('1,499')
  })
})

describe('order totals', () => {
  it.each<[ProductKey, boolean, number]>([
    ['complete', false, 499],
    ['complete', true, 598],
    ['live', false, 399],
    ['live', true, 498],
    ['image', false, 49],
    ['reel', false, 199],
  ])('%s, RSVP Plus %s → ₱%i', (product, plus, total) => {
    expect(orderTotal(prices, product, plus)).toBe(total)
  })

  it('never charges RSVP Plus on a file-only order', () => {
    expect(orderTotal(prices, 'image', true)).toBe(49)
    expect(orderTotal(prices, 'reel', true)).toBe(199)
  })

  it('only the set and the Live Invitation come with a page', () => {
    expect((['complete', 'live', 'image', 'reel'] as const).filter(hasLiveInvitation)).toEqual(['complete', 'live'])
  })
})

describe('upgrades and short payments', () => {
  it.each<[ProductKey, number]>([['image', 450], ['reel', 300], ['live', 100]])('%s → complete set costs ₱%i more', (product, diff) => {
    expect(upgradeDifference(prices, product)).toBe(diff)
  })

  it('asks for exactly what is missing', () => {
    expect(stillToPay({ total: 499, reject: { reason: '', received: 400 } })).toBe(99)
  })

  it('never asks for a negative amount, and says when it does not know', () => {
    expect(stillToPay({ total: 499, reject: { reason: '', received: 600 } })).toBe(0)
    expect(stillToPay({ total: 499, reject: { reason: '', received: 0 } })).toBe(499)
    expect(stillToPay({ total: 499, reject: { reason: 'not found' } })).toBeNull()
    expect(stillToPay({ total: 499 })).toBeNull()
  })
})

describe('prices the admin refuses', () => {
  it('the launch prices are fine', () => expect(priceProblem(prices)).toBeNull())
  it.each([
    [{ complete: 647 }, 'complete'], // no longer a saving
    [{ complete: 399 }, 'complete'], // the Live Invitation alone would cost the same
    [{ image: 0 }, 'image'],
    [{ reel: 199.5 }, 'reel'],
    [{ rsvpPlus: Number.NaN }, 'rsvpPlus'],
    [{ customFrom: 100_000 }, 'customFrom'],
  ])('%o', (patch, key) => {
    const problem = priceProblem({ ...prices, ...patch })
    expect(problem).not.toBeNull()
    if (key !== 'complete') expect(problem?.key).toBe(key)
  })
})

describe('a new price list', () => {
  it('leaves the upgrade of an older order as it was', () => {
    const now = { ...prices, complete: 899, live: 599 }
    expect(upgradePrice({ product: 'image', prices }, now)).toBe(450)
    expect(upgradePrice({ product: 'image' }, now)).toBe(850)
  })
})
