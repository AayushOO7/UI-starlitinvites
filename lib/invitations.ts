// Live Invitations (mock data). One config object drives a whole guest page at /<slug>:
// which opener and reveal it uses, the ambient particles, music, and which sections show in
// which order. Later this comes from the template's `web` definition in Payload (docs/plan.md §5),
// merged with the host's details from the order.

import type { ArtKind } from '@/components/art'
import { addDays, dateLabel, pageToday, sampleShift } from '@/lib/dates'

/** Slugs a Live Invitation can never use, so /[slug] never catches site routes (FR-23). */
export const reservedSlugs = ['ph', 'us', 'ca', 'uk', 'es', 'it', 'o', 'admin', 'api', 'apple-icon'] as const

export function isReservedSlug(slug: string) {
  return (reservedSlugs as readonly string[]).includes(slug.toLowerCase())
}

/** envelope: small envelope on a starry night · letter: the whole screen is a wax-sealed letter ·
 *  doors: arched capiz doors swing open. (Starry sky, clouds + dove and gift wrap come later, FR-53.) */
export type OpenerType = 'envelope' | 'letter' | 'doors'
export type RevealType = 'scratch' | 'none'

/**
 * Each design's own personality (founder, 2026-12-01: "not monotonous for all occasions").
 * hero: how the main picture is framed · name: the lettering of the names · ornament: the little
 * drawing between sections.
 */
export type HeroLayout = 'cinema' | 'arch' | 'oval' | 'framed' | 'moon' | 'polaroid'
export type NameStyle = 'script' | 'serif' | 'party'
export type OrnamentKind = 'star' | 'rose' | 'sampaguita' | 'rings' | 'moon' | 'flags' | 'parol' | 'leaf'
export type Look = { hero: HeroLayout; name: NameStyle; ornament: OrnamentKind }
export const defaultLook: Look = { hero: 'cinema', name: 'script', ornament: 'star' } // calligraphy write-on and tap-to-unwrap come later
export type ParticleStyle = 'stars' | 'petals' | 'snow' | 'none'

export type SectionType =
  | 'reveal'
  | 'hero'
  | 'countdown'
  | 'calendar'
  | 'message'
  | 'gallery'
  | 'debutLists'
  | 'entourage'
  | 'schedule'
  | 'venue'
  | 'dressCode'
  | 'notes'
  | 'gifts'
  | 'faq'
  | 'rsvp'
  | 'closing'

export type SectionConfig = { type: SectionType; order: number; visible: boolean }

/** The page's modes. "live" is the normal page guests see. */
export type InvitationState = 'live' | 'password' | 'rsvpClosed' | 'afterEvent' | 'preview'

export type PhotoShape = 'arch' | 'circle' | 'capiz'

/** A template's colours. They override the site tokens inside the invitation only, so every
 *  section re-colours itself (bg-paper, text-ink, text-primary… all read these). */
export type InvitationTheme = {
  paper: string
  ink: string
  primary: string
  foil: string
  kraft: string
  card: string
  muted: string
  mutedForeground: string
  border: string
  /** The opener's surface (envelope paper or door wood) and its deeper shade. */
  envelope: string
  envelopeDeep: string
}

export type Venue = { name: string; address: string; mapsQuery: string; mapLink?: string }

