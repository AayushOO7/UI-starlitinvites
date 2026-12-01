import type { Metadata } from 'next'
import { Dashboard } from '@/components/dashboard/dashboard'

// B10 · the host dashboard at /o/<id>-<token>/dashboard (e.g. /o/7k3q-p9x2mf4t/dashboard).
// No login: the private order link is the key (FR-36), so it is never indexed.

export const metadata: Metadata = {
  title: 'your dashboard · starlit invites',
  robots: { index: false, follow: false },
}

type Props = { params: Promise<{ orderToken: string }> }

export default async function Page({ params }: Props) {
  return <Dashboard link={(await params).orderToken} />
}
