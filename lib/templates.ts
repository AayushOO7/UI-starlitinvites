// Templates and drafts (mock data). A template says which fields, photo frames, palettes,
// music and lists the editor shows (FR-08: the form is generated from the template's slots and
// its category's field groups). A draft is what the customer has typed, saved on the device.
// Later both come from Payload (docs/plan.md §5: Template / TemplateVersion / FieldGroup).
//
// Founder, 2026-12-01: every template belongs to ONE occasion (no "debuts & weddings" cards),
// with its own wording and lists, and comes with its own animated artwork (components/art.tsx)
// instead of stock photos. Customers keep the art or swap in their photos, frame by frame.

import type { ArtKind } from '@/components/art'
import { addDays, dateLabel, pageToday, phToday, sampleShift, YEAR } from '@/lib/dates'
import { eventWords, minutesOf, parentLabels, programMax, noteMax, noteTopics, type Note, type ProgramItem } from '@/lib/event'
import { occasionWords, type InvitationConfig, type InvitationTheme, type Look, type PhotoShape } from '@/lib/invitations'

export type Occasion = 'debut' | 'wedding' | 'christening' | 'birthday' | 'parties'

export type EditorStep = 'details' | 'photos' | 'look' | 'music' | 'extras'

export const editorSteps: { id: EditorStep; label: string }[] = [
  { id: 'details', label: 'details' },
  { id: 'photos', label: 'photos' },
  { id: 'look', label: 'look' },
  { id: 'music', label: 'music' },
  { id: 'extras', label: 'extras' },
]

/** Every design has every step: extras holds the program and the good-to-know notes, plus the lists of designs that have them. */
/** An image has no music and no guest page; a reel has no guest page. Only matters when fixing an order. */
export const stepsFor = (_t: Template, only?: string) => editorSteps.filter((s) => !(only === 'image' && s.id === 'music') && !((only === 'image' || only === 'reel') && s.id === 'extras'))

export type FieldKey =
  | 'name' | 'line' | 'hosts' | 'hosts2' | 'date' | 'time' | 'endTime' | 'venue' | 'mapLink'
  | 'secondName' | 'secondTime' | 'secondVenue' | 'secondMap'
  | 'message' | 'rsvpBy' | 'dressCode'

export type FieldDef = {
  key: FieldKey
  label: string
  type: 'text' | 'longtext' | 'date' | 'time' | 'url'
  /** Character limit, so text never overflows the design (FR-13). */
  max?: number
  required: boolean
  placeholder?: string
  help?: string
  /** Part of the second stop: shown and checked only when the host switched it on. */
  second?: boolean
}

export type FrameDef = { id: string; label: string; shape: PhotoShape | 'rect'; required: boolean }

export type Palette = { id: string; name: string; swatches: [string, string, string]; theme: InvitationTheme }

export type Track = { id: string; name: string; mood: string }

export type StyleTag = 'elegant' | 'modern' | 'floral' | 'playful' | 'foil'
export const styleTags: StyleTag[] = ['elegant', 'modern', 'floral', 'playful', 'foil']

export type ListKey = string
export type ListDef = { key: ListKey; label: string; hint: string; max: number }

export type Template = {
  slug: string
  name: string
  occasion: Occasion
  /** The kind of celebration within the occasion, shown on the card (e.g. "Christmas party"). */
  kind: string
  mood: string
  description: string
  opener: InvitationConfig['web']['opener']
  reveal: InvitationConfig['web']['reveal']
  particles: InvitationConfig['web']['particles']
  /** Catalog cover artwork. */
  cover: ArtKind
  /** The design's personality: hero framing, name lettering, ornament (see `Look`). */
  look: Look
  /** For the gallery's style filter (FR-04). */
  styles: StyleTag[]
  /** Shows a "new" badge in the gallery. */
  isNew?: boolean
  /** Gold-foil details: a "foil finish" badge. */
  foil?: boolean
  /** A finished example invitation to show, if there is one. */
  example?: string
  featured?: boolean
  wording: {
    /** e.g. "{first}’s debut", "{name}", "{first}’s binyag". */
    title: string
    /** Small line on the opener card, e.g. "at eighteen". */
    cardLine: string
    /** The line under the name once the party is over. */
    pastLine: string
    /** Eyebrow on the image and print, e.g. "join us for the debut of". */
    kicker: string
    galleryEyebrow: string
    listsHeading?: { eyebrow: string; title: string }
  }
  fields: FieldDef[]
  frames: FrameDef[]
  /** The artwork each frame starts with (kept unless the customer adds a photo). */
  art: Record<string, ArtKind>
  palettes: Palette[]
  tracks: Track[]
  lists: ListDef[]
  /** The design belongs to a season: its sample date moves a year at a time, so Christmas stays in December. */
  seasonal?: boolean
  /** What a fresh draft starts with (sample text the customer overwrites). Its dates move forward by themselves. */
  sample: Pick<Draft, 'fields' | 'palette' | 'music' | 'dressColors'> & { lists: Record<ListKey, string[]>; secondOn: boolean }
}

