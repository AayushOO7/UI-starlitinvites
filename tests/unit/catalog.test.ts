import { describe, expect, it } from 'vitest'
import { differences } from '@/cms/changes'
import { limits } from '@/cms/shop'
import { changesOnly, designDefaults, inSeason, launchCatalog, occasionDefaults, openShop, type CatalogData } from '@/lib/catalog'
import { occasionGroups } from '@/lib/site-data'
import { getTemplate, paletteLibrary, templateList } from '@/lib/templates'

const day = '2026-10-10'
const shop = (patch: Partial<CatalogData> = {}, today = day) => openShop({ ...launchCatalog, ...patch }, today, paletteLibrary)

describe('seasons', () => {
  it('September to December', () => {
    const s = { from: 9, until: 12 }
    expect(['2026-08-31', '2026-09-01', '2026-12-31', '2027-01-01'].map((d) => inSeason(s, d))).toEqual([false, true, true, false])
  })
  it('over the new year', () => {
    const s = { from: 11, until: 2 }
    expect(['2026-10-31', '2026-11-01', '2027-02-28', '2027-03-01'].map((d) => inSeason(s, d))).toEqual([false, true, true, false])
  })
  it('one month, and no season at all', () => {
    expect(inSeason({ from: 2, until: 2 }, '2027-02-14')).toBe(true)
    expect(inSeason(null, day)).toBe(true)
  })
  it('Parol Nights only sells from September', () => {
    expect(shop({}, '2027-08-31').shows('parol-nights')).toBe(false)
    expect(shop({}, '2027-08-31').quickOccasions.some((q) => 'design' in q && q.design === 'parol-nights')).toBe(false)
    expect(shop({}, '2027-09-01').shows('parol-nights')).toBe(true)
  })
})

describe('what is on sale', () => {
  it('without changes it is exactly the designs in the code', () => {
    expect(shop().templates.map((t) => t.slug)).toEqual(templateList.map((t) => t.slug))
    for (const t of templateList) expect(shop().getTemplate(t.slug)).toEqual({ ...t, isNew: !!t.isNew, foil: !!t.foil, featured: !!t.featured })
  })

  it('a hidden design leaves the lists, but old orders still find it', () => {
    const s = shop({ designs: { 'blush-letter': { visible: false } } })
    expect(s.templatesFor('debut').map((t) => t.slug)).toEqual(['capiz-at-dusk'])
    expect(s.totalDesigns).toBe(8)
    expect(s.occasions.find((o) => o.slug === 'debut')?.designs).toBe(1)
    expect(s.getTemplate('blush-letter')?.name).toBe('Blush Letter')
  })

  it('hiding an occasion hides its designs', () => {
    const s = shop({ occasions: { wedding: { visible: false } } })
    expect(s.occasions.map((o) => o.slug)).not.toContain('wedding')
    expect(s.templatesFor('wedding')).toEqual([])
    expect(s.getTemplate('golden-hour')).toBeTruthy()
  })

  it('new words, order and colours', () => {
    const s = shop({ designs: { 'open-doors': { name: 'Open House', order: 1, palettes: [paletteLibrary[0].id] } } })
    expect(s.templates[0].name).toBe('Open House')
    expect(s.templates[0].palettes).toHaveLength(1)
    expect(s.templates[0].sample.palette).toBe(paletteLibrary[0].id)
  })

  it('only what changed travels to the page', () => {
    const base = designDefaults(getTemplate('capiz-at-dusk')!)
    expect(changesOnly(base, structuredClone(base))).toEqual({})
    expect(changesOnly(base, { ...base, name: 'New' })).toEqual({ name: 'New' })
  })
})

describe('the admin accepts everything the site came with', () => {
  it.each(templateList.map((t) => [t.slug, designDefaults(t)] as const))('%s', (_, d) => {
    for (const k of ['name', 'kind', 'mood', 'description'] as const) expect(d[k].length, k).toBeLessThanOrEqual(limits[k])
    for (const k of ['title', 'cardLine', 'pastLine', 'kicker'] as const) expect(d.wording[k].length, k).toBeLessThanOrEqual(limits[k])
    expect(d.wording.title).toMatch(/\{(first|name)\}/)
    expect(d.wording.galleryEyebrow.length).toBeLessThanOrEqual(limits.eyebrow)
    expect((d.wording.listsHeading?.eyebrow ?? '').length).toBeLessThanOrEqual(limits.eyebrow)
    expect((d.wording.listsHeading?.title ?? '').length).toBeLessThanOrEqual(limits.heading)
    for (const l of d.lists) {
      expect(l.label.length, l.key).toBeLessThanOrEqual(limits.listLabel)
      expect(l.hint.length, l.key).toBeLessThanOrEqual(limits.listHint)
    }
  })
  it.each(occasionGroups.map((o) => [o.slug, occasionDefaults(o)] as const))('%s', (_, o) => {
    expect(o.name.length).toBeLessThanOrEqual(limits.occasionName)
    expect(o.local.length).toBeLessThanOrEqual(limits.occasionLocal)
    expect(o.note.length).toBeLessThanOrEqual(limits.occasionNote)
    for (const t of o.types) expect(t.length, t).toBeLessThanOrEqual(limits.type)
  })
})

describe('the change log', () => {
  it('says what changed, from what to what', () => {
    expect(differences({ complete: 499, live: 399, updatedAt: 'x' }, { complete: 549, live: 399, updatedAt: 'y' })).toEqual(['complete: 499 → 549'])
    expect(differences({ visible: true, seasonFrom: null }, { visible: false, seasonFrom: '9' })).toEqual(['visible: yes → no', 'season from: empty → 9'])
    expect(differences({ wording: { title: 'a' } }, { wording: { title: 'b' } })).toEqual(['wording › title: a → b'])
  })
  it('never repeats passwords or logins', () => {
    expect(differences({ hash: 'a', salt: 'b', sessions: [], password: '1' }, { hash: 'c', salt: 'd', sessions: [1], password: '2' })).toEqual([])
  })
})
