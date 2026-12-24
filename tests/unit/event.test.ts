import { describe, expect, it } from 'vitest'
import { clock, moveProgram, noteTopics, parentLabels, programDrift, readTime, starterProgram } from '@/lib/event'
import { icsFile, googleCalendarUrl, visibleSections } from '@/lib/invitations'
import { keepSample, removeSample, sampleLeft } from '@/lib/samples'
import { decodeDraft, draftToInvitation, encodeDraft, getTemplate, newDraft, normalizeDraft, templateList, timeRange, validateDraft, type Draft, type FieldKey } from '@/lib/templates'

const wedding = getTemplate('pina-and-promise')!
const debut = getTemplate('capiz-at-dusk')!
const party = getTemplate('parol-nights')!
const birthday = getTemplate('banderitas-sa-bakuran')!
const own = (t = wedding, fields: Partial<Record<FieldKey, string>> = {}, more: Partial<Draft> = {}): Draft => {
  const d = newDraft(t)
  return { ...d, ...more, fields: { ...d.fields, ...fields } }
}
const keys = (t: typeof wedding, d: Draft) => sampleLeft(t, d).map((x) => x.key)
const errors = (t: typeof wedding, d: Draft) => validateDraft(t, d).map((x) => x.key)

describe('times people type', () => {
  it.each([['6', '6:00pm'], ['6pm', '6:00pm'], ['6:30 PM', '6:30pm'], ['12nn', '12:00pm'], ['12mn', '12:00am'], ['10', '10:00am'], ['10:15am', '10:15am'], ['18:00', '6:00pm']])('%s is %s', (v, out) => expect(clock(readTime(v)!)).toBe(out))
  it('a bare hour follows the party', () => {
    const at = (v: string, start: number) => clock(readTime(v, start)!)
    expect(at('8', 17 * 60)).toBe('8:00pm')
    expect(at('11', 10 * 60)).toBe('11:00am')
    expect(at('12:30', 10 * 60)).toBe('12:30pm')
    expect(at('1', 18 * 60)).toBe('1:00am')
    expect(at('9am', 17 * 60)).toBe('9:00am')
  })
  it.each(['', 'after mass', '25:00', '6:75', '13pm'])('"%s" is left as typed', (v) => expect(readTime(v)).toBeNull())
})

describe('the program', () => {
  it('starts with the party, for every design', () => {
    for (const t of templateList) {
      const p = starterProgram(t, '17:00')
      expect(p[0].time, t.slug).toBe('5:00pm')
      for (const x of p) expect(x.title.length).toBeLessThanOrEqual(40)
    }
  })
  it('a house blessing starts with the blessing', () => expect(starterProgram(getTemplate('open-doors')!, '10:00')[0].title).toBe('the blessing'))
  it('notices when the party moved later, and moves along', () => {
    const p = starterProgram(debut, '17:00')
    expect(programDrift(p, '17:00')).toBe(0)
    expect(programDrift(p, '18:30')).toBe(90)
    expect(moveProgram([...p, { time: 'after', title: 'x' }], 90).map((x) => x.time)).toEqual(['6:30pm', '7:30pm', '8:00pm', '9:00pm', '10:00pm', '10:30pm', 'after'])
  })
})

describe('a second place', () => {
  const reception = { secondName: 'the reception', secondTime: '18:00', secondVenue: 'Casa Reyes, Tagaytay' }
  it('has its own time, name and map', () => {
    const c = draftToInvitation(wedding, own(wedding, { ...reception, secondMap: 'https://maps.app.goo.gl/x' }, { secondOn: true }))
    expect(c.event.second).toMatchObject({ label: 'the reception', timeLabel: '6:00pm', venue: { name: 'Casa Reyes, Tagaytay', mapLink: 'https://maps.app.goo.gl/x' } })
    expect(c.event.firstLabel).toBe('the ceremony')
    expect(icsFile(c)).toContain('DESCRIPTION:Then the reception: 6:00pm\\, Casa Reyes\\, Tagaytay')
    expect(decodeURIComponent(googleCalendarUrl(c)).replace(/\+/g, ' ')).toContain('Then the reception: 6:00pm')
  })
  it('switched off leaves no trace and asks for nothing', () => {
    const d = own(wedding, { secondTime: '', secondVenue: '' }, { secondOn: false })
    expect(draftToInvitation(wedding, d).event.second).toBeUndefined()
    expect(errors(wedding, d)).toEqual([])
    expect(errors(wedding, { ...d, secondOn: true })).toEqual(expect.arrayContaining(['secondTime', 'secondVenue']))
  })
  it('can’t come before the first', () => {
    expect(errors(wedding, own(wedding, { time: '15:00', secondTime: '14:00' }))).toContain('secondTime')
    expect(errors(wedding, own(wedding, { time: '22:00', secondTime: '00:30' }))).toEqual([])
  })
})

