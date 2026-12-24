import type { Metadata } from 'next'
import { OrderPage } from '@/components/order/order-page'

// B6 · the private order page at /o/<id>-<token> (e.g. /o/7k3q-p9x2mf4t). No login: the long,
// unguessable link is the key (FR-36), so it is never indexed.

export const metadata: Metadata = {
  title: 'your order · starlit invites',
  robots: { index: false, follow: false },
}

type Props = { params: Promise<{ orderToken: string }> }

export default async function Page({ params }: Props) {
  return <OrderPage link={(await params).orderToken} />
}
