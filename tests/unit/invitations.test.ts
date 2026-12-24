import { describe, expect, it } from 'vitest'
import { isDark, occasionWords, timeAbroad } from '@/lib/invitations'
import { paletteLibrary } from '@/lib/templates'

describe('the start time for guests abroad', () => {
  const start = '2027-04-24T15:00:00+08:00'
  it('shows Philippine time and the time in Dubai', () => {
    expect(timeAbroad(start, 'Asia/Dubai')).toBe('3:00pm Philippine time · 11:00am where you are')
  })
  it('names the day when it is a different one there', () => {
    expect(timeAbroad(start, 'America/Los_Angeles')).toBe('3:00pm Philippine time · 12:00am where you are')
    expect(timeAbroad('2027-04-24T10:00:00+08:00', 'America/Los_Angeles')).toBe('10:00am Philippine time · Friday 7:00pm where you are')
  })
  it('says nothing at home, or anywhere on the same clock', () => {
    expect(timeAbroad(start, 'Asia/Manila')).toBeNull()
    expect(timeAbroad(start, 'Asia/Singapore')).toBeNull()
  })
})

describe('writing on the envelope', () => {
  it('is light on dark envelopes and dark on pale ones', () => {
    const dark = (id: string) => isDark(paletteLibrary.find((p) => p.id === id)!.theme.envelope)
    expect(['noche', 'midnight-foil', 'sage-cream', 'lavender-pearl', 'blush-gold'].filter((x) => !dark(x))).toEqual([])
    expect(dark('ivory-gold')).toBe(false)
  })
})

it('only weddings and family events are signed by a family', () => {
  expect(occasionWords.parties.from).not.toContain('family')
  expect(occasionWords.debut.behindDoors).not.toContain('families')
})
