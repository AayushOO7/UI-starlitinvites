import { isReservedSlug } from '@/lib/invitations'
import { launchPrices, upgradeDifference, type Prices, type ProductKey } from '@/lib/pricing'
import type { Draft, Occasion, Template } from '@/lib/templates'

// Orders (B4 checkout → B5 pay → B6 order page). Real orders live on the server (cms/till.ts). The
// sample order, and every order when there is no database, stays on this device (localStorage).
// Order codes are matched against the GCash message
// and the Messenger screenshot (FR-24), so they are short, uppercase and unambiguous.

export type { ProductKey }

export const productName: Record<ProductKey, string> = {
  complete: 'complete set',
  live: 'Live Invitation',
  image: 'invitation image',
  reel: 'vertical reel',
}

/** Does this product come with the invitation page (and so a link, RSVP and RSVP Plus)? */
export const hasLiveInvitation = (p: ProductKey) => p === 'complete' || p === 'live'

export type Order = {
  code: string
  /** Part of the private order link /o/<id>-<token> (FR-24). */
  id: string
  token: string
  template: string
  product: ProductKey
  rsvpPlus: boolean
  slug: string | null
  name: string
  /** National format without the +63, e.g. "9171234567". */
  mobile: string
  email: string
  total: number
  /** The price list on the day of the order. */
  prices?: Prices
  createdAt: string
  /** FR-26…FR-29: the order's payment state. */
  status?: OrderStatus
  /** When the customer tapped "I've paid" (awaiting verification). */
  paidTapAt?: string
  /** Set by the partner when she rejects a payment (FR-29). */
  reject?: { reason: string; received?: number }
  /** When the files were delivered (starts the 48 h free-fix window, FR-34). */
  deliveredAt?: string
  /** Free fixes used so far (2 within 48 h, then ₱49 each). */
  fixesUsed?: number
  /** Real orders only: when it expires if nothing happens, and where the site runs. */
  expiresAt?: string | null
  origin?: string
  /** A ₱49 re-render or an upgrade: a small order of its own that belongs to an earlier one. */
  extra?: { kind: ExtraKind; code: string; link: string }
  /** The finished files, ready to download. */
  files?: { kind: FileKind; bytes: number }[]
  /** Files being made right now, and which of them are done. */
  making?: FileKind[]
  /** New files are being made for an order that already had some. */
  remaking?: boolean
  /** It takes longer than it should: we tell them, and the partner sees it too. */
  late?: boolean
  /** Can guests open the invitation? (Section 5; the sample always says yes.) */
  published?: boolean
  /** A re-render or upgrade that isn't paid yet. */
  open?: { kind: ExtraKind; link: string; status: OrderStatus; total: number }
  photosGone?: boolean
}

export type ExtraKind = 'rerender' | 'upgrade'
export type FileKind = 'feed' | 'story' | 'reel' | 'print'

/** Which files an order gets. The small ones come first: they are ready in seconds, the reel takes a minute or two. */
export const fileKinds = (p: ProductKey): FileKind[] => (p === 'complete' ? ['feed', 'story', 'print', 'reel'] : p === 'image' ? ['feed', 'story'] : p === 'reel' ? ['reel'] : [])

/** What was ordered, in words: "complete set + RSVP Plus", "new files for INV-AB12". */
export const orderWhat = (o: Pick<Order, 'product' | 'rsvpPlus' | 'extra'>) =>
  o.extra?.kind === 'rerender' ? `new files for ${o.extra.code}` : o.extra ? `upgrade to the complete set for ${o.extra.code}` : productName[o.product] + (o.rsvpPlus && hasLiveInvitation(o.product) ? ' + RSVP Plus' : '')

/** An order from the server with the invitation it was made with. */
export type RealOrder = {
  order: Order
  draft: Draft
  /** The design as it was on the day of the order. */
  template: Template
}

export type OrderStatus = 'awaiting-payment' | 'awaiting-verification' | 'rejected' | 'expired' | 'rendering' | 'delivered' | 'refunded'

export function orderTotal(prices: Prices, product: ProductKey, rsvpPlus: boolean) {
  return prices[product] + (rsvpPlus && hasLiveInvitation(product) ? prices.rsvpPlus : 0)
}

/** The prototype's order code (the spec's sample). The backend will issue real ones. */
export const sampleOrderCode = 'INV-7K3Q'

export const orderKey = (code: string) => `starlit:order:${code}`

export function saveOrder(order: Order) {
  try {
    localStorage.setItem(orderKey(order.code), JSON.stringify(order))
  } catch {}
}

