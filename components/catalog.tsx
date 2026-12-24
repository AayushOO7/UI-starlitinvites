'use client'

import { createContext, useContext, useMemo } from 'react'
import { launchCatalog, openShop, type CatalogData, type Shop } from '@/lib/catalog'
import { pageToday } from '@/lib/dates'
import { paletteLibrary } from '@/lib/templates'

const ShopContext = createContext<Shop | null>(null)

/** Around every page (app/(site)/layout.tsx): today's prices, designs and occasions. */
export function CatalogProvider({ data = launchCatalog, today, children }: { data?: CatalogData; today?: string; children: React.ReactNode }) {
  const shop = useMemo(() => openShop(data, today ?? pageToday(), paletteLibrary), [data, today])
  return <ShopContext.Provider value={shop}>{children}</ShopContext.Provider>
}

/** Browser components. Server components: `await getCatalog()` from lib/catalog-server.ts. */
export function useCatalog(): Shop {
  const shop = useContext(ShopContext)
  if (!shop) throw new Error('useCatalog() needs <CatalogProvider> around the page')
  return shop
}
