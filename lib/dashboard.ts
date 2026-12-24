import type { Occasion } from '@/lib/templates'

// B10 · the host dashboard's mock data (FR-42…FR-48, RSVP Plus §1.3). Kept on this device
// (localStorage) until the backend exists. Every reply has a name and a headcount (FR-53).

export type Reply = 'yes' | 'maybe' | 'no'
export type Guest = {
  id: string
  name: string
  reply: Reply
  /** People in this reply, including the guest (0 for "sending love"). */
  party: number
  /** How many of them are kids. */
  kids?: number
  message: string
  at: string
  /** 'manual' = added by the host (e.g. lola replied by phone, FR-47). */
  via: 'link' | 'manual'
  /** RSVP Plus: which parts of the day they'll join. */
  functions?: string[]
  /** RSVP Plus: answers to custom questions, by question id. */
  answers?: Record<string, string>
}

export type Question = { id: string; text: string; kind: 'choice' | 'short'; options: string[] }

export const replyLabel: Record<Reply, string> = { yes: 'count me in!', maybe: 'I’ll try my best', no: 'sending love' }
export const replyShort: Record<Reply, string> = { yes: 'going', maybe: 'maybe', no: 'can’t' }

/** RSVP Plus per-function headcounts (FR-42, §1.3). */
export const functionsFor: Record<Occasion, string[]> = {
  debut: ['the program', 'dinner & dance'],
  wedding: ['ceremony', 'reception'],
  christening: ['the baptism', 'the lunch'],
  birthday: ['the party', 'the cake & candles'],
  parties: ['dinner', 'games & exchange gift'],
}

export const sampleQuestions: Question[] = [
  { id: 'meal', text: 'what would you like for dinner?', kind: 'choice', options: ['chicken', 'fish', 'vegetarian'] },
  { id: 'song', text: 'a song that gets you dancing?', kind: 'short', options: [] },
]

const people: [string, Reply, number, string, string?][] = [
  ['Lola Cora', 'yes', 1, 'Wouldn’t miss it, apo!', 'manual'],
  ['Tita Liza', 'yes', 3, 'Bringing the twins!'],
  ['Ninong Carlo', 'yes', 2, 'See you there!'],
  ['Kuya Migs', 'yes', 1, 'Ready to dance.'],
  ['Ate Steph', 'maybe', 2, 'Will try after my shift.'],
  ['Tito Jun', 'yes', 4, 'The whole family is coming.'],
  ['Ninang Pia', 'yes', 2, ''],
  ['Andrea Cruz', 'yes', 1, 'So excited!'],
  ['Carmela Reyes', 'no', 0, 'Sending love from Dubai ✦'],
  ['Denise Lim', 'yes', 2, ''],
  ['Erika Santos', 'maybe', 1, 'Checking my flight.'],
  ['Faye Garcia', 'yes', 1, 'Count me in!'],
  ['Gwen Mendoza', 'yes', 2, 'With my plus one.'],
  ['the Dela Cruz family', 'yes', 5, 'All five of us!'],
  ['Tita Baby', 'yes', 2, ''],
  ['Tito Ramon', 'no', 0, 'Sorry, out of town. Congrats!'],
  ['Chloe Tan', 'yes', 1, ''],
  ['Enzo Villanueva', 'maybe', 1, ''],
  ['Ninang Joy', 'yes', 2, 'We’ll bring leche flan.'],
  ['Kuya Paolo', 'yes', 1, ''],
]

const sampleKids: Record<string, number> = { 'Tita Liza': 2, 'Tito Jun': 2, 'the Dela Cruz family': 3 }

