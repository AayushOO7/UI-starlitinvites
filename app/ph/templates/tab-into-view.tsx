'use client'

import { useEffect } from 'react'
import { useSearchParams } from 'next/navigation'

/** Phones: scrolls the occasion tab row so the chosen tab is visible (not hidden past the edge). */
export function TabIntoView() {
  const occasion = useSearchParams().get('occasion')
  useEffect(() => {
    const tab = document.querySelector<HTMLElement>('[data-tabs] [aria-current="page"]')
    const row = tab?.closest<HTMLElement>('[data-tabs]')
    if (tab && row) row.scrollTo({ left: tab.offsetLeft - row.clientWidth / 2 + tab.offsetWidth / 2, behavior: 'smooth' })
  }, [occasion])
  return null
}
