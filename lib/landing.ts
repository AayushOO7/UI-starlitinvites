import type { Prices } from '@/lib/pricing'
import type { Occasion } from '@/lib/templates'

// B9 · occasion landing pages (/ph/debut, /ph/christening, /ph/birthday, /ph/wedding, /ph/parties) for ads.
// Everything on the page comes from here (FR-01: later from the category's admin record).
// The testimonials are PLACEHOLDERS: the page marks them as sample reviews until real ones exist.

/** A small mock of a piece of the invitation, drawn on the landing page. */
export type MiniCard =
  | { type: 'list'; heading: string; icon: 'rose' | 'candle' | 'gem' | 'heart' | 'people' | 'gift'; items: string[]; more?: string }
  | { type: 'schedule'; heading: string; items: { time: string; label: string }[] }
  | { type: 'rsvp'; heading: string; rows: { label: string; value: string }[] }
  | { type: 'colours'; heading: string; note: string; colours: string[] }

export type Landing = {
  slug: 'debut' | 'christening' | 'birthday' | 'wedding' | 'parties'
  occasion: Occasion
  /** Singular, for "debut invitations", "made for debuts"… */
  label: string
  /** The design the hero shows. */
  hero: string
  title: { before: string; accent: string; after?: string }
  intro: string
  madeFor: { eyebrow: string; title: string; accent: string; intro: string; features: { title: string; body: string; card: MiniCard }[] }
  formats: { live: string; print: string; reel: string }
  testimonials: { quote: string; name: string; event: string }[]
  faq: { q: string; a: string }[]
  closing: { before: string; accent: string }
  /** Section headings when the default ("what the titas are saying", "questions from parents and titas") doesn't fit. */
  headings?: { stories: string; faq: string }
}

const gcashFaq = (prices: Prices) => [
  {
    q: 'how do I pay?',
    a: 'With GCash: scan our QR, type your order code in the message, then send the screenshot on Messenger. We confirm by hand, usually within 1 hour (8am–10pm).',
  },
  {
    q: 'what if I spot a typo after paying?',
    a: `You get two free fixes within 48 hours. After that a re-render is ₱${prices.rerender}. Details on the Live Invitation itself can be changed anytime, for free.`,
  },
]