export function loadOrder(code: string): Order | null {
  try {
    const raw = localStorage.getItem(orderKey(code))
    return raw ? (JSON.parse(raw) as Order) : null
  } catch {
    return null
  }
}

/** What the complete set still costs after buying one piece: at the prices the order was made with, so a later price change never surprises a customer. */
export const upgradePrice = (o: Pick<Order, 'product' | 'prices'>, now: Prices) => upgradeDifference(o.prices ?? now, o.product)

/* ─── the invitation link (FR-23) ──────────────────────────────────────── */

// Links already in use (the two sample invitations + a few pretend orders), for the mock check.
export const takenSlugs = ['bea-debut-2027', 'kat-jomar-2027', 'baby-eli-binyag-2027', 'lucas-birthday-2027', 'reyes-christmas-2026']

export type SlugState =
  | { kind: 'checking' }
  | { kind: 'available' }
  | { kind: 'taken'; suggestion: string }
  | { kind: 'reserved' }
  | { kind: 'invalid'; reason: string }

/** Lowercase letters, numbers and single dashes: "Bea's  Debut!" → "beas-debut". */
export function slugify(text: string) {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-')
}

const occasionWord: Record<Occasion, string> = {
  debut: 'debut',
  wedding: '',
  christening: 'binyag',
  birthday: 'birthday',
  parties: '',
}

/** "Bea Santos" + debut + 2027 → "bea-debut-2027"; "Kat & Jomar" → "kat-jomar-2027". */
export function suggestSlug(t: Template, name: string, date: string) {
  const year = (date || t.sample.fields.date).slice(0, 4)
  const clean = name.replace(/^\s*the\s+/i, '')
  let base: string
  if (t.occasion === 'wedding') base = clean.split('&').map((p) => slugify(p.trim().split(' ')[0])).filter(Boolean).join('-')
  else if (t.occasion === 'parties') base = slugify(clean).split('-').filter((w) => w !== 'party').slice(0, 2).join('-')
  else base = [slugify(clean.split(' ').slice(0, clean.toLowerCase().startsWith('baby ') ? 2 : 1).join(' ')), occasionWord[t.occasion]].filter(Boolean).join('-')
  return [base || 'our-celebration', year].join('-')
}

/** A short random suffix, so a taken (or easy to guess) link stays readable: "-k3". */
export function withSuffix(slug: string, seed = Math.random()) {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789'
  const a = chars[Math.floor(seed * chars.length) % chars.length]
  const b = chars[Math.floor(seed * 997) % chars.length]
  return `${slug}-${a}${b}`
}

type Checked = Exclude<SlugState, { kind: 'checking' }>

/** Why a link can't be used at all, whoever asks. */
export function slugProblem(slug: string): Extract<Checked, { kind: 'invalid' | 'reserved' }> | null {
  if (slug.length < 3) return { kind: 'invalid', reason: 'at least 3 letters or numbers' }
  if (slug.length > 40) return { kind: 'invalid', reason: '40 characters at most' }
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return { kind: 'invalid', reason: 'letters, numbers and dashes only' }
  if (isReservedSlug(slug)) return { kind: 'reserved' }
  return null
}

/** The check without a database (the real one asks the server). */
export function checkSlug(slug: string): Checked {
  const problem = slugProblem(slug)
  if (problem) return problem
  if (takenSlugs.includes(slug)) return { kind: 'taken', suggestion: withSuffix(slug, 0.31) }
  return { kind: 'available' }
}

/* ─── contact details (FR-22) ──────────────────────────────────────────── */

/** "0917 123 4567", "+63 917…" or "917…" → "9171234567" (empty if it isn't a PH mobile). */
export function normalizeMobile(input: string) {
  let d = input.replace(/\D/g, '')
  if (d.startsWith('63')) d = d.slice(2)
  if (d.startsWith('0')) d = d.slice(1)
  return d
}

export const isValidMobile = (digits: string) => /^9\d{9}$/.test(digits)

/** "9171234567" → "917 123 4567" (as the customer types). */
export function formatMobile(digits: string) {
  const d = digits.slice(0, 10)
  return [d.slice(0, 3), d.slice(3, 6), d.slice(6)].filter(Boolean).join(' ')
}

export const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())

/* ─── links, messages and hours (B5/B6) ───────────────────────────────── */

export const siteHost = 'starlitinvites.com'

/** The private order link (FR-24, FR-36): /o/<id>-<token>. */
export const orderPath = (o: Pick<Order, 'id' | 'token'>) => `/o/${o.id}-${o.token}`
export const orderUrl = (o: Pick<Order, 'id' | 'token' | 'origin'>) => `${o.origin ?? `https://${siteHost}`}${orderPath(o)}`

