import type { Metadata } from 'next'
import { getCatalog } from '@/lib/catalog-server'
import { CreateSheetProvider } from '@/components/create-sheet'
import { Gallery } from '@/components/gallery/gallery'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'

// B7 · the designs gallery at /ph/templates (?occasion=debut…). One design belongs to one occasion.

export const metadata: Metadata = {
  title: 'invitation designs · starlit invites',
  description: 'Live Invitation designs for debuts, weddings, binyags, birthdays and every Filipino party. Each comes as the complete set.',
}

type Props = { searchParams: Promise<{ occasion?: string }> }

export default async function TemplatesPage({ searchParams }: Props) {
  const wanted = (await searchParams).occasion ?? ''
  const { occasions } = await getCatalog()
  const initial = occasions.some((o) => o.slug === wanted) ? wanted : ''
  return (
    <CreateSheetProvider>
      <SiteHeader />
      <main className="pb-28 lg:pb-20">
        <Gallery key={initial} initialOccasion={initial} />
      </main>
      <SiteFooter />
    </CreateSheetProvider>
  )
}
