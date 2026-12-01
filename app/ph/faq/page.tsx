import type { Metadata } from 'next'
import { FaqPage } from '@/components/help/faq-page'
import { HelpShell } from '@/components/help/help-shell'

// B11 · the FAQ, grouped by topic and searchable.
export const metadata: Metadata = {
  title: 'questions, answered · starlit invites',
  description: 'Prices, paying with GCash, downloads, fixes, RSVPs, printing and privacy.',
}

export default function Page() {
  return (
    <HelpShell>
      <FaqPage />
    </HelpShell>
  )
}
