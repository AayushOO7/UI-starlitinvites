'use client'

import { useEffect } from 'react'
import { noteFrom } from '@/lib/came-from'

/** Remembers which ad or invitation this visitor tapped (lib/came-from.ts). Shows nothing. */
export function CameFrom() {
  useEffect(() => noteFrom(window.location.search), [])
  return null
}
