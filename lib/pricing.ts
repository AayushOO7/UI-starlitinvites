// Prices (PHP). The partner changes them in the admin; these are the launch prices
// (docs/functional-requirements.md §1.2), used until a price is changed there.
// Pages never import a price: they ask the catalog (`useCatalog()` or `await getCatalog()`).

export const launchPrices = {
  complete: 499,
  live: 399,
  image: 49,
  reel: 199,
  rsvpPlus: 99, // at checkout, only with the Live Invitation
  rsvpPlusLater: 149, // bought later from the dashboard
  customFrom: 999,
  rerender: 49, // after the two free fixes within 48 h
}

export type Prices = typeof launchPrices
export type PriceKey = keyof Prices
export type ProductKey = 'complete' | 'live' | 'image' | 'reel'

/** What the complete set would cost piece by piece (₱647), and the saving (₱148). */
export const separately = (p: Prices) => p.live + p.image + p.reel
export const saving = (p: Prices) => separately(p) - p.complete

/** How much more the complete set costs than one piece (₱100, ₱450, ₱300). */
export const upgradeDifference = (p: Prices, piece: ProductKey) => Math.max(0, p.complete - p[piece])

/** Why a price list can't be used: the site says "save ₱…" and "₱… more", so those must stay true. */
export function priceProblem(p: Prices): { key: PriceKey; message: string } | null {
  for (const key of Object.keys(launchPrices) as PriceKey[]) {
    if (!Number.isInteger(p[key]) || p[key] < 1 || p[key] > 99_999) return { key, message: 'A price is a whole number of pesos, from 1 to 99,999.' }
  }
  if (saving(p) < 1) return { key: 'complete', message: `The complete set must cost less than its pieces bought one by one (₱${formatPeso(separately(p))}), because the site says how much it saves.` }
  for (const key of ['live', 'image', 'reel'] as const) {
    if (p[key] >= p.complete) return { key, message: `One piece must cost less than the complete set (₱${formatPeso(p.complete)}).` }
  }
  return null
}

/** 1499 → "1,499" (the ₱ sign is set separately, smaller, in the UI). */
export function formatPeso(amount: number) {
  return amount.toLocaleString('en-PH')
}

export const completeSet = [
  { name: 'Live Invitation', detail: 'one link with an opener, music and RSVP' },
  { name: 'invitation image', detail: 'feed 4:5 + story 9:16' },
  { name: 'vertical reel', detail: '15 to 30 seconds, with music' },
  { name: 'print-ready PDF', detail: '5×7 with bleed, for lola' },
] as const

export const completeExtras = [
  'RSVP page with a live guest list',
  'QR code to your invitation on every file',
  'two free fixes within 48 hours',
] as const

export type SinglePiece = {
  key: 'live' | 'image' | 'reel'
  name: string
  price: number
  /** Image and reel are files only: no invitation page, no RSVP (FR-53b). */
  filesOnly: boolean
  tagline: string
  includes: string[]
}

// Single pieces: clear secondary options under the complete set (founder, 2026-11-30).
export const singlePieces = (prices: Prices): SinglePiece[] => [
  {
    key: 'live',
    name: 'Live Invitation',
    price: prices.live,
    filesOnly: false,
    tagline: 'the link your guests open',
    includes: ['animated opener with music', 'RSVP with a live guest list', 'countdown, map and program', 'edit the details anytime'],
  },
  {
    key: 'image',
    name: 'Invitation image',
    price: prices.image,
    filesOnly: true,
    tagline: 'for the feed and stories',
    includes: ['feed 4:5 + story 9:16', 'high-resolution PNG'],
  },
  {
    key: 'reel',
    name: 'Vertical reel',
    price: prices.reel,
    filesOnly: true,
    tagline: 'for Messenger, Viber and TikTok',
    includes: ['15 to 30 second MP4 with music', 'plays right inside Messenger', 'cover image included'],
  },
]


export const addOns = (prices: Prices) => [
  { name: 'RSVP Plus', price: `+₱${prices.rsvpPlus}`, detail: `headcounts per event, reminders, guest list export. With the Live Invitation; ₱${prices.rsvpPlusLater} if added later.` },
  { name: 'Custom Touch', price: `from ₱${formatPeso(prices.customFrom)}`, detail: 'we personalize the design for you: colors, extra pages, special requests. Arranged on Messenger.' },
  { name: 'Extra re-render', price: `₱${prices.rerender}`, detail: 'after your two free fixes within 48 hours, for new details on the files.' },
]
