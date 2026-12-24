import { formatPeso, saving, separately, type Prices } from '@/lib/pricing'

// B11 · help content: the FAQ (answers from the FR doc's business rules) and the legal pages'
// outlines (headings + placeholder text until the final, reviewed wording exists).

export type FaqTopic = { id: string; label: string; items: { id: string; q: string; a: string }[] }

export const faqTopics = (prices: Prices): FaqTopic[] => [
  {
    id: 'prices',
    label: 'prices & the set',
    items: [
      {
        id: 'complete-set',
        q: 'what’s in the complete set?',
        a: `One design in every format for ₱${prices.complete}: the Live Invitation (one link with an opening, music, map and RSVP), the invitation image (feed 4:5 + story 9:16), a 15–30 second reel with music, and a print-ready 5×7 PDF. Bought separately it would be ₱${separately(prices)}, so you save ₱${saving(prices)}. These are launch prices.`,
      },
      {
        id: 'single',
        q: 'can I buy just one piece?',
        a: `Yes, at checkout: the Live Invitation ₱${prices.live}, the image ₱${prices.image} or the reel ₱${prices.reel}. The image and reel are files only: no invitation page and no RSVP, and they carry a small “made with starlitinvites.com” credit instead of a QR code.`,
      },
      {
        id: 'rsvp-plus',
        q: 'what is RSVP Plus?',
        a: `Extra tools for your guest list: headcounts per part of the day, your own RSVP questions, “who hasn’t replied”, reminder messages and a CSV export. It’s +₱${prices.rsvpPlus} at checkout (₱${prices.rsvpPlusLater} if you add it later), and only with the Live Invitation.`,
      },
      {
        id: 'custom-touch',
        q: 'can you make changes to a design for me?',
        a: `Yes, with a Custom Touch, from ₱${formatPeso(prices.customFrom)}: colours, extra pages, special requests. We arrange it with you on Messenger.`,
      },
    ],
  },
  {
    id: 'gcash',
    label: 'paying with GCash',
    items: [
      {
        id: 'how-to-pay',
        q: 'how do I pay?',
        a: 'Scan our GCash QR (or upload it from your gallery), enter the exact amount, and type your order code in the GCash message. Then tap “I’ve paid: send screenshot on Messenger” and send us the receipt. It’s GCash only for now.',
      },
      {
        id: 'confirm-time',
        q: 'how long until my payment is confirmed?',
        a: 'Usually within 1 hour, from 8am to 10pm PH time. We check every payment by hand. If you pay late at night, we confirm it after 8am.',
      },
      {
        id: 'wrong-amount',
        q: 'what if I sent the wrong amount?',
        a: 'We’ll tell you on Messenger. If it’s short, your order page lets you pay just the difference. If you paid too much, we refund the extra to your GCash.',
      },
      {
        id: 'expired',
        q: 'my order expired. What now?',
        a: 'Orders are held for 24 hours without payment. Your design stays saved, so you can start the payment again anytime.',
      },
      {
        id: 'refunds',
        q: 'can I get a refund?',
        a: 'If your files fail to render, or aren’t delivered within 24 hours of your confirmed payment, you get a full refund. Once your files are downloaded there are no refunds, but you get two free fixes within 48 hours.',
      },
    ],
  },
  {
    id: 'delivery',
    label: 'delivery & downloads',
    items: [
      {
        id: 'how-soon',
        q: 'how soon are my files ready?',
        a: 'About 3 minutes after we confirm your payment. Your Live Invitation goes live at the same time.',
      },
      {
        id: 'how-long-download',
        q: 'how long can I download them?',
        a: 'For 90 days from your order page. After that we can make them again for you, as long as the order still exists.',
      },
      {
        id: 'find-order',
        q: 'where do I find my order?',
        a: 'Your private order link is in your Messenger chat with us. Lost it? Use “find my order” with your order code and mobile number. No account or password needed.',
      },
      {
        id: 'in-app',
        q: 'downloads don’t work inside Messenger',
        a: 'Some in-app browsers block downloads. Tap ⋯ and choose “open in browser” (Chrome or Safari), or copy your order link and paste it there.',
      },
    ],
  },
  {
    id: 'edits',
    label: 'edits & fixes',
    items: [
      {
        id: 'edit-after',
        q: 'can I change things after paying?',
        a: `Your Live Invitation details (time, venue, message, program, photos) can be changed anytime from your dashboard, for free. For the image, reel and PDF you get two free fixes within 48 hours; after that each re-render is ₱${prices.rerender}.`,
      },
      {
        id: 'name-date',
        q: 'what if the name or date changes?',
        a: 'Message us on Messenger and we’ll update it with you, since it also changes your files and sometimes your link.',
      },
    ],
  },
  {
    id: 'rsvp',
    label: 'RSVP & guests',
    items: [
      {
        id: 'app',
        q: 'do guests need an app or an account?',
        a: 'Never. They open the link (or scan the QR on your files), type their name and tap a reply. It works in the Messenger browser too.',
      },
      {
        id: 'change-reply',
        q: 'can a guest change their reply?',
        a: 'Yes, anytime before your RSVP deadline. You can also add or edit replies yourself, like when lola answers by phone.',
      },
      {
        id: 'who-sees',
        q: 'who can see the guest list?',
        a: 'Only you, from your dashboard. You can choose to show “who’s coming” to guests; it’s off by default.',
      },
      {
        id: 'after-event',
        q: 'what happens after the party?',
        a: 'Your page switches to a thank-you message. It goes private 60 days after the event, and its photos are removed then.',
      },
    ],
  },
  {
    id: 'printing',
    label: 'printing',
    items: [
      {
        id: 'how-print',
        q: 'how do I print the PDF?',
        a: 'It’s 5×7 inches with bleed. Print at 100% (“actual size”) on 250–300 gsm cardstock, then trim at the corner marks. Most print shops can do it the same day.',
      },
      {
        id: 'qr',
        q: 'does the printed card have a QR code?',
        a: 'Yes, when your order includes the Live Invitation: guests scan it to open the invitation and RSVP. File-only orders have a small credit instead.',
      },
    ],
  },
  {
    id: 'privacy',
    label: 'privacy',
    items: [
      {
        id: 'public',
        q: 'is my invitation page public?',
        a: 'Only people with the link can find it: it’s hidden from search engines, and you can add a password from your dashboard.',
      },
      {
        id: 'photos',
        q: 'what happens to my photos?',
        a: 'The originals you upload are deleted 30 days after delivery. Photos on your Live Invitation are removed when the page goes private, 60 days after the event.',
      },
      {
        id: 'data-law',
        q: 'how do you protect my data?',
        a: 'We follow the Philippine Data Privacy Act of 2012 (RA 10173). See our privacy policy for what we collect and your rights.',
      },
    ],
  },
]

