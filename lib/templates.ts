// Templates and drafts (mock data). A template says which fields, photo frames, palettes,
// music and lists the editor shows (FR-08: the form is generated from the template's slots and
// its category's field groups). A draft is what the customer has typed, saved on the device.
// Later both come from Payload (docs/plan.md §5: Template / TemplateVersion / FieldGroup).

import type { InvitationConfig, InvitationTheme, PhotoShape } from '@/lib/invitations'

export type EditorStep = 'details' | 'photos' | 'look' | 'music' | 'extras'

export const editorSteps: { id: EditorStep; label: string }[] = [
  { id: 'details', label: 'details' },
  { id: 'photos', label: 'photos' },
  { id: 'look', label: 'look' },
  { id: 'music', label: 'music' },
  { id: 'extras', label: 'extras' },
]

export type FieldKey = 'name' | 'line' | 'date' | 'time' | 'venue' | 'mapLink' | 'message' | 'rsvpBy' | 'dressCode'

export type FieldDef = {
  key: FieldKey
  label: string
  type: 'text' | 'longtext' | 'date' | 'time' | 'url'
  /** Character limit, so text never overflows the design (FR-13). */
  max?: number
  required: boolean
  placeholder?: string
  help?: string
}

export type FrameDef = { id: string; label: string; shape: PhotoShape | 'rect'; required: boolean }

export type Palette = { id: string; name: string; swatches: [string, string, string]; theme: InvitationTheme }

export type Track = { id: string; name: string; mood: string }

export type ListKey = 'roses' | 'candles' | 'treasures'
export type ListDef = { key: ListKey; label: string; hint: string; max: number }

export type Template = {
  slug: string
  name: string
  occasion: 'debut' | 'christening' | 'birthday' | 'wedding' | 'parties'
  mood: string
  opener: InvitationConfig['web']['opener']
  fields: FieldDef[]
  frames: FrameDef[]
  palettes: Palette[]
  tracks: Track[]
  lists: ListDef[]
  /** What a fresh draft starts with: sample text and sample photos, clearly marked. */
  sample: Pick<Draft, 'fields' | 'palette' | 'music' | 'dressColors'> & { lists: Record<ListKey, string[]>; photos: Record<string, string> }
}

export type DraftPhoto = {
  src: string
  /** A template sample, not the customer's own photo (FR-15 asks for a real one in required frames). */
  sample: boolean
  /** 1 = cover the frame; up to 3. */
  zoom: number
  /** Pan in % of the frame, -50…50. */
  x: number
  y: number
}

/** One of the program lists (18 roses…): the host can switch it off, rename it, and leave names out. */
export type DraftList = { on: boolean; label: string; hint: string; names: string[] }

export type DressColor = { label: string; color: string }

export type Draft = {
  template: string
  fields: Record<FieldKey, string>
  palette: string
  music: string | null
  /** The whole "eighteens" section on or off. */
  listsOn: boolean
  lists: Record<ListKey, DraftList>
  /** Dress code colours, chosen freely by the host (not tied to the design's palette). Empty = any colour. */
  dressColors: DressColor[]
  photos: Record<string, DraftPhoto | null>
  updatedAt: number
}

/** Named colours for the dress code picker; hosts can also add any colour of their own. */
export const dressColorLibrary: DressColor[] = [
  { label: 'blush', color: '#e9b7bd' },
  { label: 'dusty rose', color: '#c98a93' },
  { label: 'red', color: '#b3262e' },
  { label: 'terracotta', color: '#c0583f' },
  { label: 'peach', color: '#f2b48f' },
  { label: 'champagne', color: '#ecd9b6' },
  { label: 'gold', color: '#c5944f' },
  { label: 'ivory', color: '#f7f1e3' },
  { label: 'white', color: '#ffffff' },
  { label: 'sage', color: '#a3b59a' },
  { label: 'emerald', color: '#2f6b4f' },
  { label: 'sky blue', color: '#9cc3e4' },
  { label: 'navy', color: '#1f2a4d' },
  { label: 'lavender', color: '#b9a7d6' },
  { label: 'lilac', color: '#d8c6e8' },
  { label: 'silver', color: '#c4c7cc' },
  { label: 'grey', color: '#7d7f86' },
  { label: 'black', color: '#1d1b1b' },
  { label: 'brown', color: '#7a5236' },
  { label: 'mustard', color: '#d4a62a' },
]