export type DraftPhoto = {
  /** The customer's photo (a data URL). Empty when the frame shows the template's artwork. */
  src: string
  /** The template's artwork for this frame (kept by default; no photo needed). */
  art?: ArtKind
  /** Old drafts only: a stock sample photo (upgraded to artwork on load). */
  sample?: boolean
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
  /** The whole lists section on or off. */
  listsOn: boolean
  lists: Record<ListKey, DraftList>
  /** Dress code colours, chosen freely by the host (not tied to the design's palette). Empty = any colour. */
  dressColors: DressColor[]
  photos: Record<string, DraftPhoto | null>
  /** A second stop (the reception, the lunch) with its own time, place and map: the `second…` fields. */
  secondOn: boolean
  /** The program. Empty = no program on the invitation. */
  schedule: ProgramItem[]
  /** Short "good to know" notes, in the order the host added them. */
  notes: Note[]
  /** Grown-ups only: the reply doesn't ask about kids. */
  adultsOnly: boolean
  /** Our sample words the host looked at and chose to keep (see lib/samples.ts). */
  kept: string[]
  /** The sample dates this draft began with; the samples themselves move on over time. */
  started: { date: string; rsvpBy: string }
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

export const paletteLibrary: Palette[] = [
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
  {
    id: 'ivory-gold',
    name: 'ivory & gold',
    swatches: ['oklch(0.95 0.02 85)', foil, 'oklch(0.3 0.03 60)'],
    theme: {
      paper: 'oklch(0.972 0.012 85)',
      ink: 'oklch(0.3 0.03 60)',
      primary: 'oklch(0.55 0.09 70)',
      foil,
      kraft: 'oklch(0.925 0.03 82)',
      card: 'oklch(0.988 0.006 85)',
      muted: 'oklch(0.935 0.02 82)',
      mutedForeground: 'oklch(0.47 0.035 65)',
      border: 'oklch(0.87 0.03 80)',
      envelope: 'oklch(0.86 0.04 80)',
      envelopeDeep: 'oklch(0.78 0.055 75)',
    },
  },
  {
    id: 'sky-pearl',
    name: 'sky & pearl',
    swatches: ['oklch(0.78 0.06 240)', 'oklch(0.94 0.015 240)', foil],
    theme: {
      paper: 'oklch(0.972 0.01 240)',
      ink: 'oklch(0.3 0.05 250)',
      primary: 'oklch(0.52 0.09 245)',
      foil,
      kraft: 'oklch(0.925 0.025 235)',
      card: 'oklch(0.988 0.005 240)',
      muted: 'oklch(0.935 0.018 240)',
      mutedForeground: 'oklch(0.46 0.04 245)',
      border: 'oklch(0.87 0.025 240)',
      envelope: 'oklch(0.62 0.08 245)',
      envelopeDeep: 'oklch(0.5 0.08 248)',
    },
  },
  {
    id: 'sunshine',
    name: 'sunshine & fiesta',
    swatches: ['oklch(0.8 0.13 85)', 'oklch(0.6 0.15 35)', 'oklch(0.6 0.1 150)'],
    theme: {
      paper: 'oklch(0.97 0.025 90)',
      ink: 'oklch(0.3 0.04 40)',
      primary: 'oklch(0.58 0.16 35)',
      foil,
      kraft: 'oklch(0.92 0.05 85)',
      card: 'oklch(0.99 0.01 90)',
      muted: 'oklch(0.94 0.03 88)',
      mutedForeground: 'oklch(0.47 0.05 50)',
      border: 'oklch(0.87 0.04 85)',
      envelope: 'oklch(0.7 0.13 70)',
      envelopeDeep: 'oklch(0.6 0.14 50)',
    },
  },
  {
    id: 'noche',
    name: 'noche buena red',
    swatches: ['oklch(0.42 0.13 25)', 'oklch(0.4 0.07 155)', foil],
    theme: {
      paper: 'oklch(0.965 0.015 80)',
      ink: 'oklch(0.27 0.06 25)',
      primary: 'oklch(0.48 0.15 25)',
      foil,
      kraft: 'oklch(0.92 0.025 80)',
      card: 'oklch(0.985 0.008 80)',
      muted: 'oklch(0.93 0.02 75)',
      mutedForeground: 'oklch(0.45 0.05 30)',
      border: 'oklch(0.86 0.03 70)',
      envelope: 'oklch(0.4 0.12 25)',
      envelopeDeep: 'oklch(0.32 0.1 25)',
    },
  },
]

/** Pick palettes from the library by id (the first one is the template's default). */
const pick = (...ids: string[]) => ids.map((id) => paletteLibrary.find((p) => p.id === id)!)


/* ─── shared pieces ────────────────────────────────────────────────────── */

const tracks: Track[] = [
  { id: 'waltz', name: 'music-box waltz', mood: 'sweet · for the grand entrance' },
  { id: 'strings', name: 'strings at dusk', mood: 'slow · elegant' },
  { id: 'kundiman', name: 'kundiman piano', mood: 'tender · a little nostalgic' },
  { id: 'harana', name: 'harana guitar', mood: 'warm · like a serenade' },
]

/** The common fields, with occasion-specific labels and limits. */
function fields(o: { occasion: Occasion; name: string; namePlaceholder: string; nameMax?: number; lineMax?: number; line: string; linePlaceholder: string; dress: string; message: string }): FieldDef[] {
  const w = eventWords[o.occasion]
  const wedding = o.occasion === 'wedding'
  return [
    { key: 'name', label: o.name, type: 'text', max: o.nameMax ?? 32, required: true, placeholder: o.namePlaceholder },
    { key: 'line', label: o.line, type: 'text', max: o.lineMax ?? 32, required: true, placeholder: o.linePlaceholder },
    { key: 'hosts', label: wedding ? 'parents, one side' : o.occasion === 'parties' ? 'who’s hosting (optional)' : 'the parents (optional)', type: 'text', max: 60, required: false, placeholder: wedding ? 'e.g. Rey & Lorna Ramos' : o.occasion === 'parties' ? 'e.g. the Finance team' : 'e.g. Ben & Jen Santos' },
    ...(wedding ? [{ key: 'hosts2', label: 'parents, the other side', type: 'text', max: 60, required: false, placeholder: 'e.g. Dante & Mila Dizon' } as FieldDef] : []),
    { key: 'date', label: 'date', type: 'date', required: true, help: 'a date in the future' },
    { key: 'time', label: 'start time', type: 'time', required: true },
    { key: 'endTime', label: 'end time (optional)', type: 'time', required: false },
    { key: 'venue', label: 'venue', type: 'text', max: 60, required: true, placeholder: 'e.g. The Manila Hotel' },
    { key: 'mapLink', label: 'map link (optional)', type: 'url', required: false, placeholder: 'paste a Google Maps link', help: 'we’ll make one from the venue if you skip this' },
    { key: 'secondName', label: 'what is it?', type: 'text', max: 24, required: true, second: true, placeholder: w.second },
    { key: 'secondTime', label: 'its time', type: 'time', required: true, second: true },
    { key: 'secondVenue', label: 'its venue', type: 'text', max: 60, required: true, second: true, placeholder: 'e.g. Casa Reyes Garden' },
    { key: 'secondMap', label: 'its map link (optional)', type: 'url', required: false, second: true, placeholder: 'paste a Google Maps link' },
    { key: 'message', label: 'a short message', type: 'longtext', max: 180, required: false, placeholder: o.message },
    { key: 'rsvpBy', label: 'RSVP deadline', type: 'date', required: true, help: 'on or before the party' },
    { key: 'dressCode', label: 'dress code', type: 'text', max: 40, required: false, placeholder: o.dress },
  ]
}

/** Photo frames: only the main one is required, and every frame starts with artwork. */
const frames = (shapes: FrameDef['shape'][]): FrameDef[] =>
  shapes.map((shape, i) => ({ id: i === 0 ? 'hero' : `g${i}`, label: i === 0 ? 'main photo' : `photo ${i + 1}`, shape, required: i === 0 }))

const debutLists: ListDef[] = [
  { key: 'roses', label: '18 roses', hint: 'the men who dance with her', max: 18 },
  { key: 'candles', label: '18 candles', hint: 'the women who light her wishes', max: 18 },
  { key: 'treasures', label: '18 treasures', hint: 'friends who bring a gift and a story', max: 18 },
]
const weddingLists: ListDef[] = [
  { key: 'sponsors', label: 'principal sponsors', hint: 'our ninongs and ninangs', max: 24 },
  { key: 'entourage', label: 'entourage', hint: 'best man, maid of honour and friends', max: 24 },
]
const binyagLists: ListDef[] = [
  { key: 'ninongs', label: 'ninongs', hint: 'the godfathers', max: 20 },
  { key: 'ninangs', label: 'ninangs', hint: 'the godmothers', max: 20 },
]

const debutFields = fields({ occasion: 'debut', name: 'celebrant’s name', namePlaceholder: 'e.g. Bea Santos', line: 'the line under the name', linePlaceholder: 'is turning eighteen', dress: 'e.g. midnight & gold', message: 'a note from the family' })

const debutWording = (cardLine = 'at eighteen') => ({
  title: '{first}’s debut',
  cardLine,
  pastLine: 'turned eighteen',
  kicker: 'join us for the debut of',
  galleryEyebrow: 'eighteen years in pictures',
  listsHeading: { eyebrow: 'the eighteens', title: 'the people who made her who she is.' },
})

/* ─── the templates (one occasion each) ────────────────────────────────── */

const written: Template[] = [
  {
    slug: 'capiz-at-dusk',
    name: 'Capiz at Dusk',
    occasion: 'debut',
    kind: 'debut',
    mood: 'capiz doors · midnight & foil',
    description: 'Arched capiz doors swing open on a midnight sky. Gold foil, twinkling stars, a scratch-the-heart date reveal.',
    opener: 'doors',
    reveal: 'scratch',
    particles: 'stars',
    cover: 'capiz',
    look: { hero: 'arch', name: 'script', ornament: 'star' },
    styles: ['elegant', 'foil'],
    foil: true,
    featured: true,
    wording: debutWording(),
    fields: debutFields,
    frames: frames(['arch', 'circle', 'capiz', 'arch', 'capiz']),
    art: { hero: 'capiz', g1: 'starry', g2: 'monogram' },
    palettes: pick('midnight-foil', 'blush-gold', 'sage-cream', 'lavender-pearl'),
    tracks,
    lists: debutLists,
    sample: {
      fields: { name: 'Bea Santos', line: 'is turning eighteen', hosts: 'Rommel & Grace Santos', hosts2: '', date: '2027-02-14', time: '17:00', endTime: '', venue: 'The Manila Hotel', mapLink: '', secondName: 'the after-party', secondTime: '', secondVenue: '', secondMap: '', message: 'Eighteen years of Bea. Come dance with us under the capiz lights, and bring your loudest cheer.', rsvpBy: '2027-01-31', dressCode: 'midnight & gold' },
      secondOn: false,
      lists: {
        roses: ['Rommel Santos (Papa)', 'Lolo Ramon', 'Tito Jun', 'Ninong Carlo', 'Kuya Migs', 'Enzo'],
        candles: ['Grace Santos (Mama)', 'Lola Cora', 'Tita Liza', 'Ninang Pia', 'Ate Steph', 'Chloe'],
        treasures: ['Andrea', 'Carmela', 'Denise', 'Erika', 'Faye', 'Gwen'],
      },
      palette: 'midnight-foil',
      music: 'waltz',
      dressColors: [{ label: 'navy', color: '#1f2a4d' }, { label: 'gold', color: '#c5944f' }, { label: 'ivory', color: '#f7f1e3' }],
    },
  },
  {
    slug: 'blush-letter',
    name: 'Blush Letter',
    occasion: 'debut',
    kind: 'debut',
    mood: 'wax-sealed letter · blush & gold',
    description: 'The whole screen is a blush envelope with a gold wax seal. Tap the seal, the letter rises, and the date waits under a gold heart.',
    opener: 'letter',
    reveal: 'scratch',
    particles: 'stars',
    cover: 'roses',
    look: { hero: 'oval', name: 'script', ornament: 'rose' },
    styles: ['floral', 'elegant'],
    example: 'bea-debut-2027',
    wording: debutWording(),
    fields: debutFields,
    frames: frames(['arch', 'circle', 'capiz', 'arch']),
    art: { hero: 'roses', g1: 'monogram', g2: 'sampaguita' },
    palettes: pick('blush-gold', 'lavender-pearl', 'ivory-gold', 'midnight-foil'),
    tracks,
    lists: debutLists,
    sample: {
      fields: { name: 'Bea Santos', line: 'is turning eighteen', hosts: 'Rommel & Grace Santos', hosts2: '', date: '2027-02-14', time: '17:00', endTime: '', venue: 'The Manila Hotel', mapLink: '', secondName: 'the after-party', secondTime: '', secondVenue: '', secondMap: '', message: 'Eighteen years of Bea: her first steps in Lola’s sala, a thousand videoke nights, and now this. Come dance with us.', rsvpBy: '2027-01-31', dressCode: 'blush & gold' },
      secondOn: false,
      lists: { roses: ['Rommel Santos (Papa)', 'Lolo Ramon', 'Kuya Migs'], candles: ['Grace Santos (Mama)', 'Lola Cora', 'Ate Steph'], treasures: [] },
      palette: 'blush-gold',
      music: 'waltz',
      dressColors: [{ label: 'blush', color: '#e9b7bd' }, { label: 'gold', color: '#c5944f' }, { label: 'champagne', color: '#ecd9b6' }],
    },
  },
  {
    slug: 'pina-and-promise',
    name: 'Piña & Promise',
    occasion: 'wedding',
    kind: 'wedding',
    mood: 'capiz doors · sage & ivory',
    description: 'Capiz doors open on sage and ivory, petals drift down, and your entourage and sponsors get the spotlight they deserve.',
    opener: 'doors',
    reveal: 'none',
    particles: 'petals',
    cover: 'pina',
    look: { hero: 'framed', name: 'script', ornament: 'leaf' },
    styles: ['elegant', 'floral'],
    featured: true,
    example: 'kat-jomar-2027',
    wording: { title: '{name}', cardLine: 'are getting married', pastLine: 'are married!', kicker: 'together with their families', galleryEyebrow: 'our story in pictures', listsHeading: { eyebrow: 'with the blessing of', title: 'our entourage.' } },
    fields: fields({ occasion: 'wedding', name: 'your names', namePlaceholder: 'e.g. Kat & Jomar', nameMax: 28, line: 'the line under your names', linePlaceholder: 'are getting married', dress: 'e.g. sage & ivory', message: 'a note from the two of you' }),
    frames: frames(['arch', 'circle', 'capiz', 'arch']),
    art: { hero: 'pina', g1: 'rings', g2: 'sampaguita' },
    palettes: pick('sage-cream', 'ivory-gold', 'blush-gold', 'midnight-foil'),
    tracks,
    lists: weddingLists,
    sample: {
      fields: { name: 'Kat & Jomar', line: 'are getting married', hosts: 'Rey & Lorna Ramos', hosts2: 'Dante & Mila Dizon', date: '2027-04-24', time: '15:00', endTime: '', venue: 'San Pedro Cathedral, Davao', mapLink: '', secondName: 'the reception', secondTime: '18:00', secondVenue: 'Marco Polo Davao', secondMap: '', message: 'Seven years, two cities, one very patient barkada. We’d love for you to be there when we say ‘I do.’', rsvpBy: '2027-03-31', dressCode: 'sage & ivory' },
      secondOn: true,
      lists: { sponsors: ['Mr. & Mrs. Ramon Dizon', 'Mr. & Mrs. Ben Ramos'], entourage: ['Migs Ramos (best man)', 'Steph Dizon (maid of honour)'] },
      palette: 'sage-cream',
      music: 'strings',
      dressColors: [{ label: 'sage', color: '#a3b59a' }, { label: 'ivory', color: '#f7f1e3' }, { label: 'gold', color: '#c5944f' }],
    },
  },
  {
    slug: 'golden-hour',
    name: 'Golden Hour',
    occasion: 'wedding',
    kind: 'wedding',
    mood: 'wax-sealed letter · ivory & gold',
    description: 'A warm ivory letter sealed in gold, golden-hour light and a gentle starfield. Classic, calm and very elegant.',
    opener: 'letter',
    reveal: 'none',
    particles: 'stars',
    cover: 'sunset',
    look: { hero: 'cinema', name: 'serif', ornament: 'rings' },
    styles: ['modern', 'elegant', 'foil'],
    foil: true,
    isNew: true,
    wording: { title: '{name}', cardLine: 'are getting married', pastLine: 'are married!', kicker: 'together with their families', galleryEyebrow: 'our story in pictures', listsHeading: { eyebrow: 'with the blessing of', title: 'our entourage.' } },
    fields: fields({ occasion: 'wedding', name: 'your names', namePlaceholder: 'e.g. Anna & Paolo', nameMax: 28, line: 'the line under your names', linePlaceholder: 'are getting married', dress: 'e.g. ivory & gold', message: 'a note from the two of you' }),
    frames: frames(['arch', 'circle', 'arch']),
    art: { hero: 'sunset', g1: 'rings', g2: 'monogram' },
    palettes: pick('ivory-gold', 'midnight-foil', 'sage-cream', 'blush-gold'),
    tracks,
    lists: weddingLists,
    sample: {
      fields: { name: 'Anna & Paolo', line: 'are getting married', hosts: '', hosts2: '', date: '2027-06-12', time: '16:00', endTime: '', venue: 'Manila Cathedral', mapLink: '', secondName: 'the reception', secondTime: '18:30', secondVenue: 'The Glass Garden, Pasig', secondMap: '', message: 'We found our forever. Come celebrate it with us.', rsvpBy: '2027-05-15', dressCode: 'ivory & gold' },
      secondOn: true,
      lists: { sponsors: [], entourage: [] },
      palette: 'ivory-gold',
      music: 'strings',
      dressColors: [{ label: 'ivory', color: '#f7f1e3' }, { label: 'gold', color: '#c5944f' }],
    },
  },
  {
    slug: 'sampaguita-morning',
    name: 'Sampaguita Morning',
    occasion: 'christening',
    kind: 'binyag',
    mood: 'wax-sealed letter · sage & white',
    description: 'Fresh sampaguita on soft sage, a sealed letter and floating petals: gentle and pure for a little one’s binyag.',
    opener: 'letter',
    reveal: 'none',
    particles: 'petals',
    cover: 'sampaguita',
    look: { hero: 'oval', name: 'script', ornament: 'sampaguita' },
    styles: ['floral', 'elegant'],
    featured: true,
    wording: { title: '{first}’s binyag', cardLine: 'is getting baptized', pastLine: 'was baptized', kicker: 'join us for the binyag of', galleryEyebrow: 'little moments', listsHeading: { eyebrow: 'with love from', title: 'our ninongs & ninangs.' } },
    fields: fields({ occasion: 'christening', name: 'baby’s name', namePlaceholder: 'e.g. Baby Eli', line: 'the line under the name', linePlaceholder: 'is getting baptized', dress: 'e.g. white & sage', message: 'a note from mommy and daddy' }),
    frames: frames(['circle', 'arch', 'circle']),
    art: { hero: 'sampaguita', g1: 'starry', g2: 'monogram' },
    palettes: pick('sage-cream', 'sky-pearl', 'ivory-gold', 'blush-gold'),
    tracks,
    lists: binyagLists,
    sample: {
      fields: { name: 'Baby Eli', line: 'is getting baptized', hosts: 'Paolo & Jen Lim', hosts2: '', date: '2027-03-13', time: '10:00', endTime: '', venue: 'Basilica del Santo Niño, Cebu', mapLink: '', secondName: 'the lunch', secondTime: '12:00', secondVenue: 'Casa Verde, Cebu City', secondMap: '', message: 'Our little blessing is about to be blessed. Celebrate with us.', rsvpBy: '2027-02-28', dressCode: 'white & sage' },
      secondOn: true,
      lists: { ninongs: ['Tito Ben', 'Tito Carlo'], ninangs: ['Tita Liza', 'Tita Mae'] },
      palette: 'sage-cream',
      music: 'kundiman',
      dressColors: [{ label: 'white', color: '#ffffff' }, { label: 'sage', color: '#a3b59a' }],
    },
  },
  {
    slug: 'little-star',
    name: 'Little Star',
    occasion: 'christening',
    kind: 'binyag',
    mood: 'starry envelope · sky & pearl',
    description: 'A little envelope under a sky full of stars and a golden moon. Soft blues for a sweet binyag or dedication.',
    opener: 'envelope',
    reveal: 'none',
    particles: 'stars',
    cover: 'nursery',
    look: { hero: 'moon', name: 'script', ornament: 'moon' },
    styles: ['playful', 'modern'],
    isNew: true,
    wording: { title: '{first}’s binyag', cardLine: 'is getting baptized', pastLine: 'was baptized', kicker: 'join us for the binyag of', galleryEyebrow: 'little moments', listsHeading: { eyebrow: 'with love from', title: 'our ninongs & ninangs.' } },
    fields: fields({ occasion: 'christening', name: 'baby’s name', namePlaceholder: 'e.g. Baby Mia', line: 'the line under the name', linePlaceholder: 'is getting baptized', dress: 'e.g. sky blue & white', message: 'a note from mommy and daddy' }),
    frames: frames(['circle', 'circle', 'arch']),
    art: { hero: 'nursery', g1: 'starry', g2: 'monogram' },
    palettes: pick('sky-pearl', 'lavender-pearl', 'sage-cream', 'ivory-gold'),
    tracks,
    lists: binyagLists,
    sample: {
      fields: { name: 'Baby Mia', line: 'is getting baptized', hosts: '', hosts2: '', date: '2027-05-08', time: '11:00', endTime: '', venue: 'Our Lady of Peñafrancia, Naga', mapLink: '', secondName: 'the lunch', secondTime: '', secondVenue: '', secondMap: '', message: 'Twinkle, twinkle, little star: you’re invited to Mia’s binyag.', rsvpBy: '2027-04-24', dressCode: 'sky blue & white' },
      secondOn: false,
      lists: { ninongs: [], ninangs: [] },
      palette: 'sky-pearl',
      music: 'waltz',
      dressColors: [{ label: 'sky blue', color: '#9cc3e4' }, { label: 'white', color: '#ffffff' }],
    },
  },
  {
    slug: 'banderitas-sa-bakuran',
    name: 'Banderitas sa Bakuran',
    occasion: 'birthday',
    kind: '1st & 7th birthday',
    mood: 'envelope · sunshine & fiesta',
    description: 'Fluttering banderitas, sunshine colours and confetti: a happy backyard fiesta for a 1st or 7th birthday.',
    opener: 'envelope',
    reveal: 'none',
    particles: 'petals',
    cover: 'banderitas',
    look: { hero: 'polaroid', name: 'party', ornament: 'flags' },
    styles: ['playful'],
    featured: true,
    wording: { title: '{first}’s birthday', cardLine: 'is turning seven', pastLine: 'turned seven!', kicker: 'come celebrate with', galleryEyebrow: 'all the fun so far' },
    fields: fields({ occasion: 'birthday', name: 'birthday kid’s name', namePlaceholder: 'e.g. Lucas', line: 'the line under the name', linePlaceholder: 'is turning seven!', dress: 'e.g. bright & comfy', message: 'a note for the guests' }),
    frames: frames(['circle', 'circle', 'arch']),
    art: { hero: 'balloons', g1: 'banderitas', g2: 'monogram' },
    palettes: pick('sunshine', 'sky-pearl', 'blush-gold', 'sage-cream'),
    tracks,
    lists: [],
    sample: {
      fields: { name: 'Lucas', line: 'is turning seven!', hosts: 'Mark & Ana Reyes', hosts2: '', date: '2027-01-23', time: '14:00', endTime: '17:00', venue: 'Lola’s garden, Pampanga', mapLink: '', secondName: 'the after-party', secondTime: '', secondVenue: '', secondMap: '', message: 'Spaghetti, balloons and a big cake. Bring your appetite!', rsvpBy: '2027-01-15', dressCode: 'bright & comfy' },
      secondOn: false,
      lists: {},
      palette: 'sunshine',
      music: 'harana',
      dressColors: [],
    },
  },
  {
    slug: 'parol-nights',
    seasonal: true,
    name: 'Parol Nights',
    occasion: 'parties',
    kind: 'Christmas party',
    mood: 'wax-sealed letter · noche buena red',
    description: 'Glowing parol lanterns, a starry night and a red-and-gold letter for Christmas parties, Noche Buena and New Year.',
    opener: 'letter',
    reveal: 'none',
    particles: 'snow',
    cover: 'parol',
    look: { hero: 'cinema', name: 'serif', ornament: 'parol' },
    styles: ['modern', 'foil'],
    foil: true,
    isNew: true,
    featured: true,
    wording: { title: '{name}', cardLine: 'you’re invited', pastLine: 'thank you for coming!', kicker: 'you’re invited to', galleryEyebrow: 'last year’s fun' },
    fields: fields({ occasion: 'parties', name: 'the party’s name', namePlaceholder: 'e.g. The Reyes Christmas Party', nameMax: 32, line: 'the line under it', linePlaceholder: 'merry merry, let’s party!', dress: 'e.g. red, green or gold', message: 'a note for the guests' }),
    frames: frames(['rect', 'circle', 'arch']),
    art: { hero: 'parol', g1: 'starry', g2: 'monogram' },
    palettes: pick('noche', 'midnight-foil', 'ivory-gold', 'sage-cream'),
    tracks,
    lists: [],
    sample: {
      fields: { name: 'The Reyes Christmas Party', line: 'merry merry, let’s party!', hosts: 'the Reyes family', hosts2: '', date: '2026-12-19', time: '18:00', endTime: '', venue: 'The Reyes home, Quezon City', mapLink: '', secondName: 'the salu-salo', secondTime: '', secondVenue: '', secondMap: '', message: 'Kris Kringle at 8pm. Bring a gift under ₱500 and your best Christmas sweater!', rsvpBy: '2026-12-15', dressCode: 'red, green or gold' },
      secondOn: false,
      lists: {},
      palette: 'noche',
      music: 'waltz',
      dressColors: [{ label: 'red', color: '#b3262e' }, { label: 'emerald', color: '#2f6b4f' }, { label: 'gold', color: '#c5944f' }],
    },
  },
  {
    slug: 'open-doors',
    name: 'Open Doors',
    occasion: 'parties',
    kind: 'housewarming & house blessing',
    mood: 'capiz doors · ivory & gold',
    description: 'Capiz doors open to welcome everyone home: warm, simple and blessed, for a housewarming or house blessing.',
    opener: 'doors',
    reveal: 'none',
    particles: 'stars',
    cover: 'house',
    look: { hero: 'arch', name: 'serif', ornament: 'leaf' },
    styles: ['modern', 'elegant'],
    isNew: true,
    wording: { title: '{name}', cardLine: 'you’re invited', pastLine: 'thank you for coming!', kicker: 'you’re invited to', galleryEyebrow: 'our new home' },
    fields: fields({ occasion: 'parties', name: 'the occasion', namePlaceholder: 'e.g. The Cruz House Blessing', nameMax: 32, line: 'the line under it', linePlaceholder: 'come bless our new home', dress: 'e.g. smart casual', message: 'a note for the guests' }),
    frames: frames(['arch', 'capiz', 'circle']),
    art: { hero: 'house', g1: 'capiz', g2: 'sampaguita' },
    palettes: pick('ivory-gold', 'sage-cream', 'sunshine', 'midnight-foil'),
    tracks,
    lists: [],
    sample: {
      fields: { name: 'The Cruz House Blessing', line: 'come bless our new home', hosts: 'the Cruz family', hosts2: '', date: '2027-01-16', time: '10:00', endTime: '', venue: '12 Sampaguita St., Antipolo', mapLink: '', secondName: 'the salu-salo', secondTime: '', secondVenue: '', secondMap: '', message: 'Mass at 10am, lunch after. Come hungry!', rsvpBy: '2027-01-09', dressCode: 'smart casual' },
      secondOn: false,
      lists: {},
      palette: 'ivory-gold',
      music: 'harana',
      dressColors: [],
    },
  },
]

/** A design's sample date and RSVP deadline, moved forward so they are always still to come. */
export function sampleDates(t: { seasonal?: boolean }, fields: { date: string; rsvpBy: string }, today: string = pageToday()) {
  const shift = sampleShift(fields.rsvpBy, t.seasonal ? YEAR : undefined, today)
  return { date: addDays(fields.date, shift), rsvpBy: addDays(fields.rsvpBy, shift) }
}

// The dates are read fresh each time (getters), so a server that has been up for months is right too.
const all: Template[] = written.map((t) => {
  const { date, rsvpBy } = t.sample.fields
  const fields = {
    ...t.sample.fields,
    get date() {
      return sampleDates(t, { date, rsvpBy }).date
    },
    get rsvpBy() {
      return sampleDates(t, { date, rsvpBy }).rsvpBy
    },
  }
  return { ...t, sample: { ...t.sample, fields } }
})

export const templates: Record<string, Template> = Object.fromEntries(all.map((t) => [t.slug, t]))
export const templateList = all

export function getTemplate(slug: string): Template | undefined {
  return templates[slug.toLowerCase()]
}

export const templatesFor = (occasion: Occasion) => all.filter((t) => t.occasion === occasion)

/** The gallery's "coming soon" card, per occasion tab ('' = all). */
const comingSoon: Record<string, string> = {
  '': 'graduation parties',
  debut: 'debut save the dates',
  wedding: 'save the date cards',
  christening: 'baby showers',
  birthday: 'milestone birthdays: 60th, 80th',
  parties: 'New Year & Media Noche',
}
export const comingSoonFor = (occasion: string) => comingSoon[occasion] ?? comingSoon['']

/* ─── drafts ───────────────────────────────────────────────────────────── */

export const draftKey = (slug: string) => `starlit:draft:${slug}`

const artPhoto = (art: ArtKind): DraftPhoto => ({ src: '', art, zoom: 1, x: 0, y: 0 })

export function newDraft(t: Template): Draft {
  const photos: Draft['photos'] = {}
  for (const f of t.frames) photos[f.id] = t.art[f.id] ? artPhoto(t.art[f.id]) : null
  return {
    template: t.slug,
    fields: { ...t.sample.fields },
    palette: t.sample.palette,
    music: t.sample.music,
    listsOn: true,
    secondOn: t.sample.secondOn,
    schedule: [],
    notes: [],
    adultsOnly: false,
    kept: [],
    started: { date: t.sample.fields.date, rsvpBy: t.sample.fields.rsvpBy },
    lists: Object.fromEntries(t.lists.map((l) => [l.key, { on: true, label: l.label, hint: l.hint, names: [...(t.sample.lists[l.key] ?? [])] }])),
    dressColors: [...t.sample.dressColors],
    photos,
    updatedAt: Date.now(),
  }
}

/** Bring a saved or linked draft up to today's shape (older drafts kept lists as plain arrays and used stock sample photos). */
export function normalizeDraft(t: Template, raw: Partial<Draft> & { lists?: Record<string, unknown> }): Draft {
  const base = newDraft(t)
  // a draft from before these fields existed doesn't get our sample parents or reception
  const blankNew = { hosts: '', hosts2: '', endTime: '', secondName: eventWords[t.occasion].second, secondTime: '', secondVenue: '', secondMap: '' }
  const text = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '')
  const rows = (v: unknown) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : []) as Record<string, unknown>[]
  const topicKeys = noteTopics(t.occasion).map((n) => n.key as string)
  const lists = { ...base.lists }
  for (const l of t.lists) {
    const v = raw.lists?.[l.key] as DraftList | string[] | undefined
    if (Array.isArray(v)) lists[l.key] = { ...base.lists[l.key], names: v }
    else if (v && typeof v === 'object') lists[l.key] = { ...base.lists[l.key], ...v }
  }
  const photos = { ...base.photos }
  for (const f of t.frames) {
    const p = raw.photos?.[f.id]
    if (p === null) photos[f.id] = null
    // the customer's own photo is kept; frames showing artwork always get the design's current artwork
    else if (p && !p.sample && p.src) photos[f.id] = p
  }
  return {
    ...base,
    ...raw,
    // text only: a damaged or hand-made draft link can't put anything else in a field
    fields: { ...base.fields, ...(raw.fields ? blankNew : {}), ...Object.fromEntries(Object.entries(raw.fields ?? {}).filter(([k, v]) => k in base.fields && typeof v === 'string')) },
    photos,
    lists,
    listsOn: raw.listsOn ?? true,
    secondOn: raw.fields ? raw.secondOn === true : base.secondOn,
    schedule: rows(raw.schedule).slice(0, programMax).map((x) => ({ time: text(x.time, 10), title: text(x.title, 40) })),
    notes: rows(raw.notes).filter((x) => topicKeys.includes(String(x.key))).map((x) => ({ key: x.key, text: text(x.text, noteMax) })),
    adultsOnly: raw.adultsOnly === true,
    kept: Array.isArray(raw.kept) ? raw.kept.filter((k) => typeof k === 'string') : [],
    started: raw.started && typeof raw.started.date === 'string' && typeof raw.started.rsvpBy === 'string' ? raw.started : base.started,
    dressColors: Array.isArray(raw.dressColors) ? raw.dressColors : base.dressColors,
    template: t.slug,
  } as Draft
}

