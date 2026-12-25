'use client'

import { useEffect, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { BottomSheet } from '@/components/bottom-sheet'
import { SlugField } from '@/components/checkout/slug-field'
import { hasLiveInvitation, payPath, slugProblem, suggestSlug, type Order, type SlugState } from '@/lib/orders'
import { ask, askLink } from '@/lib/shop-api'
import type { Draft, Template } from '@/lib/templates'

/** From one piece to the complete set: pick the invitation's link (if there is none yet), then pay the difference. */
export function UpgradeSheet({ open, onClose, order, template, draft, diff }: { open: boolean; onClose: () => void; order: Order; template: Template; draft: Draft; diff: number }) {
  const needsLink = !hasLiveInvitation(order.product)
  const mine = order.open?.kind === 'upgrade' ? order.open.link : null
  const [slug, setSlug] = useState(() => suggestSlug(template, draft.fields.name, draft.fields.date))
  const [state, setState] = useState<SlugState>({ kind: 'checking' })
  const [touched, setTouched] = useState(false)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')

  useEffect(() => {
    if (!open || !needsLink) return
    let current = true
    setState({ kind: 'checking' })
    const t = setTimeout(async () => {
      const next = slugProblem(slug) ?? (await askLink(slug, mine))
      if (!current) return
      // our own suggestion is taken: quietly suggest the next free one
      if (next.kind === 'taken' && !touched) setSlug(next.suggestion)
      else setState(next)
    }, 350)
    return () => {
      current = false
      clearTimeout(t)
    }
  }, [open, needsLink, slug, mine, touched])

  const go = async () => {
    setBusy(true)
    setProblem('')
    const res = await ask<{ order: Order }>(`orders/${order.id}-${order.token}/upgrade`, { seen: diff, ...(needsLink && { slug }) })
    if (res.ok) return window.location.assign(payPath(res.data.order))
    setBusy(false)
    if (typeof res.more.slug === 'string') setState({ kind: 'taken', suggestion: res.more.slug })
    setProblem(res.message)
  }

  return (
    <BottomSheet open={open} onClose={onClose} title={needsLink ? 'pick your invitation link.' : 'complete your set.'}>
      <div className="text-ink">
        <p className="-mt-3 text-sm text-muted-foreground">
          {needsLink ? 'Guests type or tap this to open your Live Invitation. It’s printed as a QR code on your files, so it can’t change later.' : 'Same design, same words. We make your files as soon as your payment is confirmed.'}
        </p>
        {needsLink && (
          <SlugField
            value={slug}
            onChange={(v) => {
              setTouched(true)
              setSlug(v)
            }}
            state={state}
          />
        )}
        <p className="mt-3 text-sm text-muted-foreground">All your files are made again with the complete set, and you get two new free fixes.</p>
        {problem && (
          <p role="alert" className="mt-3 rounded-xl bg-primary/10 px-3 py-2 text-sm text-primary">
            {problem}
          </p>
        )}
        <button
          type="button"
          onClick={go}
          disabled={busy || (needsLink && state.kind !== 'available')}
          className="mt-5 inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-full bg-primary px-5 font-semibold text-primary-foreground shadow-[0_3px_0_0_var(--ink)] disabled:bg-muted disabled:text-muted-foreground disabled:shadow-none"
        >
          {busy ? 'one moment…' : `pay ₱${diff} with GCash`}
          {!busy && <ArrowRight className="size-5" aria-hidden="true" />}
        </button>
      </div>
    </BottomSheet>
  )
}