/* ─── palettes ─────────────────────────────────────────────────────────── */

const foil = 'oklch(0.7 0.105 74)'

const palettes: Palette[] = [
  {
    id: 'midnight-foil',
    name: 'midnight & foil',
    swatches: ['oklch(0.27 0.05 265)', foil, 'oklch(0.965 0.012 85)'],
    theme: {
      paper: 'oklch(0.965 0.012 85)',
      ink: 'oklch(0.27 0.05 265)',
      primary: 'oklch(0.42 0.09 265)',
      foil,
      kraft: 'oklch(0.92 0.02 255)',
      card: 'oklch(0.985 0.006 85)',
      muted: 'oklch(0.93 0.015 255)',
      mutedForeground: 'oklch(0.45 0.04 265)',
      border: 'oklch(0.86 0.02 255)',
      envelope: 'oklch(0.3 0.06 265)',
      envelopeDeep: 'oklch(0.24 0.05 265)',
    },
  },
  {
    id: 'blush-gold',
    name: 'blush & gold',
    swatches: ['oklch(0.8 0.07 12)', foil, 'oklch(0.968 0.014 25)'],
    theme: {
      paper: 'oklch(0.968 0.014 25)',
      ink: 'oklch(0.27 0.035 10)',
      primary: 'oklch(0.56 0.13 12)',
      foil,
      kraft: 'oklch(0.915 0.035 18)',
      card: 'oklch(0.985 0.008 30)',
      muted: 'oklch(0.93 0.025 20)',
      mutedForeground: 'oklch(0.46 0.04 15)',
      border: 'oklch(0.86 0.035 20)',
      envelope: 'oklch(0.55 0.1 12)',
      envelopeDeep: 'oklch(0.45 0.09 12)',
    },
  },
  {
    id: 'sage-cream',
    name: 'sage & cream',
    swatches: ['oklch(0.65 0.05 150)', 'oklch(0.9 0.03 95)', 'oklch(0.966 0.013 100)'],
    theme: {
      paper: 'oklch(0.966 0.013 100)',
      ink: 'oklch(0.29 0.035 165)',
      primary: 'oklch(0.47 0.07 160)',
      foil,
      kraft: 'oklch(0.92 0.025 110)',
      card: 'oklch(0.985 0.008 95)',
      muted: 'oklch(0.93 0.02 110)',
      mutedForeground: 'oklch(0.45 0.03 150)',
      border: 'oklch(0.86 0.025 110)',
      envelope: 'oklch(0.34 0.045 162)',
      envelopeDeep: 'oklch(0.27 0.04 162)',
    },
  },
  {
    id: 'lavender-pearl',
    name: 'lavender & pearl',
    swatches: ['oklch(0.68 0.07 300)', 'oklch(0.92 0.02 300)', 'oklch(0.97 0.01 300)'],
    theme: {
      paper: 'oklch(0.97 0.01 300)',
      ink: 'oklch(0.29 0.045 300)',
      primary: 'oklch(0.5 0.1 300)',
      foil,
      kraft: 'oklch(0.92 0.025 300)',
      card: 'oklch(0.985 0.006 300)',
      muted: 'oklch(0.93 0.02 300)',
      mutedForeground: 'oklch(0.46 0.04 300)',
      border: 'oklch(0.86 0.025 300)',
      envelope: 'oklch(0.42 0.08 300)',
      envelopeDeep: 'oklch(0.34 0.07 300)',
    },
  },
]

/* ─── the sample template ──────────────────────────────────────────────── */

