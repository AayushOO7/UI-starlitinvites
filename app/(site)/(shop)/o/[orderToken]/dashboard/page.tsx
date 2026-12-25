import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Dashboard } from '@/components/dashboard/dashboard'
import { sampleLink } from '@/lib/orders'
import { takesOrders } from '@/lib/orders-server'

// B10 · the host dashboard at /o/<id>-<token>/dashboard (e.g. /o/7k3q-p9x2mf4t/dashboard).
// No login: the private order link is the key (FR-36), so it is never indexed.

export const metadata: Metadata = {
  title: 'your dashboard · starlit invites',
  robots: { index: false, follow: false },
}

type Props = { params: Promise<{ orderToken: string }> }

export default async function Page({ params }: Props) {
  const link = (await params).orderToken
  // Real guest lists come with Section 5; until then a real order has its order page.
  if (takesOrders() && link !== sampleLink) redirect(`/o/${link}`)
  return <Dashboard link={link} />
}