export type InvitationConfig = {
  slug: string
  /** The design's name, as in the gallery (e.g. "Blush Letter"). */
  template: string
  theme: InvitationTheme
  occasion: 'debut' | 'christening' | 'birthday' | 'wedding' | 'parties'
  celebrant: {
    name: string
    firstName: string
    initial: string
    /** Under the name, e.g. "is turning eighteen". */
    line: string
    /** The same line once the party is over. */
    pastLine: string
    /** Opener title, e.g. "Bea’s debut". */
    title: string
    /** Small line on the envelope card, e.g. "at eighteen". */
    cardLine: string
  }
  event: {
    /** ISO with the PH offset, so the countdown is right from any timezone. */
    start: string
    end: string
    dateLabel: string
    timeLabel: string
    /** When it ends, if the host said so. */
    endLabel?: string
    /** `mapLink` is the host's own map link, used when it is a real web address. */
    venue: Venue
    /** What the first place is called, when there are two ("the ceremony"). */
    firstLabel?: string
    /** The second stop: the reception, the lunch after the church. */
    second?: { label: string; timeLabel: string; venue: Venue }
  }
  /** Who's inviting: parents or hosts, one name line per side. */
  hosts?: { line: string; names: string[] }
  rsvp: { adultsOnly?: boolean; deadline: string; deadlineLabel: string; maxPartySize: number; hostContact: string }
  /** Optional page password (FR-45, FR-57), switched on by the host in the dashboard. */
  password: { enabled: boolean; value: string }
  web: {
    opener: OpenerType
    reveal: RevealType
    particles: ParticleStyle
    /** The design's personality: hero framing, name lettering, ornaments. */
    look?: Look
    /** `src: null` plays the built-in placeholder melody until real tracks exist. */
    music: { enabled: boolean; src: string | null; title: string }
    sections: SectionConfig[]
  }
  photos: {
    /** A photo, or the template's own artwork (`art`) when the host kept it. */
    hero: { src: string; alt: string; art?: ArtKind }
    /** A tiny blurred copy of the hero for the desktop backdrop. */
    backdrop: string
    gallery: { src: string; alt: string; shape: PhotoShape; art?: ArtKind }[]
  }
  content: {
    message: { text: string; from: string }
    /** Eyebrow over the photos, e.g. "eighteen years in pictures". */
    galleryEyebrow: string
    /** Heading over the lists, e.g. the eighteens / the entourage / ninongs & ninangs. */
    listsHeading?: { eyebrow: string; title: string }
    lists?: { key: string; label: string; intro: string; names: string[] }[]
    entourage?: { label: string; names: string[] }[]
    schedule: { time: string; title: string; detail?: string }[]
    /** Short notes from the host: kids, seats, gifts, parking… */
    notes?: { key: string; label: string; text: string }[]
    dressCode: { name: string; swatches: { label: string; color: string }[]; dos: string[]; donts: string[] }
    gifts: string
    faq: { q: string; a: string }[]
    closing: string
    afterEvent: { text: string; from: string }
  }
}

