import type { Metadata } from 'next'
import { OrderNotFound } from '@/components/order/not-found'
import { Pay } from '@/components/pay/pay'
import { sampleOrderCode } from '@/lib/orders'
import { getOrder, takesOrders } from '@/lib/orders-server'

// B5 · pay with GCash + Messenger at /ph/pay/<private order link>. The sample order is at /ph/pay/INV-7K3Q.
// Only the sample, for now (Sections 4 and 5 bring them to real orders):
// ?upgrade=complete pays only the difference to the complete set (from a file-only order page);
// ?addon=rsvp-plus pays for RSVP Plus added later from the dashboard (₱149).

export const metadata: Metadata = {
  title: 'pay with GCash · starlit invites',
  robots: { index: false, follow: false },
}

type Props = { params: Promise<{ orderId: string }>; searchParams: Promise<{ upgrade?: string; addon?: string }> }

export default async function PayPage({ params, searchParams }: Props) {
  const { orderId } = await params
  if (takesOrders() && orderId.toUpperCase() !== sampleOrderCode) {
    const real = await getOrder(orderId)
    return real ? <Pay code={real.order.code} real={real} /> : <OrderNotFound />
  }
  const { upgrade, addon } = await searchParams
  return <Pay code={decodeURIComponent(orderId).toUpperCase()} upgrade={upgrade === 'complete'} addon={addon === 'rsvp-plus' ? 'rsvp-plus' : undefined} />
}