/** Sample replies, newest first, spread over the last two weeks. */
export function sampleGuests(occasion: Occasion): Guest[] {
  const fns = functionsFor[occasion]
  const now = Date.now()
  return people.map(([name, reply, party, message, via], i) => ({
    id: `g${i + 1}`,
    name,
    reply,
    party,
    kids: sampleKids[name] ?? 0,
    message,
    at: new Date(now - (i * 15 + (i % 3) * 7) * 36e5).toISOString(),
    via: via === 'manual' ? 'manual' : 'link',
    functions: reply === 'no' ? [] : i % 4 === 0 ? [fns[1]] : fns,
    answers: (reply === 'no' ? {} : { meal: sampleQuestions[0].options[i % 3], song: i % 2 ? 'Dancing Queen' : '' }) as Record<string, string>,
  }))
}

/** The host's own guest list (RSVP Plus "who hasn't replied"): pasted names, one per line. */
export const sampleInvited = [
  'Lola Cora', 'Tita Liza', 'Ninong Carlo', 'Kuya Migs', 'Ate Steph', 'Tito Jun', 'Ninang Pia', 'Andrea Cruz',
  'Tito Boy', 'Tita Mila', 'Ninong Rey', 'Bianca Uy', 'Paolo Sison', 'Tita Nena', 'Lolo Ramon',
]

export function stats(guests: Guest[]) {
  const going = guests.filter((g) => g.reply === 'yes')
  const headcount = going.reduce((n, g) => n + g.party, 0)
  const kids = going.reduce((n, g) => n + (g.kids ?? 0), 0)
  return {
    going: going.length,
    maybe: guests.filter((g) => g.reply === 'maybe').length,
    no: guests.filter((g) => g.reply === 'no').length,
    headcount,
    kids,
    grownUps: headcount - kids,
    replies: guests.length,
  }
}

/** "party of 4", "party of 4 · 2 kids" */
export const partyWords = (g: Pick<Guest, 'party' | 'kids'>) => `party of ${g.party}${g.kids ? ` · ${g.kids} ${g.kids === 1 ? 'kid' : 'kids'}` : ''}`

/** "Tita Liza" and "tita liza " are the same person (FR edge case: replies twice). */
export const sameName = (a: string, b: string) => a.trim().toLowerCase().replace(/\s+/g, ' ') === b.trim().toLowerCase().replace(/\s+/g, ' ')

export const dashKey = (orderId: string) => `starlit:dash:${orderId}`

export function initials(name: string) {
  const parts = name.replace(/^(the|tita|tito|ninong|ninang|lola|lolo|kuya|ate)\s+/i, '').split(/\s+/).filter(Boolean)
  return (parts[0]?.[0] ?? '✦').toUpperCase() + (parts[1]?.[0] ?? '').toUpperCase()
}

export function timeAgo(iso: string, now = Date.now()) {
  const h = Math.round((now - new Date(iso).getTime()) / 36e5)
  if (h < 1) return 'just now'
  if (h < 24) return `${h} h ago`
  const d = Math.round(h / 24)
  return d === 1 ? 'yesterday' : `${d} days ago`
}

/** A CSV the host can open in Excel or Google Sheets (RSVP Plus export). */
export function toCsv(guests: Guest[], questions: Question[]) {
  const head = ['name', 'reply', 'party size', 'grown-ups', 'kids', 'message', 'replied on', 'added by', 'joining', ...questions.map((q) => q.text)]
  const rows = guests.map((g) => [
    g.name,
    replyShort[g.reply],
    String(g.party),
    String(g.party - (g.kids ?? 0)),
    String(g.kids ?? 0),
    g.message,
    new Date(g.at).toLocaleDateString('en-PH'),
    g.via === 'manual' ? 'host' : 'guest',
    (g.functions ?? []).join(' + '),
    ...questions.map((q) => g.answers?.[q.id] ?? ''),
  ])
  // Guests type their own names and notes: a leading = + - @ would run as a formula in Excel.
  const safe = (v: string) => (/^[=+\-@\t\r]/.test(v) ? `'${v}` : v)
  const esc = (raw: string) => {
    const v = safe(raw)
    return /[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v
  }
  return [head, ...rows].map((r) => r.map(esc).join(',')).join('\n')
}