const bea: InvitationConfig = {
  slug: 'bea-debut-2027',
  template: 'Blush Letter',
  theme: {
    paper: 'oklch(0.968 0.014 25)',
    ink: 'oklch(0.27 0.035 10)',
    primary: 'oklch(0.56 0.13 12)',
    foil: 'oklch(0.7 0.105 74)',
    kraft: 'oklch(0.915 0.035 18)',
    card: 'oklch(0.985 0.008 30)',
    muted: 'oklch(0.93 0.025 20)',
    mutedForeground: 'oklch(0.46 0.04 15)',
    border: 'oklch(0.86 0.035 20)',
    envelope: 'oklch(0.84 0.05 15)',
    envelopeDeep: 'oklch(0.77 0.065 12)',
  },
  occasion: 'debut',
  celebrant: {
    name: 'Bea Santos',
    firstName: 'Bea',
    initial: 'B',
    line: 'is turning eighteen',
    pastLine: 'turned eighteen',
    title: 'Bea’s debut',
    cardLine: 'at eighteen',
  },
  event: {
    start: '2027-02-14T17:00:00+08:00',
    end: '2027-02-14T23:00:00+08:00',
    dateLabel: 'sunday · 14 february 2027',
    timeLabel: '5:00pm',
    venue: {
      name: 'The Manila Hotel',
      address: 'Fiesta Pavilion · One Rizal Park, Ermita, Manila',
      mapsQuery: 'The Manila Hotel, One Rizal Park, Ermita, Manila',
    },
  },
  rsvp: {
    deadline: '2027-01-31T23:59:00+08:00',
    deadlineLabel: '31 January',
    maxPartySize: 4,
    hostContact: 'Tita Grace',
  },
  password: { enabled: false, value: 'roses' },
  web: {
    opener: 'letter',
    reveal: 'scratch',
    particles: 'stars',
    look: { hero: 'oval', name: 'script', ornament: 'rose' },
    music: { enabled: true, src: null, title: 'a little music-box waltz' },
    sections: [
      { type: 'hero', order: 1, visible: true },
      { type: 'reveal', order: 2, visible: true },
      { type: 'message', order: 3, visible: true },
      { type: 'calendar', order: 4, visible: true },
      { type: 'gallery', order: 5, visible: true },
      { type: 'debutLists', order: 6, visible: true },
      { type: 'schedule', order: 7, visible: true },
      { type: 'venue', order: 8, visible: true },
      { type: 'dressCode', order: 9, visible: true },
      { type: 'gifts', order: 10, visible: true },
      { type: 'faq', order: 11, visible: true },
      { type: 'rsvp', order: 12, visible: true },
      { type: 'closing', order: 13, visible: true },
    ],
  },
  photos: {
    hero: { src: '/images/invite/bea-hero.webp', alt: 'Bea in a blush ball gown walking into a ballroom lit with chandeliers' },
    backdrop: '/images/invite/bea-backdrop.webp',
    gallery: [
      { src: '/images/invite/bea-dance.webp', alt: 'Bea dancing with her father', shape: 'arch' },
      { src: '/images/invite/bea-lola.webp', alt: 'Bea showing her lola something on her phone in the kitchen', shape: 'circle' },
      { src: '/images/invite/roses-sampaguita.webp', alt: 'Red and blush roses with a sampaguita garland on an old table', shape: 'capiz' },
      { src: '/images/invite/friends-selfie.webp', alt: 'Bea’s friends laughing and taking a selfie', shape: 'arch' },
      { src: '/images/invite/garden-party.webp', alt: 'A garden dinner under banderitas and star lanterns', shape: 'capiz' },
    ],
  },
  content: {
    message: {
      text: 'Eighteen years of Bea: her first steps in Lola’s sala, a thousand videoke nights, and now this. Come dance with us, and bring your loudest cheer.',
      from: 'Rommel & Grace Santos',
    },
    galleryEyebrow: 'eighteen years in pictures',
    lists: [
      {
        key: 'roses',
        label: '18 roses',
        intro: 'the men who dance with Bea',
        names: [
          'Rommel Santos (Papa)', 'Lolo Ramon', 'Lolo Ben', 'Tito Jun', 'Tito Rey', 'Tito Mark',
          'Ninong Carlo', 'Ninong Dave', 'Kuya Migs', 'Kuya Paolo', 'Kuya JR', 'Enzo',
          'Gab', 'Luis', 'Nico', 'Rafa', 'Josh', 'Paul',
        ],
      },
      {
        key: 'candles',
        label: '18 candles',
        intro: 'the women who light Bea’s wishes',
        names: [
          'Grace Santos (Mama)', 'Lola Cora', 'Lola Nena', 'Tita Liza', 'Tita Mae', 'Tita Joy',
          'Ninang Carla', 'Ninang Pia', 'Ate Steph', 'Ate Kim', 'Ate Rina', 'Chloe',
          'Ally', 'Bianca', 'Danica', 'Ella', 'Jessa', 'Trish',
        ],
      },
      {
        key: 'treasures',
        label: '18 treasures',
        intro: 'the friends who bring a gift and a story',
        names: [
          'Andrea', 'Carmela', 'Denise', 'Erika', 'Faye', 'Gwen',
          'Hannah', 'Iza', 'Janine', 'Kaye', 'Lara', 'Mika',
          'Nadine', 'Olivia', 'Patty', 'Queenie', 'Riza', 'Sam',
        ],
      },
    ],
    schedule: [
      { time: '5:00pm', title: 'arrival & photos', detail: 'the blush wall is by the entrance' },
      { time: '6:00pm', title: 'grand entrance', detail: 'phones up, everyone' },
      { time: '7:00pm', title: 'dinner' },
      { time: '8:00pm', title: '18 roses, candles & treasures' },
      { time: '9:00pm', title: 'party', detail: 'the dance floor opens' },
    ],
    dressCode: {
      name: 'blush & gold',
      swatches: [
        { label: 'blush', color: 'oklch(0.75 0.1 10)' },
        { label: 'gold', color: 'var(--foil)' },
        { label: 'champagne', color: 'var(--kraft)' },
        { label: 'ivory', color: 'var(--card)' },
      ],
      dos: ['formal or semi-formal', 'blush, gold or champagne', 'comfy shoes for dancing'],
      donts: ['all white (that’s Bea’s)', 'jeans or shorts'],
    },
    gifts:
      'Your presence is the best gift. If you’d like to give something more, a note for Bea’s memory box or a little something for her college fund would mean the world.',
    faq: [
      { q: 'Is there parking?', a: 'Yes, at the hotel’s basement parking. Tell the guard you’re here for the Santos debut.' },
      { q: 'Can I bring the kids?', a: 'Little ones are welcome. Please count them in your RSVP so we save them a seat.' },
      { q: 'Can I bring a plus-one?', a: 'Please include everyone in your party when you RSVP, up to 4 people per invitation.' },
    ],
    closing: 'see you there!',
    afterEvent: {
      text: 'Thank you for dancing, singing and staying until the last song. Bea will remember this night forever, and so will we.',
      from: 'Rommel, Grace & Bea',
    },
  },
}