export type LegalPage = {
  slug: 'terms' | 'refunds' | 'privacy'
  title: string
  intro: string
  /** Plain-language summary of the rules that already apply (from the FR doc). */
  inShort: string[]
  sections: { id: string; heading: string; covers: string }[]
}

export const legalPages = (prices: Prices): Record<LegalPage['slug'], LegalPage> => ({
  terms: {
    slug: 'terms',
    title: 'terms of use',
    intro: 'The rules for using Starlit Invites: making a design, ordering, paying and sharing your invitation.',
    inShort: [
      `The complete set is ₱${prices.complete}; single pieces and add-ons are listed at checkout. Prices are launch prices.`,
      'You pay with GCash; we confirm by hand, usually within 1 hour (8am–10pm PH time).',
      `Two free fixes within 48 hours of delivery, then ₱${prices.rerender} per re-render.`,
      'Your order link is private: anyone with it can open your order, so share it carefully.',
    ],
    sections: [
      { id: 'who-we-are', heading: 'who we are', covers: 'the business behind Starlit Invites and how to reach us.' },
      { id: 'using', heading: 'using Starlit Invites', covers: 'who can use the service and what it includes.' },
      { id: 'orders', heading: 'orders and payment', covers: 'how orders, order codes, GCash payment and confirmation work, and the 24-hour hold.' },
      { id: 'your-content', heading: 'your content', covers: 'the names, photos and words you add, and that you have the right to use them.' },
      { id: 'live-page', heading: 'your Live Invitation page', covers: 'how long the page stays live, thank-you mode and archiving 60 days after the event.' },
      { id: 'fixes', heading: 'fixes and re-renders', covers: 'the two free fixes within 48 hours and paid re-renders after that.' },
      { id: 'acceptable-use', heading: 'acceptable use', covers: 'what can’t be put on an invitation page.' },
      { id: 'liability', heading: 'our responsibility', covers: 'what we’re responsible for, and the limits of it.' },
      { id: 'changes', heading: 'changes to these terms', covers: 'how and when we update this page.' },
      { id: 'contact', heading: 'contact', covers: 'how to reach us on Messenger.' },
    ],
  },
  refunds: {
    slug: 'refunds',
    title: 'refund policy',
    intro: 'When you can get your money back, and how we send it.',
    inShort: [
      'Full refund if your files fail to render, or aren’t delivered within 24 hours of your confirmed payment.',
      'No refunds once your files are downloaded; you get two free fixes within 48 hours instead.',
      'Paid too much? We refund the difference. Paid too little? You can pay just the difference.',
      'Refunds go back to your GCash, sent by hand.',
    ],
    sections: [
      { id: 'full-refund', heading: 'when you get a full refund', covers: 'failed renders and late delivery (24 hours after confirmed payment).' },
      { id: 'no-refund', heading: 'when we can’t refund', covers: 'downloaded files and change-of-mind requests.' },
      { id: 'amounts', heading: 'short and extra payments', covers: 'paying the difference, and refunds of overpayments.' },
      { id: 'how-paid', heading: 'how refunds are sent', covers: 'GCash refunds, sent by hand, and how long they take.' },
      { id: 'custom-touch', heading: 'Custom Touch orders', covers: 'refunds for custom design work arranged on Messenger.' },
      { id: 'contact', heading: 'asking for a refund', covers: 'how to ask on Messenger, with your order code.' },
    ],
  },
  privacy: {
    slug: 'privacy',
    title: 'privacy policy',
    intro: 'How we collect, use and protect personal information, in line with the Philippine Data Privacy Act of 2012 (Republic Act No. 10173) and its implementing rules.',
    inShort: [
      'We ask only for what your order needs: your name and mobile number (email is optional).',
      'Guests share a name, their reply and a note when they RSVP; only you see the list by default.',
      'Uploaded photos are deleted 30 days after delivery; your page goes private 60 days after the event.',
      'Invitation pages are hidden from search engines and can have a password.',
      'You have the rights given by RA 10173: to be informed, to access, to correct, to object and to have data erased.',
    ],
    sections: [
      { id: 'ra-10173', heading: 'the Data Privacy Act (RA 10173)', covers: 'the law we follow and how it applies to Starlit Invites.' },
      { id: 'what-we-collect', heading: 'what we collect', covers: 'order details, the content of your invitation, and guests’ RSVP replies.' },
      { id: 'why', heading: 'why we collect it', covers: 'making your files, confirming payments, running your page and helping you on Messenger.' },
      { id: 'guests', heading: 'your guests’ information', covers: 'what guests share when they RSVP, who sees it, and consent.' },
      { id: 'how-long', heading: 'how long we keep it', covers: 'photos (30 days after delivery), pages (60 days after the event), downloads (90 days).' },
      { id: 'sharing', heading: 'who we share it with', covers: 'the services that host and deliver your invitation, and never selling your data.' },
      { id: 'your-rights', heading: 'your rights under RA 10173', covers: 'access, correction, objection, erasure, data portability, and complaints to the National Privacy Commission.' },
      { id: 'security', heading: 'how we protect it', covers: 'private links, passwords, and how we secure stored data.' },
      { id: 'contact', heading: 'contact our data protection officer', covers: 'how to send a privacy request.' },
    ],
  },
})

export const legalSlugs: LegalPage['slug'][] = ['terms', 'refunds', 'privacy']
