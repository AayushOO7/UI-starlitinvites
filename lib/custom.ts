import { prices } from '@/lib/pricing'

// B12 · Custom Touch (FR-61…FR-65): the premium, manual workflow. Mock only: requests are kept on
// this device; the partner replies on Messenger with a quote.

export const customTouch = {
  from: prices.customFrom,
  turnaround: '2–3 days',
  revisions: 2,
  /** FR-65: weekly slot cap set by the admin (mock). */
  slotsPerWeek: 6,
  slotsTaken: 4,
}

export const changeOptions = [
  { id: 'colours', label: 'colours', hint: 'e.g. the family’s motif colours' },
  { id: 'pages', label: 'extra pages', hint: 'e.g. the full entourage, a love story' },
  { id: 'layout', label: 'layout', hint: 'move or resize parts of the design' },
  { id: 'wording', label: 'wording', hint: 'a poem, a verse, a longer message' },
  { id: 'special', label: 'something special', hint: 'lola’s favourite flower, a family crest…' },
] as const

export type ChangeId = (typeof changeOptions)[number]['id']

/** Before/after examples: a design, the palette it started in, the one it became, and what was added. */
export const examples = [
  { template: 'capiz-at-dusk', from: 'midnight-foil', to: 'blush-gold', note: 'family colours + a full 18 roses page' },
  { template: 'pina-and-promise', from: 'sage-cream', to: 'ivory-gold', note: 'an entourage page + their own vows verse' },
  { template: 'sampaguita-morning', from: 'sage-cream', to: 'sky-pearl', note: 'lola’s favourite flower, in baby blue' },
]

export const customSteps = [
  { title: 'request', body: 'Tell us what you’d like changed. Your draft comes along automatically.' },
  { title: 'quote', body: 'We reply on Messenger within 1 business day with a price and a date.' },
  { title: 'pay with GCash', body: 'Same easy GCash steps, for the amount we agreed on.' },
  { title: 'proof, revisions, delivered', body: `You get a preview link and up to ${customTouch.revisions} rounds of changes, then your set arrives like any other order.` },
]

/** The Monday after next (FR-65: "when full, the form shows the next available date"). */
export function nextAvailable(now = new Date()) {
  const d = new Date(now)
  d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7) + 7)
  return d.toLocaleDateString('en-PH', { weekday: 'long', day: 'numeric', month: 'long' })
}

export const requestKey = 'starlit:custom-request'
