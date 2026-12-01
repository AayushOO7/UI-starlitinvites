import { prices } from '@/lib/pricing'
import { templatesFor } from '@/lib/templates'
export type Occasion = {
  slug: string
  name: string
  local: string
  note: string
  /** How many designs this group has (counted from lib/templates.ts). */
  designs: number
  image: string
  alt: string
  /** The kinds of celebrations in this group (sub-categories). */
  types: string[]
}

// Occasion groups (founder, 2026-11-30): the launch four plus parties & holidays, each with
// sub-types, in the style of Greetings Island's grouped catalog. Slugs match /ph/<slug>.
export const occasions: Occasion[] = [
  {
    slug: 'debut',
    name: 'Debut',
    local: '18th birthday',
    note: '18 roses, 18 candles, 18 treasures',
    designs: templatesFor('debut').length,
    image: '/images/occasion-debut.png',
    alt: 'A debutante in a pink gown laughing as she dances with her father',
    types: ['debut', 'cotillion & grand entrance', 'debut save the date'],
  },
  {
    slug: 'wedding',
    name: 'Weddings',
    local: 'kasal, and everything before it',
    note: 'with the entourage and principal sponsors',
    designs: templatesFor('wedding').length,
    image: '/images/occasion-wedding.png',
    alt: 'A bride and groom in a piña barong walking out of church under falling petals',
    types: ['wedding', 'save the date', 'engagement party', 'bridal shower', 'despedida de soltera', 'anniversary & vow renewal'],
  },
  {
    slug: 'christening',
    name: 'Baby & binyag',
    local: 'christening and little ones',
    note: 'for the ninongs, ninangs, and every tita',
    designs: templatesFor('christening').length,
    image: '/images/occasion-binyag.png',
    alt: 'A baby in a white embroidered christening gown held by her mother in a stone church',
    types: ['binyag / christening', 'baby shower', 'gender reveal', 'baby dedication'],
  },
  {
    slug: 'birthday',
    name: 'Birthdays',
    local: '1st and 7th, all the way to lola’s 80th',
    note: 'balloons, banderitas, and a lot of spaghetti',
    designs: templatesFor('birthday').length,
    image: '/images/occasion-birthday.png',
    alt: 'A little girl blowing out birthday candles surrounded by cousins under colorful bunting',
    types: ['1st birthday', '7th birthday', 'kids’ party', 'milestone birthday (30th, 50th, 60th)'],
  },
  {
    slug: 'parties',
    name: 'Parties & holidays',
    local: 'any excuse to gather',
    note: 'from the barkada to the whole barangay',
    designs: templatesFor('parties').length,
    image: '/images/reel-3.png',
    alt: 'A garden party at night under banderitas and star lanterns',
    types: [
      'housewarming & house blessing',
      'barkada / friends’ night',
      'Christmas party',
      'Noche Buena',
      'New Year / Media Noche',
      'Kris Kringle exchange gift',
      'despedida (farewell)',
      'welcome home / balikbayan',
      'family & class reunion',
      'fiesta',
      'graduation party',
      'retirement',
    ],
  },
]

/** Popular quick picks shown as big tappable rows (Greetings Island style). */
export const quickOccasions = [
  { label: 'Christmas party', group: 'parties' },
  { label: 'housewarming & house blessing', group: 'parties' },
  { label: 'save the date', group: 'wedding' },
  { label: 'baby shower', group: 'christening' },
  { label: 'despedida', group: 'parties' },
  { label: 'family & class reunion', group: 'parties' },
  { label: 'New Year / Media Noche', group: 'parties' },
  { label: 'milestone birthday', group: 'birthday' },
] as const

// Greeting cards are a separate product line, later (docs/plan.md decision log).
export const comingSoon = ['thank-you cards', 'greeting cards']

// Honest counts, straight from the templates that exist.
export const totalDesigns = occasions.reduce((sum, o) => sum + o.designs, 0)

export function designCount(n: number) {
  return `${n} ${n === 1 ? 'design' : 'designs'}`
}