const capizAtDusk: Template = {
  slug: 'capiz-at-dusk',
  name: 'Capiz at Dusk',
  occasion: 'debut',
  mood: 'capiz doors · midnight & foil',
  opener: 'doors',
  fields: [
    { key: 'name', label: 'celebrant’s name', type: 'text', max: 24, required: true, placeholder: 'e.g. Bea Santos' },
    { key: 'line', label: 'the line under the name', type: 'text', max: 28, required: true, placeholder: 'is turning eighteen' },
    { key: 'date', label: 'date', type: 'date', required: true, help: 'a date in the future' },
    { key: 'time', label: 'start time', type: 'time', required: true },
    { key: 'venue', label: 'venue', type: 'text', max: 40, required: true, placeholder: 'e.g. The Manila Hotel' },
    { key: 'mapLink', label: 'map link (optional)', type: 'url', required: false, placeholder: 'paste a Google Maps link', help: 'we’ll make one from the venue if you skip this' },
    { key: 'message', label: 'a short message', type: 'longtext', max: 180, required: false, placeholder: 'a note from the family' },
    { key: 'rsvpBy', label: 'RSVP deadline', type: 'date', required: true, help: 'on or before the party' },
    { key: 'dressCode', label: 'dress code', type: 'text', max: 24, required: false, placeholder: 'e.g. midnight & gold' },
  ],
  frames: [
    { id: 'hero', label: 'main photo', shape: 'arch', required: true },
    { id: 'g1', label: 'photo 2', shape: 'circle', required: false },
    { id: 'g2', label: 'photo 3', shape: 'capiz', required: false },
    { id: 'g3', label: 'photo 4', shape: 'arch', required: false },
    { id: 'g4', label: 'photo 5', shape: 'capiz', required: false },
  ],
  palettes,
  tracks: [
    { id: 'waltz', name: 'music-box waltz', mood: 'sweet · for the grand entrance' },
    { id: 'strings', name: 'strings at dusk', mood: 'slow · elegant' },
    { id: 'kundiman', name: 'kundiman piano', mood: 'tender · a little nostalgic' },
    { id: 'harana', name: 'harana guitar', mood: 'warm · like a serenade' },
  ],
  lists: [
    { key: 'roses', label: '18 roses', hint: 'the men who dance with her', max: 18 },
    { key: 'candles', label: '18 candles', hint: 'the women who light her wishes', max: 18 },
    { key: 'treasures', label: '18 treasures', hint: 'friends who bring a gift and a story', max: 18 },
  ],
  sample: {
    fields: {
      name: 'Bea Santos',
      line: 'is turning eighteen',
      date: '2027-02-14',
      time: '17:00',
      venue: 'The Manila Hotel',
      mapLink: '',
      message: 'Eighteen years of Bea. Come dance with us under the capiz lights, and bring your loudest cheer.',
      rsvpBy: '2027-01-31',
      dressCode: 'midnight & gold',
    },
    lists: {
      roses: ['Rommel Santos (Papa)', 'Lolo Ramon', 'Tito Jun', 'Ninong Carlo', 'Kuya Migs', 'Enzo'],
      candles: ['Grace Santos (Mama)', 'Lola Cora', 'Tita Liza', 'Ninang Pia', 'Ate Steph', 'Chloe'],
      treasures: ['Andrea', 'Carmela', 'Denise', 'Erika', 'Faye', 'Gwen'],
    },
    palette: 'midnight-foil',
    music: 'waltz',
    dressColors: [
      { label: 'navy', color: '#1f2a4d' },
      { label: 'gold', color: '#c5944f' },
      { label: 'ivory', color: '#f7f1e3' },
    ],
    photos: {
      hero: '/images/invite/bea-hero.webp',
      g1: '/images/invite/bea-dance.webp',
      g2: '/images/invite/roses-sampaguita.webp',
    },
  },
}

export const templates: Record<string, Template> = { [capizAtDusk.slug]: capizAtDusk }

export function getTemplate(slug: string): Template | undefined {
  return templates[slug.toLowerCase()]
}

/* ─── drafts ───────────────────────────────────────────────────────────── */

export const draftKey = (slug: string) => `starlit:draft:${slug}`