const kat: InvitationConfig = {
  slug: 'kat-jomar-2027',
  template: 'Piña & Promise',
  theme: {
    paper: 'oklch(0.966 0.013 100)',
    ink: 'oklch(0.29 0.035 165)',
    primary: 'oklch(0.47 0.07 160)',
    foil: 'oklch(0.7 0.105 74)',
    kraft: 'oklch(0.92 0.025 110)',
    card: 'oklch(0.985 0.008 95)',
    muted: 'oklch(0.93 0.02 110)',
    mutedForeground: 'oklch(0.45 0.03 150)',
    border: 'oklch(0.86 0.025 110)',
    envelope: 'oklch(0.34 0.045 162)',
    envelopeDeep: 'oklch(0.27 0.04 162)',
  },
  occasion: 'wedding',
  celebrant: {
    name: 'Kat & Jomar',
    firstName: 'Kat & Jomar',
    initial: 'K&J',
    line: 'are getting married',
    pastLine: 'are married!',
    title: 'Kat & Jomar',
    cardLine: 'are getting married',
  },
  event: {
    start: '2027-04-24T15:00:00+08:00',
    end: '2027-04-24T22:00:00+08:00',
    dateLabel: 'saturday · 24 april 2027',
    timeLabel: '3:00pm',
    venue: {
      name: 'San Pedro Cathedral',
      address: 'San Pedro Street, Poblacion District, Davao City',
      mapsQuery: 'San Pedro Cathedral, Davao City',
    },
    firstLabel: 'the ceremony',
    second: {
      label: 'the reception',
      timeLabel: '6:30pm',
      venue: { name: 'Marco Polo Davao', address: 'the grand ballroom, C.M. Recto Street', mapsQuery: 'Marco Polo Hotel, Davao City' },
    },
  },
  rsvp: { deadline: '2027-03-31T23:59:00+08:00', deadlineLabel: '31 March', maxPartySize: 2, hostContact: 'Kat or Jomar', adultsOnly: true },
  hosts: { line: 'together with their parents', names: ['Rey & Lorna Ramos', 'Dante & Mila Dizon'] },
  password: { enabled: false, value: 'davao' },
  web: {
    opener: 'doors',
    reveal: 'scratch',
    particles: 'petals',
    look: { hero: 'framed', name: 'script', ornament: 'leaf' },
    music: { enabled: true, src: null, title: 'a little music-box waltz' },
    sections: [
      { type: 'hero', order: 1, visible: true },
      { type: 'message', order: 2, visible: true },
      { type: 'calendar', order: 3, visible: true },
      { type: 'gallery', order: 4, visible: true },
      { type: 'entourage', order: 5, visible: true },
      { type: 'schedule', order: 6, visible: true },
      { type: 'venue', order: 7, visible: true },
      { type: 'dressCode', order: 8, visible: true },
      { type: 'gifts', order: 9, visible: true },
      { type: 'faq', order: 10, visible: true },
      { type: 'rsvp', order: 11, visible: true },
      { type: 'closing', order: 12, visible: true },
      { type: 'reveal', order: 13, visible: false },
    ],
  },
  photos: {
    hero: { src: '/images/invite/kat-hero.webp', alt: 'Kat and Jomar walking out of the church under falling petals' },
    backdrop: '/images/invite/kat-backdrop.webp',
    gallery: [
      { src: '/images/invite/kat-pina.webp', alt: 'Their invitation wrapped in embroidered piña with a green wax seal', shape: 'arch' },
      { src: '/images/invite/roses-sampaguita.webp', alt: 'Roses and a sampaguita garland on an old wooden table', shape: 'circle' },
      { src: '/images/invite/garden-party.webp', alt: 'A garden dinner under banderitas and star lanterns', shape: 'capiz' },
      { src: '/images/invite/friends-selfie.webp', alt: 'Friends laughing and taking a selfie at the reception', shape: 'arch' },
    ],
  },
  content: {
    message: {
      text: 'Seven years, two cities, one very patient barkada. We’d love for you to be there when we finally say ‘I do.’',
      from: 'Kat & Jomar, with their families',
    },
    galleryEyebrow: 'our story in pictures',
    entourage: [
      { label: 'principal sponsors', names: ['Mr. & Mrs. Ramon Dizon', 'Mr. & Mrs. Ben Ramos', 'Engr. & Mrs. Carlo Reyes', 'Dr. & Mrs. Paolo Santos', 'Atty. & Mrs. Rey Lim', 'Mr. & Mrs. Jun Uy'] },
      { label: 'best man & maid of honor', names: ['Migs Ramos', 'Steph Dizon'] },
      { label: 'secondary sponsors', names: ['candle: Enzo & Ally', 'veil: Gab & Chloe', 'cord: Luis & Bianca'] },
      { label: 'groomsmen & bridesmaids', names: ['Nico & Danica', 'Rafa & Ella', 'Josh & Jessa', 'Paul & Trish'] },
      { label: 'bearers & flower girls', names: ['ring: Eli', 'coin: Miko', 'bible: Gio', 'flower girls: Sofia & Mia'] },
    ],
    schedule: [
      { time: '3:00pm', title: 'wedding ceremony', detail: 'San Pedro Cathedral' },
      { time: '5:00pm', title: 'photos & cocktails', detail: 'Marco Polo Davao, the garden' },
      { time: '6:30pm', title: 'reception & dinner', detail: 'the grand ballroom' },
      { time: '8:30pm', title: 'first dance & party' },
    ],
    dressCode: {
      name: 'sage & ivory',
      swatches: [
        { label: 'sage', color: 'oklch(0.7 0.05 150)' },
        { label: 'ivory', color: 'oklch(0.97 0.015 95)' },
        { label: 'gold', color: 'var(--foil)' },
        { label: 'forest', color: 'oklch(0.34 0.045 162)' },
      ],
      dos: ['barong or suit', 'long dress or Filipiniana', 'sage, ivory or gold'],
      donts: ['white (that’s Kat’s)', 'shorts or slippers'],
    },
    gifts:
      'Having you there is our greatest gift. If you wish to give, a little something toward our first home would be treasured.',
    faq: [
      { q: 'Is there parking?', a: 'Yes, at the cathedral annex and at Marco Polo Davao. Tell the guard you’re with the Ramos–Dizon wedding.' },
      { q: 'Can I bring a plus-one?', a: 'We’ve saved seats for the names on your invitation. Please RSVP for everyone in your party.' },
      { q: 'What about kids?', a: 'We love your little ones, but we’re keeping it adults-only, except for our entourage.' },
    ],
    closing: 'see you at the altar!',
    afterEvent: {
      text: 'Thank you for praying with us, dancing with us, and staying for the last song. Salamat, from the new Mr. & Mrs.',
      from: 'Kat & Jomar',
    },
  },
}

