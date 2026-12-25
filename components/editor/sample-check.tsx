'use client'

import { ArrowRight, Check } from 'lucide-react'
import { BottomSheet } from '@/components/bottom-sheet'
import { useDevTools } from '@/lib/dev'
import { keepSample, removeSample, type SampleLeft } from '@/lib/samples'
import type { Draft, Template } from '@/lib/templates'

/** Before checkout: our sample words that are still on the invitation, each with one tap to deal with it. */
export function SampleCheck({
  template,
  left,
  open,
  onClose,
  onUpdate,
  onChange,
  onContinue,
  continueLabel = 'continue to checkout',
}: {
  template: Template
  left: SampleLeft[]
  open: boolean
  onClose: () => void
  onUpdate: (fn: (d: Draft) => Draft) => void
  /** Take the host to the field. */
  onChange: (item: SampleLeft) => void
  onContinue: () => void
  continueLabel?: string
}) {
  const dev = useDevTools()
  const extra = left.filter((x) => x.removable)
  const small = 'inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-semibold'
  return (
    <BottomSheet open={open} onClose={onClose} title={left.length ? 'are these really yours?' : 'all yours now.'}>
      {left.length > 0 ? (
        <>
          <p className="-mt-3 mb-4 text-sm text-muted-foreground">We wrote these to show you the design. Your guests would see them, so check each one.</p>
          <ul className="flex flex-col divide-y divide-ink/10 border-y border-ink/10">
            {left.map((x) => (
              <li key={x.key} className="py-3">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">{x.label}</p>
                <p className="mt-0.5 line-clamp-2 font-serif text-lg leading-snug">{x.value}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button type="button" onClick={() => onChange(x)} aria-label={`Change the ${x.label}`} className={`${small} border-ink bg-ink text-paper`}>
                    change
                  </button>
                  {x.removable && (
                    <button type="button" onClick={() => onUpdate((d) => removeSample(template, d, x.key))} aria-label={`Remove the ${x.label}`} className={`${small} border-ink/20`}>
                      remove
                    </button>
                  )}
                  <button type="button" onClick={() => onUpdate((d) => keepSample(d, x.key))} aria-label={`Keep the ${x.label}, it’s right`} className={`${small} border-transparent text-muted-foreground underline underline-offset-4`}>
                    it’s right
                  </button>
                </div>
              </li>
            ))}
          </ul>
          {extra.length > 1 && (
            <button type="button" onClick={() => onUpdate((d) => extra.reduce((x, e) => removeSample(template, x, e.key), d))} className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold underline decoration-foil decoration-2 underline-offset-4">
              remove the {extra.length} optional ones
            </button>
          )}
          {dev && (
            <button type="button" onClick={() => onUpdate((d) => left.reduce((x, e) => keepSample(x, e.key), d))} className="mt-3 flex min-h-11 items-center rounded-full border border-dashed border-ink/30 px-4 text-xs font-semibold text-muted-foreground">
              dev: keep all
            </button>
          )}
        </>
      ) : (
        <p className="-mt-3 flex items-center gap-2 text-muted-foreground">
          <Check className="size-5 text-leaf" aria-hidden="true" /> Every word on it is yours.
        </p>
      )}
      <button
        type="button"
        onClick={onContinue}
        disabled={left.length > 0}
        className="mt-5 inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-full bg-primary px-5 font-semibold text-primary-foreground shadow-[0_3px_0_0_var(--ink)] disabled:bg-muted disabled:text-muted-foreground disabled:shadow-none"
      >
        {left.length ? `${left.length} left to check` : continueLabel}
        {!left.length && <ArrowRight className="size-5" aria-hidden="true" />}
      </button>
    </BottomSheet>
  )
}