describe('the end time', () => {
  it('reads as a range and ends the calendar event', () => {
    expect(timeRange({ time: '14:00', endTime: '17:00' })).toBe('2:00 – 5:00pm')
    expect(timeRange({ time: '10:00', endTime: '13:00' })).toBe('10:00am – 1:00pm')
    expect(timeRange({ time: '14:00', endTime: '' })).toBe('2:00pm')
    const end = (time: string, endTime: string) => draftToInvitation(birthday, own(birthday, { date: '2027-01-23', time, endTime })).event.end
    expect(end('14:00', '17:00')).toBe('2027-01-23T17:00:00+08:00')
    expect(end('18:00', '01:00')).toBe('2027-01-24T01:00:00+08:00')
    expect(end('14:00', '')).toBe('2027-01-23T20:00:00+08:00')
    expect(end('22:00', '')).toBe('2027-01-24T04:00:00+08:00')
  })
  it('before the start is a slip', () => expect(errors(birthday, own(birthday, { time: '14:00', endTime: '11:00' }))).toEqual(['endTime']))
})

describe('who’s inviting', () => {
  it('names each side of the family after the couple', () => {
    expect(parentLabels('Kat & Jomar')).toEqual(['Kat’s parents', 'Jomar’s parents'])
    expect(parentLabels('Kat and Jomar')).toEqual(['Kat’s parents', 'Jomar’s parents'])
    expect(parentLabels('')[0]).toBe('parents, one side')
  })
  it('shows the parents, and hosts sign the note', () => {
    expect(draftToInvitation(wedding, own(wedding, { hosts: 'A & B', hosts2: 'C & D' })).hosts).toEqual({ line: 'together with their parents', names: ['A & B', 'C & D'] })
    const c = draftToInvitation(party, own(party, { hosts: 'the Finance team' }))
    expect(c.hosts!.line).toBe('hosted by')
    expect(c.content.message.from).toBe('the Finance team')
    expect(draftToInvitation(party, own(party, { hosts: '' })).hosts).toBeUndefined()
  })
})

describe('good to know', () => {
  const shown = (d: Draft) => visibleSections(draftToInvitation(party, d), 'live').some((s) => s.type === 'notes')
  it('shows only when there is something to say', () => {
    expect(shown(own(party))).toBe(false)
    expect(shown(own(party, {}, { notes: [{ key: 'gifts', text: '  ' }] }))).toBe(false)
    const d = own(party, {}, { notes: [{ key: 'gifts', text: 'one gift, ₱500' }] })
    expect(shown(d)).toBe(true)
    expect(draftToInvitation(party, d).content.notes).toEqual([{ key: 'gifts', label: 'exchange gift', text: 'one gift, ₱500' }])
  })
  it('never invents a budget: those notes start empty', () => expect(noteTopics('parties').find((n) => n.key === 'gifts')!.start).toBe(''))
  it('grown-ups only reaches the reply form', () => expect(draftToInvitation(party, own(party, {}, { adultsOnly: true })).rsvp.adultsOnly).toBe(true))
})

describe('our sample words', () => {
  it('every untouched design is full of them, and can be cleared', () => {
    for (const t of templateList) {
      let d = newDraft(t)
      expect(keys(t, d), t.slug).toEqual(expect.arrayContaining(['name', 'date', 'time', 'venue', 'rsvpBy']))
      for (const x of sampleLeft(t, d)) d = x.removable ? removeSample(t, d, x.key) : keepSample(d, x.key)
      expect(keys(t, d), t.slug).toEqual([])
      expect(validateDraft(t, d), t.slug).toEqual([])
    }
  })
  it('a birthday’s “turning seven” counts, a wedding’s “are getting married” doesn’t', () => {
    expect(keys(birthday, newDraft(birthday))).toContain('line')
    expect(keys(wedding, newDraft(wedding))).not.toContain('line')
  })
  it('what the host typed is theirs, and removing ours leaves it', () => {
    const d = own(debut, { name: 'Isabel', hosts: 'Ana Cruz' })
    d.lists.roses.names.push('Tito Ding')
    expect(keys(debut, d)).not.toContain('name')
    expect(keys(debut, d)).toContain('list:roses')
    expect(removeSample(debut, d, 'list:roses').lists.roses.names).toEqual(['Tito Ding'])
  })
  it('a sample date is still ours after the samples have moved on', () => {
    const d = { ...own(debut, { date: '2026-03-01' }), started: { date: '2026-03-01', rsvpBy: '2026-02-20' } }
    expect(keys(debut, d)).toContain('date')
  })
  it('keeping one is remembered, also in a draft link', () => {
    const d = keepSample(newDraft(debut), 'venue')
    expect(keys(debut, decodeDraft(debut, encodeDraft(d))!)).not.toContain('venue')
  })
})

describe('drafts from before', () => {
  it('don’t get our sample parents or reception', () => {
    const d = normalizeDraft(wedding, { template: wedding.slug, fields: { name: 'Ana & Leo' } } as unknown as Draft)
    expect([d.fields.hosts, d.fields.hosts2, d.secondOn, d.schedule, d.notes]).toEqual(['', '', false, [], []])
  })
  it('a damaged one can’t put junk in the new parts', () => {
    const d = normalizeDraft(wedding, { fields: {}, schedule: [null, 'x', { time: 5, title: 'a'.repeat(99) }], notes: [{ key: 'evil', text: 'x' }, { key: 'kids', text: 4 }], kept: 'all', secondOn: 'yes' } as unknown as Draft)
    expect(d.schedule).toEqual([{ time: '', title: 'a'.repeat(40) }])
    expect(d.notes).toEqual([{ key: 'kids', text: '' }])
    expect([d.kept, d.secondOn]).toEqual([[], false])
  })
})
