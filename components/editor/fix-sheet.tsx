'use client'

import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { BottomSheet } from '@/components/bottom-sheet'
import { useCatalog } from '@/components/catalog'
import { sameDraft } from '@/lib/draft-clean'
import { freeFixStatus, orderPath, payPath, type Order, type RealOrder } from '@/lib/orders'
import { ask, sendPhotos } from '@/lib/shop-api'
import { dateLabel, normalizeDraft, timeLabel, type Draft, type Template } from '@/lib/templates'

/** The last look before new files are made: there are only two free ones, so read it once more. */
export function FixSheet({ open, onClose, fix, template, draft, storageKey }: { open: boolean; onClose: () => void; fix: RealOrder; template: Template; draft: Draft; storageKey: string }) {
  const { prices } = useCatalog()
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  // the server has the last word: 48 hours can run out while someone is typing
  const [over, setOver] = useState(false)
  const [price, setPrice] = useState(prices.rerender)
  const { left, free: hasFree } = freeFixStatus(fix.order)
  const free = hasFree && !over
  const nothing = open && sameDraft(normalizeDraft(template, fix.draft), draft)
  const { name, date, time, venue } = draft.fields

  const go = async () => {
    setBusy(true)
    setProblem('')
    try {
      const body = { draft: await sendPhotos(draft), ...(!free && { seen: price }) }
      const res = await ask<{ order: Order }>(`orders/${fix.order.id}-${fix.order.token}/${free ? 'fix' : 'rerender'}`, body)
      if (res.ok) {
        try {
          localStorage.removeItem(storageKey)
        } catch {}
        return window.location.assign(free ? orderPath(fix.order) : payPath(res.data.order))
      }
      if (res.more.paid) setOver(true)
      if (typeof res.more.total === 'number') setPrice(res.more.total)
      setProblem(res.message)
    } catch (e) {
      setProblem(e instanceof Error ? e.message : 'Something went wrong. Please try again.')
    }
    setBusy(false)
  }

  return (
    <BottomSheet open={open} onClose={onClose} title={nothing ? 'nothing changed yet.' : 'read it once more.'}>
      {nothing ? (
        <p className="-mt-3 text-muted-foreground">Change a word, a colour or a photo first. Then we make your new files.</p>
      ) : (
        <>
          <dl className="-mt-1 grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-3 gap-y-2 rounded-2xl bg-kraft/50 p-4 text-sm">
            {[['name', name], ['date', dateLabel(date).replace(/\b[a-z]/g, (c) => c.toUpperCase())], ['time', timeLabel(time)], ['place', venue]].map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="break-words font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-sm text-muted-foreground">
            {free
              ? `This uses ${left === 1 ? 'your last free fix' : `1 of your ${left} free fixes`}. All your files are made again in about 3 minutes, and the old ones are replaced.`
              : `New files are ₱${price}. We make them as soon as your payment is confirmed; until then you keep the ones you have.`}
          </p>
          {problem && (
            <p role="alert" className="mt-3 rounded-xl bg-primary/10 px-3 py-2 text-sm text-primary">
              {problem}
            </p>
          )}
        </>
      )}
      <button
        type="button"
        onClick={nothing ? onClose : go}
        disabled={busy}
        className="mt-5 inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-full bg-primary px-5 font-semibold text-primary-foreground shadow-[0_3px_0_0_var(--ink)] disabled:opacity-60"
      >
        {nothing ? 'go on editing' : busy ? 'one moment…' : free ? 'yes, make my new files' : `pay ₱${price} with GCash`}
        {!busy && !nothing && <ArrowRight className="size-5" aria-hidden="true" />}
      </button>
    </BottomSheet>
  )
}
