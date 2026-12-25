import { describe, expect, it } from 'vitest'
import { rangeOf } from '@/cms/storage'
import { maxTries, wait } from '@/cms/queue'
import { sameDraft, withoutPhotos } from '@/lib/draft-clean'
import { fileKinds, orderWhat, paidMessage, sampleOrder } from '@/lib/orders'
import { newDraft, templateList, templates } from '@/lib/templates'

describe('which files an order gets (§1.2)', () => {
  it('the set gets all four, the reel last because it takes longest', () => expect(fileKinds('complete')).toEqual(['feed', 'story', 'print', 'reel']))
  it('one piece gets its own', () => {
    expect(fileKinds('image')).toEqual(['feed', 'story'])
    expect(fileKinds('reel')).toEqual(['reel'])
    expect(fileKinds('live')).toEqual([])
  })
})

describe('what is being paid for, in words', () => {
  it('names the order', () => {
    expect(orderWhat({ product: 'complete', rsvpPlus: true })).toBe('complete set + RSVP Plus')
    expect(orderWhat({ product: 'image', rsvpPlus: true })).toBe('invitation image') // no page, no RSVP
  })
  it('names the earlier order for an extra', () => {
    const extra = { kind: 'rerender' as const, code: 'INV-AB12', link: 'ab12-x' }
    expect(orderWhat({ product: 'complete', rsvpPlus: false, extra })).toBe('new files for INV-AB12')
    expect(paidMessage({ ...sampleOrder(), extra: { ...extra, kind: 'upgrade' } }, 450)).toContain('upgrade to the complete set for INV-AB12')
  })
})

describe('did they change anything?', () => {
  const d = newDraft(templates['little-star'])
  it('saving again is no change, even when the database sorts the words differently', () => {
    const back = Object.fromEntries(Object.entries(structuredClone(d)).reverse()) as typeof d
    expect(sameDraft(d, { ...back, updatedAt: 5, kept: ['x'] })).toBe(true)
  })
  it('one letter, colour or photo is', () => {
    expect(sameDraft(d, { ...d, fields: { ...d.fields, name: `${d.fields.name}!` } })).toBe(false)
    expect(sameDraft(d, { ...d, palette: 'noche' })).toBe(false)
    expect(sameDraft(d, { ...d, photos: { ...d.photos, hero: { src: '/api/photos/file/a.jpg', zoom: 1, x: 0, y: 0 } } })).toBe(false)
  })
})

describe('after the photos are deleted', () => {
  it.each(templateList)('$slug shows its own artwork again, never a broken picture', (t) => {
    const d = newDraft(t)
    const photos = Object.fromEntries(t.frames.map((f) => [f.id, { src: '/api/photos/file/a.jpg', zoom: 2, x: 0, y: 0 }]))
    expect(Object.values(withoutPhotos(t, { ...d, photos }).photos).some((p) => p?.src)).toBe(false)
  })
})

describe('a design survives being kept with an order', () => {
  it.each(templateList)('$slug', (t) => expect(JSON.parse(JSON.stringify(t))).toEqual(t))
})

describe('a file in pieces', () => {
  it.each([
    [null, null], ['bytes=0-', [0, 99]], ['bytes=10-19', [10, 19]], ['bytes=90-500', [90, 99]], ['bytes=-5', [95, 99]], ['bytes=100-', 'wrong'], ['bytes=9-3', 'wrong'], ['bytes=-', null], ['bytes=0-1,5-6', null],
  ])('%s', (header, range) => expect(rangeOf(header, 100)).toEqual(range))
})

it('retries twice, a little later each time (FR-35)', () => {
  expect(maxTries).toBe(3)
  expect([wait(1), wait(2)]).toEqual([20, 40])
})
