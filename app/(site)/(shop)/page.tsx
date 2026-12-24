import { getCatalog } from '@/lib/catalog-server'
import { Collections } from '@/components/collections'
import { CreateSheetProvider } from '@/components/create-sheet'
import { Faq } from '@/components/faq'
import { Formats } from '@/components/formats'
import { Hero } from '@/components/hero'
import { HowItWorks } from '@/components/how-it-works'
import { Occasions } from '@/components/occasions'
import { Pricing } from '@/components/pricing'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { StickyCta } from '@/components/sticky-cta'
import { Stories } from '@/components/stories'

export default async function Home() {
  const { designTotal } = await getCatalog()
  return (
    <CreateSheetProvider>
      <SiteHeader />
      <main>
        <Hero />
        <Occasions />
        <HowItWorks choose={designTotal} />
        <Formats />
        <Collections />
        <Pricing />
        <Stories />
        <Faq />
      </main>
      <SiteFooter />
      <StickyCta />
    </CreateSheetProvider>
  )
}
