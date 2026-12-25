import { describe, expect, test } from 'vitest'
import { readFrom } from '@/lib/came-from'
import { cleanDraft } from '@/lib/draft-clean'
import { heldUntil, isExpired, orderUrl, payPath, slugProblem } from '@/lib/orders'
import { newDraft, templates } from '@/lib/templates'

const t = templates['capiz-at-dusk']
const photo = `/api/photos/file/${'a'.repeat(26)}.jpg`

describe('a draft that arrives at the server', () => {
  test('a normal draft comes through as it was', () => {
    const d = newDraft(t)
    d.fields.name = 'Niña Peña'
    d.photos.hero = { src: photo, zoom: 1.5, x: 4, y: -3 }
    expect(cleanDraft(t, JSON.parse(JSON.stringify(d)))).toEqual(d)
  })
  test('photos only from our own server', () => {
    for (const src of ['https://evil.example/x.jpg', 'data:image/svg+xml,<svg/>', 'javascript:alert(1)', '/api/photos/file/../../staff', `${photo}?x=1`]) {
      const d = cleanDraft(t, { ...newDraft(t), photos: { hero: { src, zoom: 1, x: 0, y: 0 } } })!
      expect(d.photos.hero?.src, src).toBe('')
    }
  })
  test('nothing extra, nothing too long, nothing odd', () => {
    const d = cleanDraft(t, { ...newDraft(t), admin: true, palette: 'nope', music: 'nope', fields: { name: 'x'.repeat(5000) }, dressColors: [{ label: 'red', color: 'red;background:url(x)' }, { label: 'ok', color: '#aabbcc' }], lists: { roses: { on: true, label: 5, hint: {}, names: Array(500).fill('n'.repeat(500)) } } })!
    expect(d).not.toHaveProperty('admin')
    expect(d.fields.name.length).toBeLessThanOrEqual(40)
    expect(d.palette).toBe(t.sample.palette)
    expect(d.dressColors).toEqual([{ label: 'ok', color: '#aabbcc' }])
    expect(d.lists.roses.names).toHaveLength(18)
    expect(JSON.stringify(d).length).toBeLessThan(10_000)
  })
  test('rubbish is refused', () => {
    for (const x of [null, 'draft', 5, [], { lists: 'x', fields: 'y' }]) expect(() => cleanDraft(t, x)).not.toThrow()
    expect(cleanDraft(t, null)).toBeNull()
  })
})

test('where a visitor came from, in words', () => {
  expect(readFrom('?utm_source=facebook&utm_campaign=debut-dec&utm_medium=paid')).toBe('ad: facebook · debut-dec')
  expect(readFrom('?ref=bea-debut-2027')).toBe('invitation: bea-debut-2027')
  expect(readFrom('?fbclid=abc')).toBe('a Facebook or Instagram link')
  expect(readFrom('?template=x')).toBeNull()
  expect(readFrom('?ref=<script>alert(1)</script>')).toBe('invitation: scriptalert1script')
})

test('a real order is reached by its private link, never by its code alone', () => {
  const o = { code: 'INV-AB23', id: 'ab23', token: 'x'.repeat(16), origin: 'https://test.example' }
  expect(payPath(o)).toBe(`/ph/pay/ab23-${'x'.repeat(16)}`)
  expect(orderUrl(o)).toBe(`https://test.example/o/ab23-${'x'.repeat(16)}`)
  expect(payPath({ ...o, origin: undefined })).toBe('/ph/pay/INV-AB23')
})

test('the server decides how long an order is held', () => {
  const o = { status: 'awaiting-payment' as const, createdAt: '2027-01-01T00:00:00Z', expiresAt: '2027-01-03T00:00:00Z' }
  expect(heldUntil(o)).toBe(Date.parse(o.expiresAt))
  expect(isExpired(o, Date.parse('2027-01-02T12:00:00Z'))).toBe(false)
  expect(isExpired(o, Date.parse('2027-01-03T00:00:01Z'))).toBe(true)
})

test('links that can never be used', () => {
  expect(slugProblem('admin')?.kind).toBe('reserved')
  expect(slugProblem('a--b')?.kind).toBe('invalid')
  expect(slugProblem('our-party-2027')).toBeNull()
})
