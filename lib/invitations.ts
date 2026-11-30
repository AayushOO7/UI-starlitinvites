// Live Invitations (mock data). One config object drives a whole guest page at /<slug>:
// which opener and reveal it uses, the ambient particles, music, and which sections show in
// which order. Later this comes from the template's `web` definition in Payload (docs/plan.md §5),
// merged with the host's details from the order.

/** Slugs a Live Invitation can never use, so /[slug] never catches site routes (FR-23). */
export const reservedSlugs = ['ph', 'us', 'ca', 'uk', 'es', 'it', 'o', 'admin', 'api'] as const

export function isReservedSlug(slug: string) {
  return (reservedSlugs as readonly string[]).includes(slug.toLowerCase())
}

export type OpenerType = 'envelope' // starry sky, clouds + dove and gift wrap come later (FR-53)
export type RevealType = 'scratch' // calligraphy write-on and tap-to-unwrap come later
export type ParticleStyle = 'stars' | 'petals' | 'snow' | 'none'

export type SectionType =
  | 'reveal'
  | 'hero'
  | 'countdown'
  | 'message'
  | 'gallery'
  | 'debutLists'
  | 'schedule'
  | 'venue'
  | 'dressCode'
  | 'gifts'
  | 'faq'
  | 'rsvp'
  | 'closing'

export type SectionConfig = { type: SectionType; order: number; visible: boolean }

/** The page's modes. "live" is the normal page guests see. */
export type InvitationState = 'live' | 'password' | 'rsvpClosed' | 'afterEvent' | 'preview'

export type PhotoShape = 'arch' | 'circle' | 'capiz'

export type InvitationConfig = {
  slug: string
  occasion: 'debut' | 'christening' | 'birthday' | 'wedding'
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
    venue: { name: string; address: string; mapsQuery: string }
  }
  rsvp: { deadline: string; deadlineLabel: string; maxPartySize: number; hostContact: string }
  /** Optional page password (FR-45, FR-57), switched on by the host in the dashboard. */
  password: { enabled: boolean; value: string }
  web: {
    opener: OpenerType
    reveal: RevealType
    particles: ParticleStyle
    /** `src: null` plays the built-in placeholder melody until real tracks exist. */
    music: { enabled: boolean; src: string | null; title: string }
    sections: SectionConfig[]
  }
  photos: {
    hero: { src: string; alt: string }
    /** A tiny blurred copy of the hero for the desktop backdrop. */
    backdrop: string
    gallery: { src: string; alt: string; shape: PhotoShape }[]
  }
  content: {
    message: { text: string; from: string }
    lists: { key: 'roses' | 'candles' | 'treasures'; label: string; intro: string; names: string[] }[]
    schedule: { time: string; title: string; detail?: string }[]
    dressCode: { name: string; swatches: { label: string; color: string }[]; dos: string[]; donts: string[] }
    gifts: string
    faq: { q: string; a: string }[]
    closing: string
    afterEvent: { text: string; from: string }
  }
}

const bea: InvitationConfig = {
  slug: 'bea-debut-2027',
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
    dateLabel: 'saturday · 14 february 2027',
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
    opener: 'envelope',
    reveal: 'scratch',
    particles: 'stars',
    music: { enabled: true, src: null, title: 'a little music-box waltz' },
    sections: [
      { type: 'reveal', order: 1, visible: true },
      { type: 'hero', order: 2, visible: true },
      { type: 'countdown', order: 3, visible: true },
      { type: 'message', order: 4, visible: true },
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
      { src: '/images/invite/bea-roses.webp', alt: 'Red and blush roses with a sampaguita garland on an old table', shape: 'capiz' },
      { src: '/images/invite/bea-friends.webp', alt: 'Bea’s friends laughing and taking a selfie', shape: 'arch' },
      { src: '/images/invite/bea-garden.webp', alt: 'A garden dinner under banderitas and star lanterns', shape: 'capiz' },
    ],
  },
  content: {
    message: {
      text: 'Eighteen years of Bea: her first steps in Lola’s sala, a thousand videoke nights, and now this. Come dance with us, and bring your loudest cheer.',
      from: 'Rommel & Grace Santos',
    },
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

export const invitations: Record<string, InvitationConfig> = { [bea.slug]: bea }

export function getInvitation(slug: string): InvitationConfig | undefined {
  if (isReservedSlug(slug)) return undefined
  return invitations[slug.toLowerCase()]
}

/** Sections hidden once the party is over (FR-49): RSVP closes, logistics go away. */
export const hiddenAfterEvent: SectionType[] = ['countdown', 'schedule', 'venue', 'dressCode', 'gifts', 'faq', 'rsvp']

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
export function googleCalendarUrl(config: InvitationConfig) {
  const fmt = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${config.celebrant.firstName}’s ${config.occasion}`,
    dates: `${fmt(config.event.start)}/${fmt(config.event.end)}`,
    location: `${config.event.venue.name}, ${config.event.venue.address}`,
    details: `Your invitation: https://starlitinvites.com/${config.slug}`,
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
    `SUMMARY:${config.celebrant.firstName}'s ${config.occasion}`,
    `LOCATION:${config.event.venue.name}\\, ${config.event.venue.address.replace(/,/g, '\\,')}`,
    `URL:https://starlitinvites.com/${config.slug}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')
}

export function mapsUrls(config: InvitationConfig) {
  const q = encodeURIComponent(config.event.venue.mapsQuery)
  return {
    google: `https://www.google.com/maps/search/?api=1&query=${q}`,
    waze: `https://waze.com/ul?q=${q}&navigate=yes`,
  }
}