export function newDraft(t: Template): Draft {
  const photos: Draft['photos'] = {}
  for (const f of t.frames) {
    const src = t.sample.photos[f.id]
    photos[f.id] = src ? { src, sample: true, zoom: 1, x: 0, y: 0 } : null
  }
  return {
    template: t.slug,
    fields: { ...t.sample.fields },
    palette: t.sample.palette,
    music: t.sample.music,
    listsOn: true,
    lists: Object.fromEntries(
      t.lists.map((l) => [l.key, { on: true, label: l.label, hint: l.hint, names: [...(t.sample.lists[l.key] ?? [])] }]),
    ) as Record<ListKey, DraftList>,
    dressColors: [...t.sample.dressColors],
    photos,
    updatedAt: Date.now(),
  }
}

/** Bring a saved or linked draft up to today's shape (older drafts kept lists as plain name arrays). */
export function normalizeDraft(t: Template, raw: Partial<Draft> & { lists?: Record<string, unknown> }): Draft {
  const base = newDraft(t)
  const lists = { ...base.lists }
  for (const l of t.lists) {
    const v = raw.lists?.[l.key] as DraftList | string[] | undefined
    if (Array.isArray(v)) lists[l.key] = { ...base.lists[l.key], names: v }
    else if (v && typeof v === 'object') lists[l.key] = { ...base.lists[l.key], ...v }
  }
  return {
    ...base,
    ...raw,
    fields: { ...base.fields, ...(raw.fields ?? {}) },
    photos: { ...base.photos, ...(raw.photos ?? {}) },
    lists,
    listsOn: raw.listsOn ?? true,
    dressColors: Array.isArray(raw.dressColors) ? raw.dressColors : base.dressColors,
    template: t.slug,
  } as Draft
}

export type DraftError = { step: EditorStep; key: string; message: string }

const todayIso = () => new Date().toISOString().slice(0, 10)

/** FR-15: required fields, a future date, a real photo in each required frame. */
export function validateDraft(t: Template, d: Draft): DraftError[] {
  const errors: DraftError[] = []
  for (const f of t.fields) {
    const v = (d.fields[f.key] ?? '').trim()
    if (f.required && !v) errors.push({ step: 'details', key: f.key, message: `Add the ${f.label}.` })
    else if (f.max && v.length > f.max) errors.push({ step: 'details', key: f.key, message: `Keep it to ${f.max} characters.` })
  }
  if (d.fields.date && d.fields.date <= todayIso()) errors.push({ step: 'details', key: 'date', message: 'Pick a date in the future.' })
  if (d.fields.rsvpBy && d.fields.date && d.fields.rsvpBy > d.fields.date)
    errors.push({ step: 'details', key: 'rsvpBy', message: 'The RSVP deadline should be on or before the party.' })
  for (const f of t.frames) {
    const p = d.photos[f.id]
    if (f.required && (!p || p.sample)) errors.push({ step: 'photos', key: `photo:${f.id}`, message: `Add your own ${f.label}.` })
  }
  return errors
}