/** The sample order's private link: it opens on any device, for looking around and for our tests. */
export const sampleLink = '7k3q-p9x2mf4t'
/** The pay page: a real order is found by its private link, because a short code could be guessed. */
export const payPath = (o: Pick<Order, 'id' | 'token' | 'code' | 'origin'>) => `/ph/pay/${o.origin ? `${o.id}-${o.token}` : o.code}`

/** The pre-filled Messenger message (FR-26). */
export function paidMessage(o: Order, amount = o.total) {
  return [
    'Hi Starlit Invites! I’ve paid for my order.',
    `Order code: ${o.code}`,
    `Name: ${o.name}`,
    `Order: ${orderWhat(o)}`,
    `Amount: ₱${amount}`,
    `Order link: ${orderUrl(o)}`,
    'Attaching my GCash screenshot.',
  ].join('\n')
}

/** Payments are confirmed by hand, 8am–10pm Philippine time (FR-27). */
export const confirmHours = { from: 8, to: 22 } as const

export function phHour(now = new Date()) {
  return (now.getUTCHours() + 8) % 24
}

export const isWithinHours = (now = new Date()) => {
  const h = phHour(now)
  return h >= confirmHours.from && h < confirmHours.to
}

/** Orders without an "I've paid" tap expire after 24 hours (FR-28). */
export const expiryHours = 24
export const freeFixHours = 48
export const freeFixes = 2

type Dated = Pick<Order, 'status' | 'createdAt' | 'expiresAt'>

/** When an unpaid order stops being held. */
export const heldUntil = (o: Dated) => (o.expiresAt ? new Date(o.expiresAt).getTime() : new Date(o.createdAt).getTime() + expiryHours * 36e5)

/** FR-28: unpaid for more than 24 hours. Tapping "I've paid" stops the clock. */
export function isExpired(o: Dated, now: number = Date.now()) {
  if (o.status === 'expired') return true
  return o.status === 'awaiting-payment' && now > heldUntil(o)
}

/** FR-34: two free fixes within 48 hours of delivery; after either runs out, a re-render is paid. */
export function freeFixStatus(o: Pick<Order, 'deliveredAt' | 'fixesUsed'>, now: number = Date.now()) {
  const delivered = o.deliveredAt ? new Date(o.deliveredAt).getTime() : now
  const msLeft = Math.max(0, delivered + freeFixHours * 36e5 - now)
  const left = Math.max(0, freeFixes - (o.fixesUsed ?? 0))
  return { msLeft, left, free: msLeft > 0 && left > 0 }
}

/** FR-29: what is still to pay after a short payment (null when we don't know what arrived). */
export function stillToPay(o: Pick<Order, 'total' | 'reject'>) {
  return o.reject?.received == null ? null : Math.max(0, o.total - o.reject.received)
}

/** FR-31: files and links show only once the order is paid. Anything unknown counts as unpaid. */
export function orderView(o: Pick<Order, 'status'>): 'rendering' | 'delivered' | 'unpaid' {
  return o.status === 'rendering' || o.status === 'delivered' ? o.status : 'unpaid'
}

/** A sample order, so the pay and order pages also open on a device that didn't check out. */
export function sampleOrder(prices: Prices = launchPrices): Order {
  return {
    code: sampleOrderCode,
    id: '7k3q',
    token: 'p9x2mf4t',
    template: 'capiz-at-dusk',
    product: 'complete',
    rsvpPlus: false,
    slug: 'bea-santos-debut-2027',
    name: 'Grace Santos',
    mobile: '9171234567',
    email: '',
    total: prices.complete,
    createdAt: new Date().toISOString(),
    status: 'awaiting-payment',
  }
}

/** Finds a saved order by its private link part "<id>-<token>". */
export function findOrderByLink(idToken: string): Order | null {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (!key?.startsWith('starlit:order:')) continue
      const o = JSON.parse(localStorage.getItem(key) || 'null') as Order | null
      if (o && `${o.id}-${o.token}` === idToken) return o
    }
  } catch {}
  return null
}

/** An order's state, as the partner reads it. */
export const stateWords: Record<string, string> = {
  pending_payment: 'not paid yet', awaiting_verification: 'says it’s paid', rejected: 'waiting for the customer', expired: 'expired', paid: 'paid', rendering: 'making files',
  render_failed: 'files failed', delivered: 'delivered', refunded: 'refunded',
}
