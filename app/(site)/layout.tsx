import { Analytics } from '@vercel/analytics/next'
import { getCatalog } from '@/lib/catalog-server'
import { phToday } from '@/lib/dates'
import type { Metadata, Viewport } from 'next'
import { Fraunces, Hanken_Grotesk, Pinyon_Script } from 'next/font/google'
import './globals.css'

const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-fraunces',
  axes: ['SOFT', 'WONK', 'opsz'],
  style: ['normal', 'italic'],
  display: 'swap',
})

// Script lettering for names on Live Invitations only (not preloaded, so other pages don't pay for it).
const script = Pinyon_Script({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-pinyon',
  display: 'swap',
  preload: false,
})

const hanken = Hanken_Grotesk({
  subsets: ['latin'],
  variable: '--font-hanken',
  display: 'swap',
})

// Icons come from the file conventions app/icon.svg and app/apple-icon.tsx.
export async function generateMetadata(): Promise<Metadata> {
  const { prices } = await getCatalog()
  return {
  metadataBase: new URL('https://starlitinvites.com'),
  title: 'starlit invites · live invitations for Filipino celebrations',
  description:
    `One design, the whole set: a Live Invitation your guests open from one link, plus the image, a reel for Messenger and Viber, and a print-ready PDF. Complete set ₱${prices.complete}, pay with GCash.`,
  generator: 'v0.app',
  openGraph: {
    title: 'starlit invites · the party starts the moment they open it',
    description:
      'Live Invitations with RSVP, plus a matching image, reel and print PDF for debuts, binyag, birthdays and weddings.',
    images: ['/images/hero-suite.png'],
  },
  }
}

// Pages are remade every hour, so sample dates, countdowns, seasons and "today" never go stale.
// A change in the admin remakes them straight away.
export const revalidate = 3600

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#f4ece0',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" data-today={phToday()} className={`${fraunces.variable} ${hanken.variable} ${script.variable}`}>
      <body className="antialiased">
        {children}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