export const landings = (prices: Prices): Record<Landing['slug'], Landing> => ({
  debut: {
    slug: 'debut',
    occasion: 'debut',
    label: 'debut',
    hero: 'capiz-at-dusk',
    title: { before: 'an 18th birthday invitation as grand as her ', accent: 'entrance.' },
    intro: 'One link for the whole family GC: an opening that feels like a grand entrance, the 18 roses, candles and treasures, and RSVPs that count themselves.',
    madeFor: {
      eyebrow: 'made for debuts',
      title: 'every tradition, ',
      accent: 'built in.',
      intro: 'The parts of a debut that a plain invitation can’t hold, ready in your design. Each one is optional, and names can wait until the night.',
      features: [
        {
          title: '18 roses, candles & treasures',
          body: 'Three lists the debutante can fill, rename or switch off. Guests see who’s in each one.',
          card: { type: 'list', heading: '18 roses', icon: 'rose', items: ['Rommel Santos (Papa)', 'Lolo Ramon', 'Tito Jun', 'Ninong Carlo'], more: '+14 more' },
        },
        {
          title: 'the cotillion & program',
          body: 'From the grand entrance to the last dance, so titas know when to arrive.',
          card: { type: 'schedule', heading: 'the program', items: [{ time: '5:00pm', label: 'grand entrance' }, { time: '6:30pm', label: 'cotillion' }, { time: '7:00pm', label: '18 roses' }, { time: '8:30pm', label: 'party!' }] },
        },
        {
          title: 'RSVPs with names',
          body: 'Every reply comes with a name and a headcount, so the caterer gets a real number.',
          card: { type: 'rsvp', heading: 'replies so far', rows: [{ label: 'count me in!', value: '86' }, { label: 'I’ll try my best', value: '9' }, { label: 'sending love', value: '4' }] },
        },
        {
          title: 'dress code in colour',
          body: 'Show the colours you’d love to see, not just a word.',
          card: { type: 'colours', heading: 'dress code', note: 'midnight & gold', colours: ['#1f2a4d', '#c5944f', '#f7f1e3'] },
        },
      ],
    },
    formats: {
      live: 'The Live Invitation for the family GC: one tap opens the doors.',
      print: 'A print-ready PDF for lola’s ref door.',
      reel: 'A reel for her stories and the barkada chat.',
    },
    testimonials: [
      { quote: 'The titas kept replaying the opening. Everyone RSVP’d in one night.', name: 'a debutante’s mom', event: 'debut, Quezon City' },
      { quote: 'We printed the PDF for Lola and sent the link to everyone else. So easy.', name: 'a debutante’s ate', event: 'debut, Cebu' },
    ],
    faq: [
      { q: 'do I have to list all 18 roses, candles and treasures?', a: 'No. Each list is optional: fill it in, rename it, switch it off, or keep the names a surprise for the night.' },
      { q: 'can I use my own photos?', a: 'Yes, or none at all. Every frame starts with the design’s animated artwork; swap in her photos whenever you like.' },
      { q: 'how do guests reply?', a: 'They open the link, type their name and tap a reply. No app needed. You see every reply with a name and headcount.' },
      ...gcashFaq(prices),
    ],
    closing: { before: 'her night, her entrance. ', accent: 'your invitation.' },
  },

  christening: {
    slug: 'christening',
    occasion: 'christening',
    label: 'binyag',
    hero: 'sampaguita-morning',
    title: { before: 'a binyag invitation as sweet as the ', accent: 'little one.' },
    intro: 'Church first, then the handaan: one link with the time, the map, the ninongs and ninangs, and RSVPs that count the little guests too.',
    madeFor: {
      eyebrow: 'made for binyags',
      title: 'everything a binyag ',
      accent: 'needs.',
      intro: 'From the ninongs and ninangs to the lunch after the church, it’s all in one place for every tita in the GC.',
      features: [
        {
          title: 'ninong & ninang lists',
          body: 'Thank the godparents by name, right on the invitation. Names are optional.',
          card: { type: 'list', heading: 'our ninongs & ninangs', icon: 'heart', items: ['Ninong Paolo', 'Ninong Rey', 'Ninang Liza', 'Ninang Joy'], more: '+6 more' },
        },
        {
          title: 'church, then handaan',
          body: 'Two stops, one invitation: the ceremony and the lunch, each with its time and map.',
          card: { type: 'schedule', heading: 'the day', items: [{ time: '10:00am', label: 'baptism at the church' }, { time: '12:00nn', label: 'lunch at the house' }, { time: '2:00pm', label: 'photos with baby' }] },
        },
        {
          title: 'little guests counted',
          body: 'Replies come with a name and a headcount, so you know how many plates to set.',
          card: { type: 'rsvp', heading: 'replies so far', rows: [{ label: 'count me in!', value: '42' }, { label: 'I’ll try my best', value: '6' }, { label: 'sending love', value: '3' }] },
        },
        {
          title: 'a soft dress code',
          body: 'Whites and pastels? Say it with colours.',
          card: { type: 'colours', heading: 'dress code', note: 'white & sage', colours: ['#f7f1e3', '#9db39a', '#e9d8c4'] },
        },
      ],
    },
    formats: {
      live: 'The Live Invitation for the family GC and the ninongs’ chat.',
      print: 'A print-ready PDF for the lolas and the church bulletin.',
      reel: 'A reel for stories: baby’s first invitation.',
    },
    testimonials: [
      { quote: 'All the ninangs knew where the lunch was. No more “saan ulit?” in the GC.', name: 'a first-time mom', event: 'binyag, Cebu' },
      { quote: 'Lola loved her printed copy. The young ones loved the link.', name: 'a proud lolo', event: 'binyag, Davao' },
    ],
    faq: [
      { q: 'can I list the ninongs and ninangs?', a: 'Yes, as two lists you can rename. Names are optional, and you can switch the section off.' },
      { q: 'can the invitation show the church and the lunch?', a: 'Yes. Switch on “a second place” and add its time and venue. Guests get a map for each stop.' },
      { q: 'do I need a photo of the baby?', a: 'No. Every frame starts with the design’s artwork. Add baby’s photos only if you want to.' },
      ...gcashFaq(prices),
    ],
    closing: { before: 'a sweet start for the ', accent: 'little one.' },
  },

  birthday: {
    slug: 'birthday',
    occasion: 'birthday',
    label: 'birthday',
    hero: 'banderitas-sa-bakuran',
    title: { before: 'a birthday invitation as fun as the ', accent: 'party.' },
    intro: 'Banderitas, balloons and one link for the whole barkada of titas: the time, the place, the theme, and RSVPs that count kids and grown-ups.',
    madeFor: {
      eyebrow: 'made for birthdays',
      title: 'all the ',
      accent: 'fun bits.',
      intro: 'For 1st and 7th birthdays and every kids’ party in between, the details parents ask about are right there.',
      features: [
        {
          title: 'the party program',
          body: 'Games, pabitin, cake: let guests know what to look forward to.',
          card: { type: 'schedule', heading: 'party program', items: [{ time: '2:00pm', label: 'welcome & games' }, { time: '3:00pm', label: 'pabitin!' }, { time: '4:00pm', label: 'cake & candles' }] },
        },
        {
          title: 'headcounts that add up',
          body: 'Every reply has a name and how many are coming, so the loot bags are enough.',
          card: { type: 'rsvp', heading: 'replies so far', rows: [{ label: 'count me in!', value: '31' }, { label: 'I’ll try my best', value: '5' }, { label: 'sending love', value: '2' }] },
        },
        {
          title: 'a theme in colour',
          body: 'Superhero, princess, fiesta? Show the colours, the kids will do the rest.',
          card: { type: 'colours', heading: 'party colours', note: 'bright & comfy', colours: ['#d4a62a', '#c0533a', '#4f7f5c', '#5b8fd1'] },
        },
        {
          title: 'a countdown to cake',
          body: 'The invitation counts down the days. The kids will ask anyway.',
          card: { type: 'list', heading: 'days to go', icon: 'gem', items: ['53 days', '12 hours', 'bring your party hats!'] },
        },
      ],
    },
    formats: {
      live: 'The Live Invitation for the class GC and the family chat.',
      print: 'A print-ready PDF for the classroom and lola.',
      reel: 'A reel for stories, balloons and all.',
    },
    testimonials: [
      { quote: 'The class GC loved it. Every parent replied with how many kids were coming.', name: 'a busy mom of two', event: '7th birthday, Pampanga' },
      { quote: 'Done during merienda, sent before dinner.', name: 'a proud tita', event: '1st birthday, Laguna' },
    ],
    faq: [
      { q: 'is it only for 1st and 7th birthdays?', a: 'No. The design works for any kids’ party: change the line under the name to any age.' },
      { q: 'can guests say how many kids are coming?', a: 'Yes. Each reply counts grown-ups and kids separately, so you know how many plates and loot bags to prepare.' },
      { q: 'can I use the birthday kid’s photo?', a: 'Yes, or keep the design’s balloons and banderitas. No photo is required.' },
      ...gcashFaq(prices),
    ],
    closing: { before: 'balloons up, ', accent: 'invites out.' },
  },

  wedding: {
    slug: 'wedding',
    occasion: 'wedding',
    label: 'wedding',
    hero: 'pina-and-promise',
    title: { before: 'a wedding invitation as timeless as your ', accent: 'vows.' },
    intro: 'One elegant link for both families: the ceremony, the reception, the entourage and sponsors, and RSVPs you can trust for the seating plan.',
    madeFor: {
      eyebrow: 'made for weddings',
      title: 'everything both families ',
      accent: 'ask about.',
      intro: 'The entourage, the principal sponsors, the ceremony and the reception: all in one place, beautifully.',
      features: [
        {
          title: 'entourage & principal sponsors',
          body: 'Two lists you can rename and fill in. Names are optional.',
          card: { type: 'list', heading: 'principal sponsors', icon: 'people', items: ['Mr. & Mrs. Reyes', 'Mr. & Mrs. Cruz', 'Mr. & Mrs. Dela Cruz'], more: '+5 more pairs' },
        },
        {
          title: 'ceremony to reception',
          body: 'The day at a glance, with a map for each stop.',
          card: { type: 'schedule', heading: 'the day', items: [{ time: '3:00pm', label: 'ceremony' }, { time: '5:00pm', label: 'cocktails' }, { time: '6:00pm', label: 'reception' }] },
        },
        {
          title: 'RSVPs for the seating plan',
          body: 'Each reply has a name and a headcount, ready for the coordinator.',
          card: { type: 'rsvp', heading: 'replies so far', rows: [{ label: 'count me in!', value: '148' }, { label: 'I’ll try my best', value: '12' }, { label: 'sending love', value: '9' }] },
        },
        {
          title: 'the motif, in colour',
          body: 'Sage and ivory? Show guests exactly what to wear.',
          card: { type: 'colours', heading: 'dress code', note: 'sage & ivory', colours: ['#9db39a', '#f3ecdf', '#c5944f'] },
        },
      ],
    },
    formats: {
      live: 'The Live Invitation for both families’ GCs.',
      print: 'A print-ready PDF for formal copies and the lolas.',
      reel: 'A reel for your save-the-date posts.',
    },
    testimonials: [
      { quote: 'Our coordinator used the RSVP list for the seating plan. So much less stress.', name: 'a bride', event: 'wedding, Davao' },
      { quote: 'Both families shared the same link. No more ten versions of the details.', name: 'a groom', event: 'wedding, Tagaytay' },
    ],
    faq: [
      { q: 'can I list the entourage and principal sponsors?', a: 'Yes, as lists you can rename. Names are optional, and you can switch the section off.' },
      { q: 'can we change the details after sending?', a: 'Yes. Time, venue and message on the Live Invitation can be updated anytime, for free; guests always see the latest.' },
      { q: 'do we need prenup photos?', a: 'No. Every frame starts with the design’s artwork. Add your photos only if you want to.' },
      ...gcashFaq(prices),
    ],
    closing: { before: 'one link, two families, ', accent: 'one celebration.' },
  },

  parties: {
    slug: 'parties',
    occasion: 'parties',
    label: 'party',
    hero: 'parol-nights',
    title: { before: 'a party invitation the whole barkada says ', accent: '“game!”', after: ' to.' },
    intro: 'Christmas parties, house blessings, reunions, despedidas and every handaan in between: one link with the time, the place, the program and RSVPs that count heads.',
    madeFor: {
      eyebrow: 'made for parties & holidays',
      title: 'any excuse ',
      accent: 'to gather.',
      intro: 'From the office Christmas party to lola’s house blessing, the details guests ask about are right on the invitation.',
      features: [
        {
          title: 'the night’s program',
          body: 'Dinner, games, the Kris Kringle exchange: everyone knows when the fun starts.',
          card: { type: 'schedule', heading: 'the program', items: [{ time: '6:00pm', label: 'dinner is served' }, { time: '7:30pm', label: 'games & raffle' }, { time: '8:30pm', label: 'Kris Kringle exchange' }] },
        },
        {
          title: 'who’s bringing what',
          body: 'Guests can leave a note with their reply, so the potluck sorts itself out.',
          card: { type: 'list', heading: 'notes with the replies', icon: 'gift', items: ['Tita Liza: leche flan', 'Kuya Migs: lechon belly', 'the Cruz family: pancit'], more: '+8 more notes' },
        },
        {
          title: 'headcounts that add up',
          body: 'Every reply has a name and how many are coming, so there’s enough food (and chairs).',
          card: { type: 'rsvp', heading: 'replies so far', rows: [{ label: 'count me in!', value: '38' }, { label: 'I’ll try my best', value: '7' }, { label: 'sending love', value: '5' }] },
        },
        {
          title: 'a theme in colour',
          body: 'Red & green, all white, or come as you are: show it with colours.',
          card: { type: 'colours', heading: 'dress code', note: 'red, green or gold', colours: ['#a83a32', '#3f6b4e', '#c5944f'] },
        },
      ],
    },
    formats: {
      live: 'The Live Invitation for the barkada, office or family GC.',
      print: 'A print-ready PDF for the bulletin board or lola’s copy.',
      reel: 'A reel for stories, so nobody forgets the date.',
    },
    testimonials: [
      { quote: 'Our office Christmas party finally had one link with everything. Even the boss RSVP’d.', name: 'an office party organizer', event: 'Christmas party, Makati' },
      { quote: 'The whole clan replied in one weekend for the house blessing. Lola was so happy.', name: 'a new homeowner', event: 'house blessing, Antipolo' },
    ],
    faq: [
      { q: 'which parties is it for?', a: 'Christmas parties and house blessings have their own designs now, and they work for reunions, despedidas, Noche Buena and any handaan: change the title and the line under it.' },
      { q: 'can guests tell me what they’ll bring?', a: 'Yes. Every reply can include a short note, so potluck plans and gift lists show up with the names.' },
      { q: 'can I change the details after sending?', a: 'Yes. The time, venue and message on the Live Invitation can be updated anytime, for free; guests always see the latest.' },
      ...gcashFaq(prices),
    ],
    closing: { before: 'any excuse to gather, ', accent: 'beautifully sent.' },
    headings: { stories: 'what the hosts are saying.', faq: 'questions from party hosts.' },
  },
})

export const landingSlugs: Landing['slug'][] = ['debut', 'christening', 'birthday', 'wedding', 'parties']
export const hasLanding = (slug: string): slug is Landing['slug'] => (landingSlugs as string[]).includes(slug)
