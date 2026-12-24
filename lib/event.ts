import type { Occasion } from '@/lib/templates'

// What each occasion needs besides the basics (docs/users.md, "What each event needs"): who's inviting,
// a second stop, the program, and the short "good to know" notes. Words only; every part is optional.

export const eventWords: Record<
  Occasion,
  {
    /** The first place, named only when there are two. */
    first: string
    /** The second place's usual name; the host can change it. */
    second: string
    secondHint: string
    /** Small line over the hosts' names on the invitation. */
    hostsLine: string
  }
> = {
  debut: { first: 'the party', second: 'the after-party', secondHint: 'dinner or dancing somewhere else after', hostsLine: 'with love from' },
  wedding: { first: 'the ceremony', second: 'the reception', secondHint: 'where to go after the ceremony', hostsLine: 'together with their parents' },
  christening: { first: 'the baptism', second: 'the lunch', secondHint: 'where to go after the church', hostsLine: 'with love from' },
  birthday: { first: 'the party', second: 'the after-party', secondHint: 'if the fun moves somewhere else', hostsLine: 'with love from' },
  parties: { first: 'first stop', second: 'the salu-salo', secondHint: 'if the food is somewhere else', hostsLine: 'hosted by' },
}

/** "Kat & Jomar" → "Kat’s parents", "Jomar’s parents", so nobody mixes up the two sides. */
export function parentLabels(names: string): [string, string] {
  const two = names.split(/\s*(?:&|\band\b|\bat\b)\s*/i).map((n) => n.trim()).filter(Boolean)
  return two.length === 2 ? [`${two[0]}’s parents`, `${two[1]}’s parents`] : ['parents, one side', 'parents, the other side']
}

/* ─── times ────────────────────────────────────────────────────────────── */

export const minutesOf = (hhmm: string) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm)
  return m ? Number(m[1]) * 60 + Number(m[2]) : null
}

/** 1050 → "5:30pm" (past midnight wraps round). */
export function clock(minutes: number) {
  const m = ((minutes % 1440) + 1440) % 1440
  const h = Math.floor(m / 60)
  return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')}${h >= 12 ? 'pm' : 'am'}`
}

/** What people type for a time ("6", "6pm", "6:30 PM", "12nn") → minutes, or null. A bare hour is the first one after the party starts. */
export function readTime(typed: string, start: number | null = null): number | null {
  const m = /^\s*(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm|nn|mn|a|p)?\.?\s*$/i.exec(typed)
  if (!m) return null
  const h = Number(m[1])
  const min = Number(m[2] ?? 0)
  const half = m[3]?.toLowerCase()
  if (min > 59 || h > 23 || (half && (h > 12 || h === 0))) return null
  if (half === 'nn') return 720 + min
  if (half === 'mn') return min
  if (half) return (h % 12) * 60 + min + (half.startsWith('p') ? 720 : 0)
  const bare = h * 60 + min
  if (h === 0 || h > 12) return bare
  if (start !== null) return [bare % 720, (bare % 720) + 720].find((x) => x >= start) ?? bare % 720
  return h <= 7 ? bare + 720 : bare
}

/* ─── the program ──────────────────────────────────────────────────────── */

export type ProgramItem = { time: string; title: string }
export const programMax = 10

const starters: Record<Occasion, [number, string][]> = {
  debut: [[0, 'arrival & photos'], [60, 'grand entrance'], [90, 'dinner'], [150, '18 roses & candles'], [210, 'cotillion'], [240, 'cake & party']],
  wedding: [[0, 'ceremony'], [60, 'photos'], [150, 'reception & dinner'], [240, 'first dance'], [270, 'party']],
  christening: [[0, 'baptism'], [60, 'photos with baby'], [120, 'lunch']],
  birthday: [[0, 'welcome & games'], [60, 'food'], [90, 'pabitin & palayok'], [120, 'cake & candles']],
  parties: [[0, 'welcome'], [60, 'dinner'], [120, 'games'], [180, 'exchange gift']],
}
/** A house blessing starts with the blessing, not with games. */
const byTemplate: Record<string, [number, string][]> = {
  'open-doors': [[0, 'the blessing'], [60, 'food & company'], [120, 'house tour']],
}

/** A ready-made start for the program, timed from the party's own start. */
export function starterProgram(t: { slug: string; occasion: Occasion }, startTime: string): ProgramItem[] {
  const start = minutesOf(startTime)
  return (byTemplate[t.slug] ?? starters[t.occasion]).map(([after, title]) => ({ title, time: start === null ? '' : clock(start + after) }))
}

/** How far the program is from the party's start (minutes), when the party moved and the program didn't. */
export function programDrift(program: ProgramItem[], startTime: string): number {
  const start = minutesOf(startTime)
  const first = program.map((x) => readTime(x.time)).find((m) => m !== null) ?? null
  if (start === null || first === null || first >= start) return 0
  return start - first
}

export const moveProgram = (program: ProgramItem[], by: number): ProgramItem[] =>
  program.map((x) => {
    const m = readTime(x.time)
    return m === null ? x : { ...x, time: clock(m + by) }
  })

/* ─── good to know ─────────────────────────────────────────────────────── */

export type NoteKey = 'kids' | 'seats' | 'gifts' | 'bring' | 'parking' | 'more'
export type Note = { key: NoteKey; text: string }
/** `start` is filled in for the host to change; `hint` only shows as grey help, so nothing made-up is ever published. */
export type NoteTopic = { key: NoteKey; label: string; start: string; hint: string }
export const noteMax = 140

export const adultsOnlyText = 'We love your little ones, but this one is just for grown-ups.'
const kids: NoteTopic = { key: 'kids', label: 'kids', start: 'Kids are welcome! Please count them in your reply.', hint: 'are kids welcome?' }
const seats: NoteTopic = { key: 'seats', label: 'seats', start: 'We’ve saved seats for the names on your invitation. Please reply for everyone in your party.', hint: 'who the seats are for' }
const gifts: NoteTopic = { key: 'gifts', label: 'gifts', start: 'Having you there is the best gift.', hint: 'a kind word about gifts' }
const swap: NoteTopic = { key: 'gifts', label: 'exchange gift', start: '', hint: 'e.g. one wrapped gift, ₱300 to ₱500, no names on it' }
const bring: NoteTopic = { key: 'bring', label: 'what to bring', start: '', hint: 'e.g. a dish to share, swimwear, socks for the playroom' }
const parking: NoteTopic = { key: 'parking', label: 'parking', start: '', hint: 'e.g. free parking behind the church, look for the blue gate' }
const more: NoteTopic = { key: 'more', label: 'one more thing', start: '', hint: 'anything else guests should know' }

const topics: Record<Occasion, NoteTopic[]> = {
  debut: [seats, kids, gifts, parking, more],
  wedding: [seats, kids, gifts, parking, more],
  christening: [kids, gifts, parking, more],
  birthday: [kids, bring, gifts, parking, more],
  parties: [swap, bring, kids, parking, more],
}
export const noteTopics = (o: Occasion) => topics[o]
