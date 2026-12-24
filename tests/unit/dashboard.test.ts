import { describe, expect, it } from 'vitest'
import { initials, partyWords, sameName, sampleGuests, sampleQuestions, stats, timeAgo, toCsv, type Guest } from '@/lib/dashboard'

const guest = (g: Partial<Guest>): Guest => ({ id: 'x', name: 'Ana', reply: 'yes', party: 1, message: '', at: '2027-01-10T04:00:00Z', via: 'link', ...g })

describe('headcounts', () => {
  it('count people who are coming, not replies', () => {
    const s = stats([guest({ party: 3 }), guest({ party: 1 }), guest({ reply: 'maybe', party: 4 }), guest({ reply: 'no', party: 0 })])
    expect(s).toEqual({ going: 2, maybe: 1, no: 1, headcount: 4, kids: 0, grownUps: 4, replies: 4 })
  })
  it('are zero with no replies', () => expect(stats([])).toEqual({ going: 0, maybe: 0, no: 0, headcount: 0, kids: 0, grownUps: 0, replies: 0 }))
  it('count kids and grown-ups apart, only for those coming', () => {
    expect(stats([guest({ party: 4, kids: 2 }), guest({ party: 1 }), guest({ reply: 'maybe', party: 3, kids: 3 })])).toMatchObject({ headcount: 5, kids: 2, grownUps: 3 })
    expect(partyWords({ party: 4, kids: 1 })).toBe('party of 4 · 1 kid')
    expect(partyWords({ party: 2 })).toBe('party of 2')
  })
  it('the sample guests add up for every occasion', () => {
    for (const o of ['debut', 'wedding', 'christening', 'birthday', 'parties'] as const) {
      const g = sampleGuests(o)
      const s = stats(g)
      expect(s.going + s.maybe + s.no).toBe(g.length)
      for (const x of g) expect(x.kids ?? 0).toBeLessThanOrEqual(x.party)
      expect(new Set(g.map((x) => x.id)).size).toBe(g.length)
    }
  })
})

describe('guest names', () => {
  it('spots the same person twice', () => {
    expect(sameName('Tita Liza', ' tita  liza ')).toBe(true)
    expect(sameName('Tita Liza', 'Tita Lisa')).toBe(false)
  })
  it.each([['Tita Liza', 'L'], ['Andrea Cruz', 'AC'], ['the Dela Cruz family', 'DC'], ['', '✦']])('initials of "%s"', (n, i) => expect(initials(n)).toBe(i))
  it('says how long ago', () => {
    const now = Date.parse('2027-01-10T04:00:00Z')
    const ago = (h: number) => timeAgo(new Date(now - h * 36e5).toISOString(), now)
    expect([ago(0.2), ago(5), ago(24), ago(72)]).toEqual(['just now', '5 h ago', 'yesterday', '3 days ago'])
  })
})

describe('CSV export', () => {
  const rows = (g: Guest[]) => toCsv(g, sampleQuestions)
  it('has one column per question and one line per guest', () => {
    const [head, line] = rows([guest({ answers: { meal: 'fish' } })]).split('\n')
    expect(head.split(',').length).toBe(9 + sampleQuestions.length)
    expect(line).toContain('fish')
  })
  it('keeps commas, quotes and line breaks inside one cell', () => {
    expect(rows([guest({ name: 'Cruz, Ana', message: 'She said "yes"\nsee you' })])).toContain('"Cruz, Ana",going,1,1,0,"She said ""yes""\nsee you"')
  })
  it.each(['=HYPERLINK("http://evil")', '+1', '-1', '@SUM(A1)'])('a guest can’t plant a formula: %s', (name) => {
    expect(rows([guest({ name })]).split('\n')[1]).toMatch(/^"?'/)
  })
})
