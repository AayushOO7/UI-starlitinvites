'use client'

import { dottedDate, eliDate } from '@/lib/dates'
import { useState } from 'react'
import { Envelope } from '@/components/envelope'
import { cn } from '@/lib/utils'

export function EnvelopeReveal() {
  const [open, setOpen] = useState(false)

  return (
    <div className="flex flex-col items-center">
      {/* pt-[52%] is headroom for the card as it comes out of the envelope */}
      <div className="relative w-[min(300px,82vw)] pt-[52%] md:w-[340px]">
        <p
          className={cn(
            'absolute inset-x-0 top-[13%] mx-auto max-w-xs text-center font-serif text-lg italic text-muted-foreground transition-opacity duration-500 motion-reduce:transition-none',
            open ? 'opacity-0' : 'opacity-100 delay-[1400ms]',
          )}
        >
          every guest gets the envelope moment, even on a phone.
        </p>
        <Envelope open={open} initial="s" hint onClick={() => setOpen((o) => !o)}>
          <p className="text-[length:2.4cqw] font-semibold uppercase tracking-[0.3em] text-foil">you’re invited</p>
          <p
            className="mt-[1.5cqw] font-serif text-[length:10cqw] italic leading-none"
            style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}
          >
            Baby Eli
          </p>
          <p className="mt-[1cqw] font-serif text-[length:4.6cqw]">is getting baptized</p>
          <span className="my-[2.5cqw] block h-px w-1/4 bg-foil/60" />
          <p className="text-[length:3cqw] text-muted-foreground">{dottedDate(eliDate())} · Basilica del Santo Niño</p>
        </Envelope>
      </div>

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-pressed={open}
        className="mt-14 inline-flex min-h-12 items-center rounded-full border-2 border-ink px-6 font-semibold transition-colors hover:bg-ink hover:text-paper"
      >
        {open ? 'close the envelope' : 'tap to open'}
      </button>
    </div>
  )
}
