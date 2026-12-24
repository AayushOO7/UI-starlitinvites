import { describe, expect, it } from 'vitest'
import { addDays, beaSample, dateLabel, phToday, SAMPLE_MARGIN_DAYS, sampleShift, YEAR } from '@/lib/dates'
import { freshSample, invitations, stateFromDates } from '@/lib/invitations'
import { newDraft, sampleDates, templateList, validateDraft } from '@/lib/templates'

const weekday = (iso: string) => new Date(`${iso}T00:00:00Z`).getUTCDay()
const days = Array.from({ length: 160 }, (_, i) => addDays('2026-12-24', i * 11)) // almost five years

describe('today is the Philippine date', () => {
  it.each([
    ['2027-02-13T15:59:00Z', '2027-02-13'],
    ['2027-02-13T16:00:00Z', '2027-02-14'],
    ['2026-12-31T16:30:00Z', '2027-01-01'],
  ])('%s → %s', (utc, ph) => expect(phToday(new Date(utc))).toBe(ph))
  it('adds days across months and leap years', () => {
    expect(addDays('2027-12-31', 1)).toBe('2028-01-01')
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
  })
  it('knows the weekday', () => {
    expect(dateLabel('2027-02-14')).toBe('sunday · 14 february 2027')
    expect(dateLabel('')).toBe('date to follow')
  })
})

describe('sample dates never go stale', () => {
  it('stay put while fresh and move a whole step when not', () => {
    expect(sampleShift('2027-01-31', 91, '2027-01-24')).toBe(0)
    expect(sampleShift('2027-01-31', 91, '2027-01-25')).toBe(91)
    expect(sampleShift('2026-12-15', YEAR, '2026-12-24')).toBe(364)
  })

  it.each(templateList.map((t) => [t.slug, t] as const))('%s is orderable as it comes, on any day for years', (_, t) => {
    const first = newDraft(t).fields
    for (const today of days) {
      const f = { ...first, ...sampleDates(t, { date: first.date, rsvpBy: first.rsvpBy }, today) }
      expect(validateDraft(t, { ...newDraft(t), fields: f }, today), today).toEqual([])
      expect(f.rsvpBy >= addDays(today, SAMPLE_MARGIN_DAYS), `${today} RSVP by ${f.rsvpBy}`).toBe(true)
      expect(weekday(f.date)).toBe(weekday(first.date))
    }
  })

  it('Christmas stays in December', () => {
    const t = templateList.find((x) => x.seasonal)!
    for (const today of days) expect(sampleDates(t, { date: '2026-12-19', rsvpBy: '2026-12-15' }, today).date.slice(5, 7)).toBe('12')
  })

  it.each(Object.values(invitations).map((c) => [c.slug, c] as const))('/%s always opens as a live invitation', (_, config) => {
    for (const today of days) {
      const c = freshSample(config, today)
      expect(stateFromDates(c, new Date(`${today}T12:00:00+08:00`)), today).toBe('live')
      expect(c.event.dateLabel).toBe(dateLabel(c.event.start.slice(0, 10)))
      expect(c.event.start.slice(10)).toBe(config.event.start.slice(10))
    }
  })

  it('the home page and Bea’s invitation agree', () => {
    expect(invitations['bea-debut-2027'].event.start.slice(0, 10)).toBe(beaSample.date)
    expect(invitations['bea-debut-2027'].rsvp.deadline.slice(0, 10)).toBe(beaSample.rsvpBy)
  })
})
