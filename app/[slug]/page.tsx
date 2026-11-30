import type { Metadata, Viewport } from 'next'
import { notFound } from 'next/navigation'
import { LiveInvitation } from '@/components/live-invitation/live-invitation'
import { getInvitation, invitations } from '@/lib/invitations'

// A guest's Live Invitation at starlitinvites.com/<slug> (B2). Reserved words (market codes,
// o, admin, api) never resolve here: getInvitation() refuses them, so they 404.

type Props = { params: Promise<{ slug: string }> }

export function generateStaticParams() {
  return Object.keys(invitations).map((slug) => ({ slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const config = getInvitation(slug)
  if (!config) return { title: 'invitation not found · starlit invites', robots: { index: false, follow: false } }
  const { celebrant, event } = config
  const title = `${celebrant.name} ${celebrant.line} · you’re invited`
  const description = `${event.dateLabel} · ${event.timeLabel} · ${event.venue.name}. Tap to open your invitation and RSVP.`
  return {
    title,
    description,
    // FR-60: invitation pages stay out of search engines.
    robots: { index: false, follow: false, nocache: true },
    // FR-41: the rich preview when the link is pasted in Messenger or Viber.
    // TODO: use the order's rendered invitation image once renders exist.
    openGraph: {
      title,
      description,
      url: `/${config.slug}`,
      type: 'website',
      images: [{ url: '/images/reel-1.png', width: 768, height: 1376, alt: config.photos.hero.alt }],
    },
  }
}

export const viewport: Viewport = {
  themeColor: '#291817', // ink, to match the opener
  colorScheme: 'light',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export default async function InvitationPage({ params }: Props) {
  const { slug } = await params
  const config = getInvitation(slug)
  if (!config) notFound()
  return <LiveInvitation config={config} />
}