/** "2 designs", or "new" for a group whose first designs are still being made. */
export function occasionBadge(o: Occasion) {
  return o.designs > 0 ? designCount(o.designs) : 'new'
}

export const steps = [
  {
    title: 'choose',
    body: 'Browse by occasion and pick a design that feels like you. Every one comes as a complete matching set.',
    aside: designCount(totalDesigns),
  },
  {
    title: 'personalize',
    body: 'Type your names, date and venue right on the design. What you see is exactly what your guests get.',
    aside: 'about 10 minutes',
  },
  {
    title: 'pay with GCash',
    body: 'Scan our GCash QR, then send the screenshot on Messenger. We check every payment by hand, 8am to 10pm.',
    aside: 'usually confirmed within 1 hour',
  },
  {
    title: 'share',
    body: 'Send the Live Invitation link to the family GC, post the image, drop the reel in your stories, and print the PDF for lola. Then watch the RSVPs roll in.',
    aside: 'same day',
  },
] as const

export const stories = [
  {
    quote:
      'We sent the link to the family GC, then printed the PDF for Lola Cora. It’s still taped to her ref.',
    name: 'Trish Manalo',
    event: "Bea's debut",
    place: 'Marikina',
    image: '/images/story-lola.png',
    alt: 'A grandmother smiling at a printed invitation while her granddaughter shows her a phone',
  },
  {
    quote:
      'Our titas in Dubai and Toronto RSVP’d before the ninongs here did. The QR code at the reception was genius.',
    name: 'Marco & Jen Dizon',
    event: "Baby Eli's binyag",
    place: 'Cebu City',
    image: '/images/story-family.png',
    alt: 'A young couple with their baby surrounded by laughing relatives at a christening',
  },
  {
    quote:
      'I made it on my phone during lunch break, paid with GCash, and the link was in our GC before merienda.',
    name: 'Kat Ramos',
    event: 'Kat & Jomar’s wedding',
    place: 'Davao',
    image: '/images/story-guests.png',
    alt: 'Wedding guests laughing and taking a selfie at a reception table',
  },
] as const

export const faqs = [
  {
    q: 'Can I still edit after I pay?',
    a: `Yes. Your Live Invitation details can be edited anytime, right up to the party. For the image, reel and PDF you get two free fixes within 48 hours. After that, each re-render is ₱${prices.rerender}.`,
  },
  {
    q: 'How does paying with GCash work?',
    a: 'Scan our GCash QR, enter the exact amount and type your order code in the GCash message. Then tap “I’ve paid” to send the screenshot to us on Messenger. We check every payment by hand and usually confirm within 1 hour, 8am to 10pm PH time. It’s GCash only for now.',
  },
  {
    q: 'How long does it take?',
    a: 'Most people finish personalizing in about 10 minutes. Once we confirm your payment, your files are ready in about 3 minutes. A Custom Touch design usually takes 2 to 3 days.',
  },
  {
    q: 'Can lola get a printed copy?',
    a: 'Of course. Every complete set includes a 5×7 print-ready PDF with bleed, so any print shop or the computer shop near you can print it on nice card stock. It even has a QR code that opens your Live Invitation.',
  },
  {
    q: 'How do guests RSVP?',
    a: 'They open your Live Invitation from the link or scan the QR code on your files. No app, no account. They tap yes, maybe or can’t make it, and you see the guest list update live.',
  },
  {
    q: 'What if I need help?',
    a: 'Message us on Messenger. Real people (hello, it’s us) reply every day from 8am to 10pm.',
  },
] as const

export const messengerUrl = 'https://m.me/starlitinvites'

// Payment details shown on the pay page (B5). PLACEHOLDERS: the founder fills in the real GCash
// account name and the Viber number before launch (never commit personal details until then).
export const gcashAccountName = 'S•••••• I. (Starlit Invites)'
export const viberNumber = '+639000000000'
export const viberLabel = '0900 000 0000'
