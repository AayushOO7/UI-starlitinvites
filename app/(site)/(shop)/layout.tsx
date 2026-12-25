import { CameFrom } from '@/components/came-from'
import { CatalogProvider } from '@/components/catalog'
import { getCatalogData } from '@/lib/catalog-server'
import { phToday } from '@/lib/dates'

// Every page of our own site: prices, designs and occasions come from the admin. The guests' Live
// Invitation (app/(site)/[slug]) sits outside, so it stays as light as possible.
export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <CatalogProvider data={await getCatalogData()} today={phToday()} ordering={!!process.env.DATABASE_URL}>
      <CameFrom />
      {children}
    </CatalogProvider>
  )
}
