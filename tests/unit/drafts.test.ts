import { describe, expect, it } from 'vitest'
import { icsFile, mapsUrls, stateFromDates, visibleSections } from '@/lib/invitations'
import {
  decodeDraft, draftToInvitation, encodeDraft, getTemplate, initialsOf, newDraft, normalizeDraft, stepsFor, templateList, templatesFor, timeLabel, titleOf,
  validateDraft, type Draft, type FieldKey,
} from '@/lib/templates'

const capiz = getTemplate('capiz-at-dusk')!
const withFields = (fields: Partial<Record<FieldKey, string>>, t = capiz): Draft => ({ ...newDraft(t), secondOn: true, fields: { ...newDraft(t).fields, secondTime: '23:45', secondVenue: 'Casa Reyes', ...fields } })
const errorKeys = (d: Draft, today?: string, t = capiz) => validateDraft(t, d, today).map((e) => e.key)

describe('the designs', () => {
  it('there are 9, each with its own address and one occasion', () => {
    expect(templateList).toHaveLength(9)
    expect(new Set(templateList.map((t) => t.slug)).size).toBe(9)
    expect((['debut', 'wedding', 'christening', 'birthday', 'parties'] as const).map((o) => templatesFor(o).length)).toEqual([2, 2, 2, 1, 2])
  })
  it.each(templateList.map((t) => [t.slug, t] as const))('%s is complete', (_, t) => {
    expect(t.palettes.some((p) => p.id === t.sample.palette)).toBe(true)
    expect(t.palettes.length).toBeGreaterThanOrEqual(3)
    expect(t.tracks.some((x) => x.id === t.sample.music)).toBe(true)
    expect(t.art.hero).toBeTruthy()
    for (const f of t.fields) if (f.max) expect((t.sample.fields[f.key] ?? '').length, f.key).toBeLessThanOrEqual(f.max)
    // every design has a program and good-to-know notes, with or without lists
    expect(stepsFor(t).map((s) => s.id)).toContain('extras')
  })
})

describe('checking a draft before checkout (FR-15)', () => {
  it('needs every required field', () => {
    for (const f of capiz.fields.filter((x) => x.required)) expect(errorKeys(withFields({ [f.key]: '   ' })), f.key).toContain(f.key)
  })
  it('optional fields can be empty', () => expect(errorKeys(withFields({ mapLink: '', message: '', dressCode: '' }))).toEqual([]))
  it('keeps text within the design', () => {
    for (const f of capiz.fields.filter((x) => x.max)) {
      expect(errorKeys(withFields({ [f.key]: 'a'.repeat(f.max!) })), f.key).toEqual([])
      expect(errorKeys(withFields({ [f.key]: 'a'.repeat(f.max! + 1) })), f.key).toEqual([f.key])
    }
  })
  it('the party must be after today', () => {
    const d = withFields({ date: '2027-02-14', rsvpBy: '2027-02-01' })
    expect(errorKeys(d, '2027-02-13')).toEqual([])
    expect(errorKeys(d, '2027-02-14')).toEqual(['date'])
    expect(errorKeys(d, '2027-02-15')).toEqual(['date'])
  })
  it('the RSVP deadline can be the party day, not later', () => {
    expect(errorKeys(withFields({ date: '2027-02-14', rsvpBy: '2027-02-14' }), '2027-01-01')).toEqual([])
    expect(errorKeys(withFields({ date: '2027-02-14', rsvpBy: '2027-02-15' }), '2027-01-01')).toEqual(['rsvpBy'])
  })
  it('the main frame needs a photo or the artwork; the others don’t', () => {
    const d = newDraft(capiz)
    expect(errorKeys({ ...d, photos: { ...d.photos, hero: null } })).toEqual(['photo:hero'])
    expect(errorKeys({ ...d, photos: { hero: d.photos.hero } })).toEqual([])
  })
})

describe('draft links and older drafts (FR-14)', () => {
  it.each(templateList.map((t) => [t.slug, t] as const))('%s survives a draft link', (_, t) => {
    const d = { ...withFields({ name: 'Señora Ñ “Baby” 👑', message: 'line one\nline two & more?' }, t), palette: t.palettes[1].id, music: null }
    const back = decodeDraft(t, encodeDraft(d))!
    expect(back.fields).toEqual(d.fields)
    expect(back.palette).toBe(d.palette)
    expect(back.music).toBeNull()
    expect(back.lists).toEqual(d.lists)
  })
  it('photos never travel in the link', () => {
    const d = newDraft(capiz)
    d.photos.hero = { src: 'data:image/jpeg;base64,SECRET', zoom: 1, x: 0, y: 0 }
    expect(atob(encodeDraft(d).replace(/-/g, '+').replace(/_/g, '/'))).not.toContain('SECRET')
    expect(decodeDraft(capiz, encodeDraft(d))!.photos.hero!.src).toBe('')
  })
  it('a broken link, or one for another design, opens nothing', () => {
    for (const bad of ['', 'nonsense', '%%%', btoa('{"template":'), btoa('null')]) expect(decodeDraft(capiz, bad), bad).toBeNull()
    expect(decodeDraft(getTemplate('blush-letter')!, encodeDraft(newDraft(capiz)))).toBeNull()
  })
  it('junk in a link can’t get into the fields', () => {
    const evil = { ...newDraft(capiz), fields: { name: 42, venue: { a: 1 }, extra: 'x', message: 'hi' } } as unknown as Draft
    const d = decodeDraft(capiz, encodeDraft(evil))!
    expect(Object.values(d.fields).every((v) => typeof v === 'string')).toBe(true)
    expect(d.fields).not.toHaveProperty('extra')
    expect(d.fields.message).toBe('hi')
  })
  it('older drafts are brought up to date', () => {
    const own = { src: 'data:mine', zoom: 2, x: 5, y: 0 }
    const old = { fields: { name: 'Ana' }, lists: { roses: ['Papa', 'Lolo'] }, photos: { hero: own, g1: { src: '/stock.png', sample: true, zoom: 1, x: 0, y: 0 }, g2: null } }
    const d = normalizeDraft(capiz, old as never)
    expect(d.fields.name).toBe('Ana')
    expect(d.fields.venue).toBe(capiz.sample.fields.venue)
    expect(d.lists.roses).toMatchObject({ on: true, names: ['Papa', 'Lolo'] })
    expect(d.photos.hero).toEqual(own)
    expect(d.photos.g1!.src).toBe('')
    expect(d.photos.g2).toBeNull()
    expect(d.listsOn).toBe(true)
  })
  it('two drafts of one design never share their lists', () => {
    newDraft(capiz).lists.roses.names.push('Intruder')
    expect(newDraft(capiz).lists.roses.names).not.toContain('Intruder')
  })
})