export const invitations: Record<string, InvitationConfig> = { [bea.slug]: bea, [kat.slug]: kat }

export function getInvitation(slug: string): InvitationConfig | undefined {
  if (isReservedSlug(slug)) return undefined
  const config = invitations[slug.toLowerCase()]
  return config && freshSample(config)
}

/** The sample invitations never go out of date: their dates move forward like the designs' samples. */
export function freshSample(config: InvitationConfig, today: string = pageToday()): InvitationConfig {
  const shift = sampleShift(config.rsvp.deadline.slice(0, 10), undefined, today)
  if (!shift) return config
  const move = (iso: string) => addDays(iso.slice(0, 10), shift) + iso.slice(10)
  const deadline = move(config.rsvp.deadline)
  const [, day, month] = dateLabel(deadline.slice(0, 10)).split(' · ')[1].match(/^(\d+) (\w+)/)!
  return {
    ...config,
    event: { ...config.event, start: move(config.event.start), end: move(config.event.end), dateLabel: dateLabel(move(config.event.start).slice(0, 10)) },
    rsvp: { ...config.rsvp, deadline, deadlineLabel: `${day} ${month[0].toUpperCase()}${month.slice(1)}` },
  }
}

/** Sections hidden once the party is over (FR-49): RSVP closes, logistics go away. */
export const hiddenAfterEvent: SectionType[] = ['countdown', 'calendar', 'schedule', 'venue', 'dressCode', 'notes', 'gifts', 'faq', 'rsvp']

