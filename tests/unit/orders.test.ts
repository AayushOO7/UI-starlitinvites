import { readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { reservedSlugs } from '@/lib/invitations'
import {
  checkSlug, formatMobile, freeFixStatus, isExpired, isValidEmail, isValidMobile, isWithinHours, normalizeMobile, orderPath, orderView,
  paidMessage, phHour, sampleOrder, slugify, suggestSlug, withSuffix, type OrderStatus,
} from '@/lib/orders'
import { getTemplate, templateList } from '@/lib/templates'

const HOUR = 36e5
const T0 = Date.parse('2027-01-10T04:00:00Z')
const at = (h: number) => new Date(T0 + h * HOUR).toISOString()

describe('24-hour payment window (FR-28)', () => {
  const o = { status: 'awaiting-payment' as OrderStatus, createdAt: at(0) }
  it('is open up to 24 hours, then expires', () => {
    expect(isExpired(o, T0)).toBe(false)
    expect(isExpired(o, T0 + 24 * HOUR)).toBe(false)
    expect(isExpired(o, T0 + 24 * HOUR + 1)).toBe(true)
  })
  it.each<OrderStatus>(['awaiting-verification', 'rejected', 'rendering', 'delivered'])('never expires once %s', (status) => {
    expect(isExpired({ ...o, status }, T0 + 1000 * HOUR)).toBe(false)
  })
  it('stays expired', () => expect(isExpired({ ...o, status: 'expired' }, T0)).toBe(true))
})

describe('two free fixes within 48 hours (FR-34)', () => {
  const fix = (used: number | undefined, hours: number) => freeFixStatus({ deliveredAt: at(0), fixesUsed: used }, T0 + hours * HOUR)
  it('starts with two', () => expect(fix(undefined, 0)).toEqual({ msLeft: 48 * HOUR, left: 2, free: true }))
  it('counts down as they are used', () => {
    expect(fix(1, 1)).toMatchObject({ left: 1, free: true })
    expect(fix(2, 1)).toMatchObject({ left: 0, free: false })
    expect(fix(3, 1)).toMatchObject({ left: 0, free: false })
  })
  it('ends at 48 hours even if none were used', () => {
    expect(fix(0, 47.99).free).toBe(true)
    expect(fix(0, 48)).toMatchObject({ msLeft: 0, free: false })
  })
})

describe('what an order page may show', () => {
  it.each<OrderStatus | undefined>([undefined, 'awaiting-payment', 'awaiting-verification', 'rejected', 'expired'])('%s: no files, no link', (status) => {
    expect(orderView({ status })).toBe('unpaid')
  })
  it('paid orders show their files', () => {
    expect(orderView({ status: 'rendering' })).toBe('rendering')
    expect(orderView({ status: 'delivered' })).toBe('delivered')
  })
})

describe('confirmation hours, 8am–10pm in the Philippines (FR-27)', () => {
  it.each([
    ['07:59 PH', '2027-01-09T23:59:00Z', false],
    ['08:00 PH', '2027-01-10T00:00:00Z', true],
    ['21:59 PH', '2027-01-10T13:59:00Z', true],
    ['22:00 PH', '2027-01-10T14:00:00Z', false],
    ['midnight PH', '2027-01-10T16:00:00Z', false],
  ])('%s', (_, iso, open) => expect(isWithinHours(new Date(iso))).toBe(open))
  it('wraps past midnight', () => expect(phHour(new Date('2027-01-10T20:00:00Z'))).toBe(4))
})

describe('invitation links (FR-23)', () => {
  it.each([
    ['Bea’s  Debut!', 'beas-debut'],
    ['Niño & Peñafrancia', 'nino-penafrancia'],
    ['--José--María--', 'jose-maria'],
    ['✦✦✦', ''],
  ])('%s → "%s"', (text, slug) => expect(slugify(text)).toBe(slug))

  it.each([
    ['capiz-at-dusk', 'Bea Santos', 'bea-debut-2027'],
    ['pina-and-promise', 'Kat & Jomar', 'kat-jomar-2027'],
    ['sampaguita-morning', 'Baby Eli', 'baby-eli-binyag-2027'],
    ['banderitas-sa-bakuran', 'Lucas', 'lucas-birthday-2027'],
    ['parol-nights', 'The Reyes Christmas Party', 'reyes-christmas-2027'],
    ['open-doors', '✦', 'our-celebration-2027'],
  ])('%s suggests a readable link for %s', (slug, name, link) => {
    expect(suggestSlug(getTemplate(slug)!, name, '2027-05-01')).toBe(link)
  })

  it('every design suggests a link that is allowed', () => {
    for (const t of templateList) expect(['available', 'taken']).toContain(checkSlug(suggestSlug(t, t.sample.fields.name, t.sample.fields.date)).kind)
  })

  it('a taken link offers a free one', () => {
    const r = checkSlug('bea-debut-2027')
    expect(r.kind).toBe('taken')
    if (r.kind === 'taken') expect(checkSlug(r.suggestion).kind).toBe('available')
  })

  it('any random ending is a valid link', () => {
    for (let i = 0; i < 500; i++) expect(checkSlug(withSuffix('my-party', i / 500)).kind).toBe('available')
  })

  it.each(['', 'ab', 'a'.repeat(41), 'Bea', 'bea debut', '-bea', 'bea-', 'bea--debut', 'bea/debut', '../admin', 'béa'])('refuses "%s"', (slug) => {
    expect(checkSlug(slug).kind).toBe('invalid')
  })

  it('reserved words are never given away', () => {
    expect(checkSlug('admin').kind).toBe('reserved')
    expect(checkSlug('api').kind).toBe('reserved')
    for (const w of reservedSlugs) expect(checkSlug(w).kind).not.toBe('available')
  })

  it('no customer can take the address of one of our own pages', () => {
    const own = ['app', 'app/(site)', 'app/(site)/(shop)', 'app/(payload)'].flatMap((d) => readdirSync(d)).map((f) => f.replace(/\.\w+$/, '')).filter((f) => /^[a-z][a-z0-9-]*$/.test(f) && !['layout', 'page', 'not-found', 'globals', 'icon'].includes(f))
    expect(own).toEqual(expect.arrayContaining(['ph', 'o', 'admin', 'api', 'apple-icon']))
    for (const w of own) expect(checkSlug(w).kind, w).not.toBe('available')
  })
})

describe('contact details (FR-22)', () => {
  it.each(['0917 123 4567', '+63 917 123 4567', '639171234567', '9171234567', '(0917) 123-4567'])('reads %s', (typed) => {
    expect(normalizeMobile(typed)).toBe('9171234567')
    expect(isValidMobile(normalizeMobile(typed))).toBe(true)
  })
  it.each(['', '917', '0281234567', '91712345678', 'abc'])('refuses "%s"', (typed) => expect(isValidMobile(normalizeMobile(typed))).toBe(false))
  it('spaces the number as you type', () => {
    expect(formatMobile('9')).toBe('9')
    expect(formatMobile('91712')).toBe('917 12')
    expect(formatMobile('9171234567')).toBe('917 123 4567')
  })
  it('checks emails', () => {
    expect(isValidEmail(' grace@example.com ')).toBe(true)
    for (const e of ['grace', 'grace@', '@example.com', 'a b@example.com', 'grace@example']) expect(isValidEmail(e)).toBe(false)
  })
})

describe('the message to Messenger (FR-26)', () => {
  it('carries the code, the amount and the private link', () => {
    const o = sampleOrder()
    const msg = paidMessage(o, 99)
    expect(msg).toContain(`Order code: ${o.code}`)
    expect(msg).toContain('Amount: ₱99')
    expect(msg).toContain(`https://starlitinvites.com${orderPath(o)}`)
    expect(paidMessage(o)).toContain('Amount: ₱499')
  })
})
