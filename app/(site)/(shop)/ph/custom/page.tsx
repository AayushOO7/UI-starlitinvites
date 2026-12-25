import type { Metadata } from 'next'
import { getCatalog } from '@/lib/catalog-server'
import { CreateSheetProvider } from '@/components/create-sheet'
import { CustomTouch } from '@/components/custom/custom-touch'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { customIsFull } from '@/lib/orders-server'
import { formatPeso } from '@/lib/pricing'

// B12 · Custom Touch request at /ph/custom (?template=<slug> when coming from a design or the editor).

export async function generateMetadata(): Promise<Metadata> {
  const { prices } = await getCatalog()
  return {
    title: 'Custom Touch · starlit invites',
    description: `We personalize a design for you: family colours, extra pages, special requests. From ₱${formatPeso(prices.customFrom)}, usually 2–3 days.`,
  }
}

type Props = { searchParams: Promise<{ template?: string }> }

export default async function Page({ searchParams }: Props) {
  const { template } = await searchParams
  return (
    <CreateSheetProvider>
      <SiteHeader />
      <main>
        <CustomTouch initialTemplate={template} full={await customIsFull()} />
      </main>
      <SiteFooter />
    </CreateSheetProvider>
  )
}