describe('names', () => {
  it.each([
    ['capiz-at-dusk', 'Bea Santos', 'Bea’s debut', 'Bea'],
    ['sampaguita-morning', 'Baby Eli', 'Baby Eli’s binyag', 'Baby Eli'],
    ['little-star', 'Mia', 'Mia’s binyag', 'Mia'],
    ['golden-hour', 'Anna & Paolo', 'Anna & Paolo', 'Anna & Paolo'],
    ['banderitas-sa-bakuran', 'Lucas', 'Lucas’s birthday', 'Lucas'],
    ['parol-nights', 'The Reyes Christmas Party', 'The Reyes Christmas Party', 'The Reyes Christmas Party'],
  ])('%s: %s', (slug, name, title, first) => {
    const t = getTemplate(slug)!
    expect(titleOf(t, name)).toBe(title)
    expect(draftToInvitation(t, withFields({ name }, t)).celebrant.firstName).toBe(first)
  })
  it.each([['Kat & Jomar', 'K&J'], ['Bea Santos', 'B'], ['The Reyes Christmas Party', 'R'], ['ñora', 'Ñ'], ['', '✦']])('monogram of "%s" is %s', (n, i) => expect(initialsOf(n)).toBe(i))
  it.each([['00:00', '12:00am'], ['12:00', '12:00pm'], ['17:05', '5:05pm'], ['', '']])('%s reads as "%s"', (t, l) => expect(timeLabel(t)).toBe(l))
})

describe('draft → invitation', () => {
  it('uses the host’s own map link, but only a real web address', () => {
    const url = (mapLink: string) => mapsUrls(draftToInvitation(capiz, withFields({ mapLink })).event.venue).google
    expect(url('https://maps.app.goo.gl/abc')).toBe('https://maps.app.goo.gl/abc')
    for (const bad of ['', 'Manila Hotel', 'javascript:alert(1)', 'data:text/html,x']) expect(url(bad), bad).toMatch(/^https:\/\/www\.google\.com\/maps\/search/)
  })
  it('hides sections that have nothing in them', () => {
    const shown = (d: Draft) => visibleSections(draftToInvitation(capiz, d), 'live').map((s) => s.type)
    expect(shown(newDraft(capiz))).toContain('debutLists')
    expect(shown({ ...newDraft(capiz), listsOn: false })).not.toContain('debutLists')
    expect(shown(withFields({ message: ' ' }))).not.toContain('message')
    expect(shown({ ...withFields({ dressCode: '' }), dressColors: [] })).not.toContain('dressCode')
    expect(shown({ ...newDraft(capiz), schedule: [{ time: '5pm', title: ' ' }] })).not.toContain('schedule')
    expect(shown({ ...newDraft(capiz), schedule: [{ time: '5pm', title: 'dinner' }] })).toContain('schedule')
  })
  it('closes replies after the deadline and says thank you after the party', () => {
    const c = draftToInvitation(capiz, withFields({ date: '2027-02-14', time: '17:00', rsvpBy: '2027-01-31' }))
    const state = (iso: string) => stateFromDates(c, new Date(iso))
    expect(state('2027-01-31T23:58:00+08:00')).toBe('live')
    expect(state('2027-02-01T00:00:00+08:00')).toBe('rsvpClosed')
    expect(state('2027-02-14T20:00:00+08:00')).toBe('rsvpClosed')
    expect(state('2027-02-15T12:00:00+08:00')).toBe('afterEvent')
  })
  it('the calendar file has the right time in UTC', () => {
    const ics = icsFile(draftToInvitation(capiz, withFields({ date: '2027-02-14', time: '17:00' })))
    expect(ics).toContain('DTSTART:20270214T090000Z')
    expect(ics).toContain('SUMMARY:Bea’s debut')
    expect(ics.split('\r\n').at(-1)).toBe('END:VCALENDAR')
  })
})
