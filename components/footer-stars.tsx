'use client'

import { useId } from 'react'
import { StarMark } from '@/components/motifs'

// The footer's brand graphic: a large foil star with two smaller ones twinkling beside it
// (replaces the old capiz window, which was the previous logo). Desktop only.
export function FooterStars() {
  const id = useId()
  return (
    <div aria-hidden="true" className="relative hidden size-48 shrink-0 md:block">
      <StarMark id={`${id}-a`} className="absolute left-6 top-6 size-36 drop-shadow-[0_10px_30px_oklch(0.7_0.105_74/0.25)]" />
      <StarMark id={`${id}-b`} className="animate-twinkle absolute bottom-2 left-0 size-10 [--twinkle-duration:3.4s]" />
      <StarMark id={`${id}-c`} className="animate-twinkle absolute right-0 top-0 size-7 [--twinkle-duration:2.6s] [animation-delay:-1.2s]" />
    </div>
  )
}
