'use client'

import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import Image from 'next/image'
import { ArrowRight } from 'lucide-react'
import { useCatalog } from '@/components/catalog'
import { BottomSheet } from '@/components/bottom-sheet'
import { comingSoon, occasionBadge } from '@/lib/site-data'
import { cn } from '@/lib/utils'

type CreateSheetContextValue = { openSheet: () => void }

const CreateSheetContext = createContext<CreateSheetContextValue | null>(null)

export function CreateSheetProvider({ children }: { children: React.ReactNode }) {
  const { occasions } = useCatalog()
  const [open, setOpen] = useState(false)
  const openSheet = useCallback(() => setOpen(true), [])
  const value = useMemo(() => ({ openSheet }), [openSheet])

  return (
    <CreateSheetContext.Provider value={value}>
      {children}
      <BottomSheet open={open} onClose={() => setOpen(false)} title="what are we celebrating?">
        <ul className="flex flex-col gap-2">
          {occasions.map((o) => (
            <li key={o.slug}>
              <a
                href={`/ph/templates?occasion=${o.slug}`}
                onClick={() => setOpen(false)}
                className="flex min-h-16 items-center gap-4 rounded-2xl border border-border bg-background p-2 pr-4 transition-colors hover:border-primary focus-visible:border-primary"
              >
                <span className="relative size-14 shrink-0 overflow-hidden rounded-xl">
                  <Image src={o.image || '/placeholder.svg'} alt="" fill sizes="56px" className="object-cover" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="font-serif text-lg leading-tight">{o.name}</span>
                  <span className="text-sm text-muted-foreground">
                    {o.local} · {occasionBadge(o)}
                  </span>
                </span>
                <ArrowRight className="size-5 shrink-0 text-primary" aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-5 text-sm text-muted-foreground">
          later: {comingSoon.join(' and ')}.
        </p>
      </BottomSheet>
    </CreateSheetContext.Provider>
  )
}

export function CreateButton({
  children,
  className,
  variant = 'primary',
}: {
  children?: React.ReactNode
  className?: string
  variant?: 'primary' | 'ink' | 'outline'
}) {
  const { prices } = useCatalog()
  const ctx = useContext(CreateSheetContext)
  return (
    <button
      type="button"
      onClick={() => ctx?.openSheet()}
      className={cn(
        'group inline-flex min-h-13 items-center justify-center gap-2 rounded-full px-6 text-base font-semibold transition-transform active:scale-[0.98]',
        variant === 'primary' && 'bg-primary text-primary-foreground shadow-[0_3px_0_0_var(--ink)] hover:-translate-y-0.5',
        variant === 'ink' && 'bg-paper text-ink shadow-[0_3px_0_0_var(--foil)] hover:-translate-y-0.5',
        variant === 'outline' && 'border-2 border-ink text-ink hover:bg-ink hover:text-paper',
        className,
      )}
    >
      {children ?? `create your complete set · ₱${prices.complete}`}
      <ArrowRight className="size-5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
    </button>
  )
}