/** Visible sections in order, for the page's current state. */
export function visibleSections(config: InvitationConfig, state: InvitationState) {
  return config.web.sections
    .filter((s) => s.visible && !(state === 'afterEvent' && hiddenAfterEvent.includes(s.type)))
    .sort((a, b) => a.order - b.order)
}

/** The state the dates call for. The dev switcher and ?preview=1 can override it. */
export function stateFromDates(config: InvitationConfig, now: Date): InvitationState {
  const dayAfter = new Date(config.event.end)
  dayAfter.setHours(dayAfter.getHours() + 6)
  if (now > dayAfter) return 'afterEvent'
  if (now > new Date(config.rsvp.deadline)) return 'rsvpClosed'
  return 'live'
}

/** Google Calendar link (FR-55). */
/** "Then the reception: 6:00pm, Marco Polo Davao", for calendars. */
function secondLine({ event: { second: s } }: InvitationConfig) {
  return s ? `Then ${s.label}: ${[s.timeLabel, s.venue.name].filter(Boolean).join(', ')}` : ''
}

/** Text inside an .ics file: commas, semicolons, backslashes and new lines are escaped. */
const icsText = (v: string) => v.replace(/[\\,;]/g, '\\$&').replace(/\r?\n/g, '\\n')

export function googleCalendarUrl(config: InvitationConfig) {
  const fmt = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: config.celebrant.title.includes('’s') ? config.celebrant.title : `${config.celebrant.title}’s ${config.occasion}`,
    dates: `${fmt(config.event.start)}/${fmt(config.event.end)}`,
    location: [config.event.venue.name, config.event.venue.address].filter(Boolean).join(', '),
    details: [secondLine(config), `Your invitation: https://starlitinvites.com/${config.slug}`].filter(Boolean).join('\n'),
  })
  return `https://calendar.google.com/calendar/render?${params}`
}

