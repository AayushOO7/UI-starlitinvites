import type { Metadata } from 'next'
import { FindOrder } from '@/components/help/find-order'
import { HelpShell } from '@/components/help/help-shell'

// B11 · find my order (FR-39).
export const metadata: Metadata = { title: 'find my order · starlit invites', robots: { index: false, follow: true } }

export default function Page() {
  return (
    <HelpShell>
      <FindOrder />
    </HelpShell>
  )
}
