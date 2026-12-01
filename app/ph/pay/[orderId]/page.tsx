import type { Metadata } from 'next'
import { Pay } from '@/components/pay/pay'

// B5 · pay with GCash + Messenger at /ph/pay/<order code> (e.g. /ph/pay/INV-7K3Q).
// ?upgrade=complete pays only the difference to the complete set (from a file-only order page);
// ?addon=rsvp-plus pays for RSVP Plus added later from the dashboard (₱149).

export const metadata: Metadata = {
  title: 'pay with GCash · starlit invites',
  robots: { index: false, follow: false },
}

type Props = { params: Promise<{ orderId: string }>; searchParams: Promise<{ upgrade?: string; addon?: string }> }

export default async function PayPage({ params, searchParams }: Props) {
  const { orderId } = await params
  const { upgrade, addon } = await searchParams
  return <Pay code={decodeURIComponent(orderId).toUpperCase()} upgrade={upgrade === 'complete'} addon={addon === 'rsvp-plus' ? 'rsvp-plus' : undefined} />
}