/** "copy draft link" (FR-14): the text, look and lists travel in the link; photos stay on the device. */
export function encodeDraft(d: Draft) {
  const { photos: _photos, ...rest } = d
  const json = JSON.stringify(rest)
  return btoa(unescape(encodeURIComponent(json))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function decodeDraft(t: Template, code: string): Draft | null {
  try {
    const b64 = code.replace(/-/g, '+').replace(/_/g, '/')
    const json = decodeURIComponent(escape(atob(b64)))
    const data = JSON.parse(json) as Omit<Draft, 'photos'>
    if (data.template !== t.slug) return null
    return { ...normalizeDraft(t, data), photos: newDraft(t).photos, updatedAt: Date.now() }
  } catch {
    return null
  }
}

/* ─── draft → Live Invitation (for the full preview) ───────────────────── */

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']
const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']

export function dateLabel(iso: string) {
  if (!iso) return 'date to follow'
  const [y, m, d] = iso.split('-').map(Number)
  const day = DAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]
  return `${day} · ${d} ${MONTHS[m - 1]} ${y}`
}

export function timeLabel(hhmm: string) {
  if (!hhmm) return ''
  const [h, m] = hhmm.split(':').map(Number)
  const suffix = h >= 12 ? 'pm' : 'am'
  const h12 = h % 12 === 0 ? 12 : h % 12
  return `${h12}:${String(m).padStart(2, '0')}${suffix}`
}

export function paletteOf(t: Template, d: Draft) {
  return t.palettes.find((p) => p.id === d.palette) ?? t.palettes[0]
}

export function draftToInvitation(t: Template, d: Draft): InvitationConfig {
  const name = d.fields.name.trim() || 'Your Name'
  const first = name.split(' ')[0]
  const date = d.fields.date || '2027-02-14'
  const time = d.fields.time || '17:00'
  const start = `${date}T${time}:00+08:00`
  const endHour = Math.min(23, Number(time.split(':')[0]) + 6)
  const photo = (id: string) => d.photos[id]?.src
  // Sample photos only show the design while editing; they are never put on a real invitation.
  const gallery = t.frames
    .filter((f) => f.id !== 'hero' && photo(f.id) && !d.photos[f.id]?.sample)
    .map((f) => ({ src: photo(f.id)!, alt: `${first}’s photo`, shape: (f.shape === 'rect' ? 'arch' : f.shape) as PhotoShape }))
  const theme = paletteOf(t, d).theme

  return {
    slug: `${t.slug}-preview`,
    template: t.name,
    theme,
    occasion: 'debut',
    celebrant: {
      name,
      firstName: first,
      initial: first.charAt(0).toUpperCase(),
      line: d.fields.line || 'is turning eighteen',
      pastLine: 'turned eighteen',
      title: `${first}’s debut`,
      cardLine: 'at eighteen',
    },
    event: {
      start,
      end: `${date}T${String(endHour).padStart(2, '0')}:00:00+08:00`,
      dateLabel: dateLabel(date),
      timeLabel: timeLabel(time),
      venue: { name: d.fields.venue || 'venue to follow', address: '', mapsQuery: d.fields.venue || 'Manila' },
    },
    rsvp: { deadline: `${d.fields.rsvpBy || date}T23:59:00+08:00`, deadlineLabel: dateLabel(d.fields.rsvpBy || date).split(' · ')[1], maxPartySize: 4, hostContact: 'the family' },
    password: { enabled: false, value: '' },
    web: {
      opener: t.opener,
      reveal: 'scratch',
      particles: 'stars',
      music: { enabled: d.music !== null, src: null, title: d.music ?? '' },
      sections: [
        { type: 'hero', order: 1, visible: true },
        { type: 'reveal', order: 2, visible: true },
        { type: 'message', order: 3, visible: Boolean(d.fields.message.trim()) },
        { type: 'calendar', order: 4, visible: true },
        { type: 'gallery', order: 5, visible: gallery.length > 0 },
        { type: 'debutLists', order: 6, visible: d.listsOn && t.lists.some((l) => d.lists[l.key].on) },
        { type: 'venue', order: 7, visible: true },
        { type: 'dressCode', order: 8, visible: Boolean(d.fields.dressCode.trim() || d.dressColors.length) },
        { type: 'rsvp', order: 9, visible: true },
        { type: 'closing', order: 10, visible: true },
      ],
    },
    photos: {
      hero: { src: photo('hero') ?? '/images/invite/bea-hero.webp', alt: `${first}’s main photo` },
      backdrop: '/images/invite/bea-backdrop.webp',
      gallery,
    },
    content: {
      message: { text: d.fields.message, from: 'the family' },
      galleryEyebrow: 'eighteen years in pictures',
      lists: t.lists
        .filter((l) => d.lists[l.key].on)
        .map((l) => ({ key: l.key, label: d.lists[l.key].label || l.label, intro: d.lists[l.key].hint, names: d.lists[l.key].names.filter(Boolean) })),
      schedule: [],
      dressCode: { name: d.fields.dressCode || 'any colour you love', swatches: d.dressColors, dos: [], donts: [] },
      gifts: '',
      faq: [],
      closing: 'see you there!',
      afterEvent: { text: '', from: '' },
    },
  }
}
