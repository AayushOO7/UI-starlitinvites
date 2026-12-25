import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { OrderNotFound } from '@/components/order/not-found'
import { OrderPage } from '@/components/order/order-page'
import { sampleLink } from '@/lib/orders'
import { getOrder, takesOrders } from '@/lib/orders-server'

// B6 · the private order page at /o/<id>-<token> (e.g. /o/7k3q-p9x2mf4t). No login: the long,
// unguessable link is the key (FR-36), so it is never indexed.

export const metadata: Metadata = {
  title: 'your order · starlit invites',
  robots: { index: false, follow: false },
}

type Props = { params: Promise<{ orderToken: string }> }

export default async function Page({ params }: Props) {
  const link = (await params).orderToken
  if (!takesOrders() || link === sampleLink) return <OrderPage link={link} />
  const real = await getOrder(link)
  // a re-render or upgrade is shown on the order it belongs to
  if (real?.order.extra) redirect(['rendering', 'delivered'].includes(real.order.status!) ? `/o/${real.order.extra.link}` : `/ph/pay/${link}`)
  return real ? <OrderPage link={link} real={real} /> : <OrderNotFound />
}