export type DraftError = { step: EditorStep; key: string; message: string }

const secondMissing = { secondName: 'Give it a name, like “the reception”.', secondTime: 'Add its time, or switch the second place off.', secondVenue: 'Add its venue, or switch the second place off.' }

/** FR-15: required fields, a future date, and something (a photo or the design's artwork) in each required frame. */
export function validateDraft(t: Template, d: Draft, today: string = phToday()): DraftError[] {
  const errors: DraftError[] = []
  for (const f of t.fields) {
    if (f.second && !d.secondOn) continue
    const v = (d.fields[f.key] ?? '').trim()
    if (f.required && !v) errors.push({ step: 'details', key: f.key, message: f.second ? secondMissing[f.key as keyof typeof secondMissing] : `Add the ${f.label}.` })
    else if (f.max && v.length > f.max) errors.push({ step: 'details', key: f.key, message: `Keep it to ${f.max} characters.` })
  }
  if (d.fields.date && d.fields.date <= today) errors.push({ step: 'details', key: 'date', message: 'Pick a date in the future.' })
  if (d.fields.rsvpBy && d.fields.date && d.fields.rsvpBy > d.fields.date)
    errors.push({ step: 'details', key: 'rsvpBy', message: 'The RSVP deadline should be on or before the party.' })
  const [from, until, next] = [d.fields.time, d.fields.endTime, d.fields.secondTime].map(minutesOf)
  // ending after midnight is fine (a wedding until 1am); ending in broad daylight before it starts is a slip
  if (from !== null && until !== null && until <= from && until >= 6 * 60) errors.push({ step: 'details', key: 'endTime', message: 'The end time is before the start.' })
  if (d.secondOn && from !== null && next !== null && next <= from && next >= 6 * 60)
    errors.push({ step: 'details', key: 'secondTime', message: `This is before the start (${timeLabel(d.fields.time)}).` })
  for (const f of t.frames) {
    const p = d.photos[f.id]
    if (f.required && !(p && (p.src || p.art))) errors.push({ step: 'photos', key: `photo:${f.id}`, message: `Add a ${f.label}, or keep the design’s artwork.` })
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

export { dateLabel }

export function timeLabel(hhmm: string) {
  if (!hhmm) return ''
  const [h, m] = hhmm.split(':').map(Number)
  const suffix = h >= 12 ? 'pm' : 'am'
  const h12 = h % 12 === 0 ? 12 : h % 12
  return `${h12}:${String(m).padStart(2, '0')}${suffix}`
}

export function paletteOf(t: Template, d: Draft) {
  // an invitation keeps its colours even after the design stops offering them
  return t.palettes.find((p) => p.id === d.palette) ?? paletteLibrary.find((p) => p.id === d.palette) ?? t.palettes[0]
}

/** "Kat & Jomar" → "K&J", "Bea Santos" → "B", "The Reyes Christmas Party" → "R". */
export function initialsOf(raw: string) {
  const name = raw.replace(/^\s*the\s+/i, '')
  const parts = name.split('&').map((p) => p.trim()).filter(Boolean)
  return parts.length > 1 ? parts.map((p) => p.charAt(0).toUpperCase()).join('&') : (name.trim().charAt(0) || '✦').toUpperCase()
}

/** What we call the celebrant: "Bea", "Baby Eli", both names for a couple, the whole name of a party. */
export function shortName(t: Pick<Template, 'occasion'>, name: string) {
  const clean = name.trim().replace(/\s+/g, ' ')
  if (t.occasion === 'wedding' || t.occasion === 'parties') return clean
  const words = clean.split(' ')
  return words.slice(0, /^baby$/i.test(words[0]) ? 2 : 1).join(' ')
}

/** The template's title pattern with the host's names filled in. */
export function titleOf(t: Template, name: string) {
  const first = shortName(t, name) || 'Your'
  return t.wording.title.replace('{first}', first).replace('{name}', name.trim() || 'Your celebration')
}

/** "5:00pm", or "2:00 – 5:00pm" when the host gave an end. */
export function timeRange(f: Pick<Draft['fields'], 'time' | 'endTime'>) {
  const [a, b] = [timeLabel(f.time), timeLabel(f.endTime ?? '')]
  if (!a || !b) return a
  return `${a.slice(-2) === b.slice(-2) ? a.slice(0, -2) : a} – ${b}`
}

/** The names of whoever is inviting, one line per side of the family. */
export const hostNames = (d: Draft) => [d.fields.hosts, d.fields.hosts2].map((h) => (h ?? '').trim()).filter(Boolean)

/** The second stop in words ("the reception", "6:00pm", "Casa Reyes"), or null when it's off or empty. */
export function secondStop(t: Pick<Template, 'occasion'>, d: Draft) {
  const venue = (d.fields.secondVenue ?? '').trim()
  if (!d.secondOn || !venue) return null
  return { label: d.fields.secondName?.trim() || eventWords[t.occasion].second, time: timeLabel(d.fields.secondTime ?? ''), venue }
}

/** A field's label, with the couple's own names on their parents' fields. */
export function labelOf(t: Pick<Template, 'occasion'>, d: Draft, def: FieldDef) {
  if (t.occasion !== 'wedding' || (def.key !== 'hosts' && def.key !== 'hosts2')) return def.label
  return `${parentLabels(d.fields.name)[def.key === 'hosts' ? 0 : 1]} (optional)`
}

export function draftToInvitation(t: Template, d: Draft): InvitationConfig {
  const name = d.fields.name.trim() || 'Your Name'
  const first = shortName(t, name)
  const date = d.fields.date || t.sample.fields.date
  const time = d.fields.time || t.sample.fields.time
  const start = `${date}T${time}:00+08:00`
  const second = secondStop(t, d)
  const hosts = hostNames(d)
  // the end the host gave (past midnight = the next day), else about six hours, and never before the second stop is over
  const [from, until, next] = [time, d.fields.endTime ?? '', second ? d.fields.secondTime : ''].map(minutesOf)
  const after = (m: number) => (m <= from! ? m + 1440 : m)
  const end = until !== null ? after(until) : Math.max(from! + 360, next !== null ? after(next) + 180 : 0)
  const two = (n: number) => String(n).padStart(2, '0')
  const endIso = `${addDays(date, Math.floor(end / 1440))}T${two(Math.floor(end / 60) % 24)}:${two(end % 60)}:00+08:00`
  const frame = (id: string) => d.photos[id]
  const gallery = t.frames
    .filter((f) => f.id !== 'hero' && (frame(f.id)?.src || frame(f.id)?.art))
    .map((f) => ({
      src: frame(f.id)!.src,
      art: frame(f.id)!.src ? undefined : frame(f.id)!.art,
      alt: frame(f.id)!.src ? `${first}’s photo` : '',
      shape: (f.shape === 'rect' ? 'arch' : f.shape) as PhotoShape,
    }))
  const hero = frame('hero')
  const theme = paletteOf(t, d).theme
  const lists = t.lists.filter((l) => d.lists[l.key]?.on)

  return {
    slug: `${t.slug}-preview`,
    template: t.name,
    theme,
    occasion: t.occasion,
    celebrant: {
      name,
      firstName: first,
      initial: initialsOf(name),
      line: d.fields.line || t.sample.fields.line,
      pastLine: t.wording.pastLine,
      title: titleOf(t, name),
      cardLine: t.wording.cardLine,
    },
    event: {
      start,
      end: endIso,
      dateLabel: dateLabel(date),
      timeLabel: timeLabel(time),
      endLabel: timeLabel(d.fields.endTime ?? '') || undefined,
      venue: { name: d.fields.venue || 'venue to follow', address: '', mapsQuery: d.fields.venue || 'Manila', mapLink: d.fields.mapLink },
      ...(second && {
        firstLabel: eventWords[t.occasion].first,
        second: { label: second.label, timeLabel: second.time, venue: { name: second.venue, address: '', mapsQuery: second.venue, mapLink: d.fields.secondMap } },
      }),
    },
    hosts: hosts.length ? { line: eventWords[t.occasion].hostsLine, names: hosts } : undefined,
    rsvp: { deadline: `${d.fields.rsvpBy || date}T23:59:00+08:00`, deadlineLabel: dateLabel(d.fields.rsvpBy || date).split(' · ')[1].replace(/\b[a-z]/g, (c) => c.toUpperCase()), maxPartySize: 4, adultsOnly: d.adultsOnly, hostContact: occasionWords[t.occasion].hosts },
    password: { enabled: false, value: '' },
    web: {
      opener: t.opener,
      reveal: t.reveal,
      particles: t.particles,
      look: t.look,
      music: { enabled: d.music !== null, src: null, title: d.music ?? '' },
      sections: [
        { type: 'hero', order: 1, visible: true },
        { type: 'reveal', order: 2, visible: t.reveal === 'scratch' },
        { type: 'message', order: 3, visible: Boolean(d.fields.message.trim()) },
        { type: 'calendar', order: 4, visible: true },
        { type: 'gallery', order: 5, visible: gallery.length > 0 },
        { type: 'debutLists', order: 6, visible: d.listsOn && lists.length > 0 },
        { type: 'schedule', order: 7, visible: d.schedule.some((x) => x.title.trim()) },
        { type: 'venue', order: 7, visible: true },
        { type: 'dressCode', order: 8, visible: Boolean(d.fields.dressCode.trim() || d.dressColors.length) },
        { type: 'notes', order: 8, visible: d.notes.some((n) => n.text.trim()) },
        { type: 'rsvp', order: 9, visible: true },
        { type: 'closing', order: 10, visible: true },
      ],
    },
    photos: {
      hero: hero?.src ? { src: hero.src, alt: `${first}’s main photo` } : { src: '', alt: '', art: hero?.art ?? t.art.hero ?? t.cover },
      backdrop: hero?.src ? '' : '',
      gallery,
    },
    content: {
      message: { text: d.fields.message, from: t.occasion === 'wedding' ? name : hosts.length ? hosts[0] : t.occasion === 'parties' ? 'your hosts' : 'the family' },
      galleryEyebrow: t.wording.galleryEyebrow,
      listsHeading: t.wording.listsHeading,
      lists: lists.map((l) => ({ key: l.key, label: d.lists[l.key].label || l.label, intro: d.lists[l.key].hint, names: d.lists[l.key].names.filter(Boolean) })),
      schedule: d.schedule.filter((x) => x.title.trim()),
      notes: d.notes.filter((n) => n.text.trim()).map((n) => ({ key: n.key, label: noteTopics(t.occasion).find((x) => x.key === n.key)?.label ?? 'good to know', text: n.text.trim() })),
      dressCode: { name: d.fields.dressCode || 'any colour you love', swatches: d.dressColors, dos: [], donts: [] },
      gifts: '',
      faq: [],
      closing: 'see you there!',
      afterEvent: { text: '', from: '' },
    },
  }
}