/** An .ics file for Apple Calendar and others (FR-55). */
export function icsFile(config: InvitationConfig) {
  const fmt = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//starlit invites//EN',
    'BEGIN:VEVENT',
    `UID:${config.slug}@starlitinvites.com`,
    `DTSTAMP:${fmt(new Date().toISOString())}`,
    `DTSTART:${fmt(config.event.start)}`,
    `DTEND:${fmt(config.event.end)}`,
    `SUMMARY:${icsText(config.celebrant.title.includes('’s') ? config.celebrant.title : `${config.celebrant.title}'s ${config.occasion}`)}`,
    `LOCATION:${icsText([config.event.venue.name, config.event.venue.address].filter(Boolean).join(', '))}`,
    ...(config.event.second ? [`DESCRIPTION:${icsText(secondLine(config))}`] : []),
    `URL:https://starlitinvites.com/${config.slug}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')
}

export function mapsUrls(venue: Venue) {
  const q = encodeURIComponent(venue.mapsQuery)
  return {
    // the host's own link wins (it's the exact pin); anything that isn't a web address is ignored
    google: /^https?:\/\//i.test(venue.mapLink?.trim() ?? '') ? venue.mapLink!.trim() : `https://www.google.com/maps/search/?api=1&query=${q}`,
    waze: `https://waze.com/ul?q=${q}&navigate=yes`,
  }
}

/** Download the event as an .ics file (Apple Calendar and others). Call from a click. */
export function downloadIcs(config: InvitationConfig) {
  const url = URL.createObjectURL(new Blob([icsFile(config)], { type: 'text/calendar' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `${config.slug}.ics`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** A template's colours as the site's own CSS tokens, for an element's style (re-colours everything inside). */
export function themeStyle(t: InvitationTheme) {
  return {
    '--paper': t.paper,
    '--background': t.paper,
    '--ink': t.ink,
    '--foreground': t.ink,
    '--primary': t.primary,
    '--ring': t.primary,
    '--foil': t.foil,
    '--kraft': t.kraft,
    '--card': t.card,
    '--popover': t.card,
    '--muted': t.muted,
    '--muted-foreground': t.mutedForeground,
    '--border': t.border,
    '--input': t.border,
  } as React.CSSProperties
}

/* ─── words that depend on the occasion ───────────────────────────────── */

/** Openings, sign-offs and reply texts, so a Christmas party never says "with love from the family". */
export const occasionWords: Record<
  InvitationConfig['occasion'],
  { flap: string; from: string; behindDoors: string; hosts: string; day: 'day' | 'night' }
> = {
  debut: { flap: 'some nights are written in the stars', from: 'with love from the family', behindDoors: 'join us for', hosts: 'the family', day: 'night' },
  wedding: { flap: 'two hearts, one promise', from: 'with love from both families', behindDoors: 'together with their families', hosts: 'the couple', day: 'day' },
  christening: { flap: 'for our little blessing', from: 'with love from the family', behindDoors: 'join us for', hosts: 'the family', day: 'day' },
  birthday: { flap: 'cake, games and good company', from: 'with love from the family', behindDoors: 'join us for', hosts: 'the family', day: 'day' },
  parties: { flap: 'good food, better company', from: 'from your hosts', behindDoors: 'join us for', hosts: 'the hosts', day: 'day' },
}

/** Is this theme colour dark, so the text on it must be light? (themes are written in oklch) */
export const isDark = (oklch: string) => Number(/oklch\(\s*([\d.]+)/.exec(oklch)?.[1] ?? 1) < 0.64

/**
 * For guests abroad: the start in Philippine time and on their own clock.
 * Nothing (null) for guests whose clock already matches the Philippines.
 */
export function timeAbroad(startIso: string, timeZone?: string): string | null {
  const start = new Date(startIso)
  const parts = (tz?: string) => {
    const p = new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'long', hour: 'numeric', minute: '2-digit', hour12: true }).formatToParts(start)
    const get = (t: string) => p.find((x) => x.type === t)?.value ?? ''
    return { day: get('weekday'), time: `${get('hour')}:${get('minute')}${get('dayPeriod').toLowerCase()}` }
  }
  const ph = parts('Asia/Manila')
  const here = parts(timeZone)
  if (ph.day === here.day && ph.time === here.time) return null
  return `${ph.time} Philippine time · ${here.day === ph.day ? '' : `${here.day} `}${here.time} where you are`
}
