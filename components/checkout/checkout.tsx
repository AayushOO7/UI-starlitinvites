'use client'

import { useCatalog, useOrdering } from '@/components/catalog'
import { useDevTools } from '@/lib/dev'
import { MiniFooter } from '@/components/mini-footer'
import { NameText } from '@/components/look'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { AlertCircle, ArrowRight, Check, Copy, Loader2, Sparkles } from 'lucide-react'
import { Art } from '@/components/art'
import { ShapedPhoto } from '@/components/editor/photo-frame'
import { Sparkle } from '@/components/motifs'
import { FlowHeader } from '@/components/flow-header'
import { themeStyle } from '@/lib/invitations'
import {
  checkSlug,
  formatMobile,
  hasLiveInvitation,
  isValidEmail,
  isValidMobile,
  normalizeMobile,
  orderTotal,
  payPath,
  productName,
  sampleOrderCode,
  saveOrder,
  suggestSlug,
  takenSlugs,
  withSuffix,
  type Order,
  type ProductKey,
  type SlugState,
} from '@/lib/orders'
import { singlePieces, upgradeDifference } from '@/lib/pricing'
import { cameFrom } from '@/lib/came-from'
import { sampleLeft } from '@/lib/samples'
import { ask, askLink, myOrder, rememberOrder, sendPhotos } from '@/lib/shop-api'
import { dateLabel, draftKey, initialsOf, newDraft, normalizeDraft, paletteOf, type Draft, type Template } from '@/lib/templates'
import { cn } from '@/lib/utils'

// B4 · checkout (FR-20…FR-24). The complete set is first, large and pre-selected; single pieces
// sit below as smaller options. RSVP Plus and the invitation link only appear when the order
// includes the Live Invitation. Details are kept on this device so going back to edit loses nothing.

const formKey = 'starlit:checkout'

type Form = { product: ProductKey; rsvpPlus: boolean; slug: string; name: string; mobile: string; email: string; consent: boolean }
type ErrorKey = 'slug' | 'name' | 'mobile' | 'email' | 'consent'

const fieldId: Record<ErrorKey, string> = { slug: 'co-slug', name: 'co-name', mobile: 'co-mobile', email: 'co-email', consent: 'co-consent' }

export function Checkout({ template }: { template: Template }) {
  const { prices } = useCatalog()
  const ordering = useOrdering()
  const router = useRouter()
  const [draft, setDraft] = useState<Draft>(() => newDraft(template))
  const [form, setForm] = useState<Form>({ product: 'complete', rsvpPlus: false, slug: '', name: '', mobile: '', email: '', consent: false })
  const [slugState, setSlugState] = useState<SlugState>({ kind: 'checking' })
  const [showErrors, setShowErrors] = useState(false)
  const [busy, setBusy] = useState(false)
  const [ready, setReady] = useState(false)
  const [refused, setRefused] = useState<{ message: string; design?: boolean } | null>(null)
  /** The link we suggested ourselves: if somebody has it, we quietly suggest the next one (FR-23). */
  const suggested = useRef('')

  // Load this device's draft (for the thumbnail and the suggested link) and any details typed before.
  useEffect(() => {
    let d = newDraft(template)
    try {
      const raw = localStorage.getItem(draftKey(template.slug))
      if (raw) d = normalizeDraft(template, JSON.parse(raw))
    } catch {}
    setDraft(d)
    let saved: Partial<Form> = {}
    try {
      saved = JSON.parse(localStorage.getItem(formKey) || '{}')
    } catch {}
    // FR-23: suggest a short link; if it's taken, add a short suffix straight away.
    let slug = suggestSlug(template, d.fields.name, d.fields.date)
    if (!ordering && takenSlugs.includes(slug)) slug = withSuffix(slug, 0.31)
    suggested.current = slug
    setForm((f) => ({ ...f, name: saved.name ?? '', mobile: saved.mobile ?? '', email: saved.email ?? '', slug }))
    setReady(true)
  }, [template, ordering])

  // Keep the contact details on this device (never the consent: that's asked each time).
  useEffect(() => {
    if (!ready) return
    try {
      localStorage.setItem(formKey, JSON.stringify({ name: form.name, mobile: form.mobile, email: form.email }))
    } catch {}
  }, [form.name, form.mobile, form.email, ready])

  // Is the link free? Asked a moment after typing stops.
  useEffect(() => {
    if (!ready) return
    setSlugState({ kind: 'checking' })
    let current = true
    const t = setTimeout(async () => {
      const local = checkSlug(form.slug)
      const state = !ordering || local.kind === 'invalid' || local.kind === 'reserved' ? local : await askLink(form.slug, myOrder(template.slug))
      if (!current) return
      if (state.kind === 'taken' && suggested.current === form.slug) {
        suggested.current = state.suggestion
        setForm((f) => ({ ...f, slug: state.suggestion }))
      } else setSlugState(state)
    }, 450)
    return () => {
      current = false
      clearTimeout(t)
    }
  }, [form.slug, ready, ordering, template.slug])

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }))
  const live = hasLiveInvitation(form.product)
  // a direct link to checkout must not let our sample words onto a real invitation either
  const ours = useMemo(() => (ready ? sampleLeft(template, draft) : []), [ready, template, draft])
  const total = orderTotal(prices, form.product, form.rsvpPlus)
  const mobileDigits = normalizeMobile(form.mobile)

  const errors = useMemo(() => {
    const e: Partial<Record<ErrorKey, string>> = {}
    if (live && slugState.kind !== 'available') {
      e.slug =
        slugState.kind === 'checking' ? 'still checking your link…' : slugState.kind === 'taken' ? 'that link is taken' : slugState.kind === 'reserved' ? 'pick another link' : slugState.reason
    }
    if (!form.name.trim()) e.name = 'your name, so we know whose order this is'
    if (!isValidMobile(mobileDigits)) e.mobile = form.mobile ? 'that doesn’t look like a PH mobile number (9xx xxx xxxx)' : 'your mobile number, in case there’s a problem with the payment'
    if (form.email.trim() && !isValidEmail(form.email)) e.email = 'check the email, or leave it empty'
    if (!form.consent) e.consent = 'please agree to the terms to continue'
    return e
  }, [live, slugState, form, mobileDigits])

  const order: ErrorKey[] = ['slug', 'name', 'mobile', 'email', 'consent']

  async function place() {
    const link = myOrder(template.slug)
    let sent: Draft
    try {
      sent = await sendPhotos(draft)
    } catch (e) {
      return setRefused({ message: e instanceof Error ? e.message : 'Your photos didn’t arrive. Please try again.' })
    }
    const res = await ask<{ order: Order }>('orders', {
      design: template.slug, draft: sent, product: form.product, rsvpPlus: live && form.rsvpPlus, slug: live ? form.slug : null,
      name: form.name, mobile: mobileDigits, email: form.email, consent: form.consent, seen: total, from: cameFrom(), ...(link && { replaces: link }),
    })
    if (res.ok) {
      rememberOrder(template.slug, res.data.order)
      router.push(payPath(res.data.order))
      return true
    }
    if (typeof res.more.slug === 'string') setSlugState({ kind: 'taken', suggestion: res.more.slug })
    setRefused({ message: res.message, design: !!res.more.design })
    if (res.more.total) router.refresh()
  }

  async function submit() {
    setRefused(null)
    if (ours.length) {
      document.getElementById('co-words')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      document.getElementById('co-words')?.focus({ preventScroll: true })
      return
    }
    const first = order.find((k) => errors[k])
    if (first) {
      setShowErrors(true)
      const el = document.getElementById(fieldId[first])
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      setTimeout(() => el?.focus({ preventScroll: true }), 350)
      return
    }
    setBusy(true)
    if (ordering) {
      // on success we stay busy until the pay page is there, so a second tap can't happen
      if (!(await place())) setBusy(false)
      return
    }
    saveOrder({
      code: sampleOrderCode,
      id: '7k3q',
      token: 'p9x2mf4t',
      template: template.slug,
      product: form.product,
      rsvpPlus: live && form.rsvpPlus,
      slug: live ? form.slug : null,
      name: form.name.trim(),
      mobile: mobileDigits,
      email: form.email.trim(),
      total,
      prices,
      createdAt: new Date().toISOString(),
      status: 'awaiting-payment',
    })
    router.push(`/ph/pay/${sampleOrderCode}`)
  }

  const err = (k: ErrorKey) => (showErrors ? errors[k] : undefined)
  const theme = paletteOf(template, draft).theme

  return (
    <div className="min-h-dvh pb-32 lg:pb-16">
      <FlowHeader step="details" back={{ href: `/ph/create/${template.slug}`, label: 'edit design', short: 'edit' }} />

      <main className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-10 px-5 pt-8 md:px-8 lg:grid-cols-[minmax(0,1fr)_23rem] lg:gap-14 lg:pt-12">
        {/* Fields wait for the page to load: anything typed earlier would be replaced by the suggested link and saved details. */}
        <fieldset disabled={!ready} className="min-w-0">
          <p className="mb-3 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-primary">
            <Sparkle /> almost there
          </p>
          <h1 className="font-serif text-[2.4rem] leading-[1.02] tracking-tight text-balance md:text-6xl" style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}>
            choose your <em className="text-primary">set.</em>
          </h1>
          <p className="mt-3 max-w-lg text-muted-foreground">One design, every format. Your files and your invitation link are ready once we confirm your GCash payment.</p>

          {ours.length > 0 && (
            <div id="co-words" role="alert" tabIndex={-1} className="mt-6 flex flex-col gap-3 rounded-2xl border border-foil bg-foil/15 p-4 outline-none sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm">
                <span className="font-semibold">Some words on your invitation are still our samples:</span> {ours.slice(0, 3).map((x) => x.label).join(', ')}
                {ours.length > 3 && ` and ${ours.length - 3} more`}.
              </p>
              <a href={`/ph/create/${template.slug}?check=1`} className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-full bg-ink px-5 text-sm font-semibold text-paper">
                check them first
              </a>
            </div>
          )}

          {/* 1 · the product */}
          <section aria-labelledby="co-product" className="mt-8">
            <h2 id="co-product" className="sr-only">
              what you’re getting
            </h2>
            <div role="radiogroup" aria-label="What you’re getting" className="flex flex-col gap-3">
              <CompleteCard selected={form.product === 'complete'} onSelect={() => set('product', 'complete')} template={template} theme={theme} initial={initialsOf(draft.fields.name)} />

              <p className="mt-4 text-xs font-semibold uppercase tracking-[0.22em] text-muted-foreground">or just one piece</p>
              <div className="grid gap-2 sm:grid-cols-3">
                {singlePieces(prices).map((p) => (
                  <label
                    key={p.key}
                    className={cn(
                      'relative flex min-h-16 cursor-pointer items-center gap-3 rounded-2xl border bg-card px-4 py-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary sm:flex-col sm:items-start sm:gap-1',
                      form.product === p.key ? 'border-ink ring-1 ring-ink' : 'border-ink/15 hover:border-ink/40',
                    )}
                  >
                    <input type="radio" name="product" value={p.key} checked={form.product === p.key} onChange={() => set('product', p.key)} className="sr-only" />
                    <Dot on={form.product === p.key} className="sm:absolute sm:right-3 sm:top-3" />
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold leading-tight">{p.name}</span>
                      <span className="block text-xs text-muted-foreground">{p.filesOnly ? 'file only' : p.tagline}</span>
                    </span>
                    <span className="font-serif text-lg tabular-nums">
                      <span className="text-sm">₱</span>
                      {p.price}
                    </span>
                  </label>
                ))}
              </div>

              {form.product !== 'complete' && (
                <div className="animate-rise flex flex-col gap-3 rounded-2xl bg-kraft/60 p-4 text-sm sm:flex-row sm:items-center sm:justify-between">
                  <p>
                    {live ? (
                      <>
                        For <span className="font-semibold">₱{upgradeDifference(prices, 'live')} more</span>, you also get the image, the reel and the print PDF.
                      </>
                    ) : (
                      <>
                        <span className="font-semibold">File only:</span> no invitation page or RSVP. Get everything (Live Invitation + image + reel + print PDF) for ₱
                        {prices.complete}, just ₱{upgradeDifference(prices, form.product)} more.
                      </>
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={() => set('product', 'complete')}
                    className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-full border-2 border-ink px-4 font-semibold transition-colors hover:bg-ink hover:text-paper"
                  >
                    switch to complete set
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* 2 · RSVP Plus (only with the Live Invitation, FR-21) */}
          {live && (
            <label className="mt-6 flex cursor-pointer gap-3 rounded-2xl border-2 border-dashed border-foil bg-card p-4 transition-colors has-[:checked]:border-solid has-[:checked]:bg-foil/10 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary">
              <input type="checkbox" checked={form.rsvpPlus} onChange={(e) => set('rsvpPlus', e.target.checked)} className="peer sr-only" />
              <Box on={form.rsvpPlus} />
              <span className="flex-1">
                <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span className="font-semibold">add RSVP Plus</span>
                  <span className="font-serif text-lg tabular-nums">+₱{prices.rsvpPlus}</span>
                </span>
                <span className="mt-0.5 block text-sm text-muted-foreground">
                  Headcounts per event, reminder messages, custom questions and a guest list you can export. ₱{prices.rsvpPlusLater} if you add it later.
                </span>
              </span>
            </label>
          )}

          {/* 3 · the invitation link (FR-23) */}
          {live && (
            <section aria-labelledby="co-link" className="mt-10">
              <h2 id="co-link" className="font-serif text-2xl">
                your invitation link
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">The link your guests open from the family GC. Short and easy to type is best.</p>
              <SlugField
                value={form.slug}
                onChange={(v) => set('slug', v)}
                state={slugState}
                error={err('slug')}
              />
            </section>
          )}

          {/* 4 · details (FR-22) */}
          <section aria-labelledby="co-details" className="mt-10">
            <h2 id="co-details" className="font-serif text-2xl">
              your details
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">No account needed. We only use these for this order.</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field id={fieldId.name} label="your name" required error={err('name')} help={!err('name') ? 'the person ordering (it can be a different name from the invitation)' : undefined} className="sm:col-span-2">
                <input
                  id={fieldId.name}
                  value={form.name}
                  onChange={(e) => set('name', e.target.value.slice(0, 60))}
                  autoComplete="name"
                  placeholder="e.g. Grace Santos"
                  className={inputCls(!!err('name'))}
                />
              </Field>
              <Field id={fieldId.mobile} label="mobile number" required error={err('mobile')} help={!err('mobile') ? 'for payment questions and to find your order' : undefined}>
                <div className={cn(inputCls(!!err('mobile')), 'flex items-center gap-2 px-0 focus-within:border-ink')}>
                  <span className="flex h-full items-center border-r border-ink/15 pl-4 pr-3 text-sm font-semibold">🇵🇭 +63</span>
                  <input
                    id={fieldId.mobile}
                    value={formatMobile(normalizeMobile(form.mobile))}
                    onChange={(e) => set('mobile', normalizeMobile(e.target.value).slice(0, 10))}
                    inputMode="tel"
                    autoComplete="tel-national"
                    placeholder="917 123 4567"
                    aria-invalid={!!err('mobile')}
                    className="h-full min-w-0 flex-1 bg-transparent pr-4 outline-none placeholder:text-muted-foreground/70"
                  />
                  {isValidMobile(mobileDigits) && <Check className="mr-4 size-4 shrink-0 text-leaf" aria-label="looks good" />}
                </div>
              </Field>
              <Field id={fieldId.email} label="email (optional)" error={err('email')} help={!err('email') ? 'for future updates' : undefined}>
                <input
                  id={fieldId.email}
                  type="email"
                  value={form.email}
                  onChange={(e) => set('email', e.target.value)}
                  autoComplete="email"
                  inputMode="email"
                  placeholder="you@example.com"
                  className={inputCls(!!err('email'))}
                />
              </Field>
            </div>

            <label
              className={cn(
                'mt-5 flex cursor-pointer gap-3 rounded-2xl p-3 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary',
                err('consent') ? 'bg-primary/8 ring-1 ring-primary' : 'bg-transparent',
              )}
            >
              <input id={fieldId.consent} type="checkbox" checked={form.consent} onChange={(e) => set('consent', e.target.checked)} className="peer sr-only" />
              <Box on={form.consent} />
              <span className="text-sm leading-relaxed">
                I agree to the{' '}
                <a href="/ph/legal/terms" target="_blank" className="font-semibold underline decoration-foil decoration-2 underline-offset-4">
                  terms
                </a>
                ,{' '}
                <a href="/ph/legal/refunds" target="_blank" className="font-semibold underline decoration-foil decoration-2 underline-offset-4">
                  refund policy
                </a>{' '}
                and{' '}
                <a href="/ph/legal/privacy" target="_blank" className="font-semibold underline decoration-foil decoration-2 underline-offset-4">
                  privacy policy
                </a>
                .
                {err('consent') && (
                  <span className="mt-1 flex items-center gap-1.5 text-primary">
                    <AlertCircle className="size-4" aria-hidden="true" /> {err('consent')}
                  </span>
                )}
              </span>
            </label>
          </section>
        </fieldset>

        {/* 5 · order summary (FR-24): sticky card on desktop, in the flow on phones */}
        <aside aria-labelledby="co-summary" className="lg:sticky lg:top-24 lg:self-start">
          <Summary
            template={template}
            draft={draft}
            theme={theme}
            product={form.product}
            rsvpPlus={live && form.rsvpPlus}
            slug={live ? form.slug : null}
            total={total}
            busy={busy}
            onContinue={submit}
            code={ordering ? null : sampleOrderCode}
            refused={refused && <Refused {...refused} design={refused.design ? template.slug : undefined} />}
          />
        </aside>
      </main>

      <MiniFooter />

      {/* phones: the total and the button, always in reach */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-ink/10 bg-paper/95 px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-md lg:hidden">
        {refused && <Refused {...refused} design={refused.design ? template.slug : undefined} />}
        <div className="mx-auto flex max-w-xl items-center gap-4">
          <div className="w-[5.5rem] shrink-0 leading-tight">
            <p className="font-serif text-2xl tabular-nums">
              <span className="text-base">₱</span>
              {total}
            </p>
            <p className="truncate text-[0.7rem] text-muted-foreground">{productName[form.product]}</p>
          </div>
          <ContinueButton busy={busy} onClick={submit} className="flex-1" />
        </div>
      </div>

      <DevSwitcher
        onState={(s) => {
          if (s === 'taken') set('slug', takenSlugs[0])
          if (s === 'reserved') set('slug', 'admin')
          if (s === 'invalid') set('slug', 'b')
          if (s === 'image') set('product', 'image')
          if (s === 'errors') {
            setForm((f) => ({ ...f, name: '', mobile: '81234', consent: false }))
            setShowErrors(true)
          }
          if (s === 'filled') setForm((f) => ({ ...f, product: 'complete', name: 'Grace Santos', mobile: '9171234567', consent: true }))
        }}
      />
    </div>
  )
}

/* ─── pieces ───────────────────────────────────────────────────────────── */

function Dot({ on, className }: { on: boolean; className?: string }) {
  return (
    <span aria-hidden="true" className={cn('grid size-5 shrink-0 place-items-center rounded-full border-2', on ? 'border-current' : 'border-current/30', className)}>
      <span className={cn('size-2.5 rounded-full bg-current transition-transform duration-200', on ? 'scale-100' : 'scale-0')} />
    </span>
  )
}

function Box({ on }: { on: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn('mt-0.5 grid size-6 shrink-0 place-items-center rounded-md border-2 transition-colors', on ? 'border-ink bg-ink text-paper' : 'border-ink/30 bg-card')}
    >
      <Check className={cn('size-4 transition-transform duration-200', on ? 'scale-100' : 'scale-0')} strokeWidth={3} />
    </span>
  )
}

const formats = [
  { label: 'Live Invitation', ratio: 'aspect-[9/16] w-[38%]', round: 'rounded-[0.6rem]' },
  { label: 'image', ratio: 'aspect-[4/5] w-[44%]', round: 'rounded-md' },
  { label: 'reel', ratio: 'aspect-[9/16] w-[38%]', round: 'rounded-md' },
  { label: 'print PDF', ratio: 'aspect-[5/7] w-[42%]', round: 'rounded-sm' },
]

function CompleteCard({
  selected,
  onSelect,
  template,
  theme,
  initial,
}: {
  selected: boolean
  onSelect: () => void
  template: Template
  theme: ReturnType<typeof paletteOf>['theme']
  initial: string
}) {
  const { prices, saving, separately } = useCatalog()
  return (
    <label
      className={cn(
        'relative block cursor-pointer rounded-[1.5rem] bg-ink p-5 text-paper transition-[box-shadow,opacity] has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-primary md:p-7',
        selected ? 'shadow-[0_0_0_3px_var(--foil),0_24px_40px_-24px_oklch(0.23_0.028_20/0.8)]' : 'opacity-80 hover:opacity-100',
      )}
    >
      <input type="radio" name="product" value="complete" checked={selected} onChange={onSelect} className="sr-only" />
      <span className="absolute -top-3 right-4 rotate-3 rounded-full bg-foil px-3 py-1.5 text-xs font-semibold text-ink shadow-md md:right-6">
        best value · save ₱{saving}
      </span>
      <div className="flex items-start gap-3">
        <Dot on={selected} className="mt-1.5 text-foil" />
        <div className="flex-1">
          <p className="font-serif text-2xl md:text-3xl">complete set</p>
          <p className="text-sm text-paper/70">everything, from the same design</p>
        </div>
        <div className="text-right">
          <p className="font-serif text-4xl leading-none tabular-nums md:text-5xl">
            <span className="text-xl md:text-2xl">₱</span>
            {prices.complete}
          </p>
          <p className="mt-1 text-xs text-paper/60">
            <s>₱{separately}</s> · launch price
          </p>
        </div>
      </div>

      <ul className="mt-5 grid grid-cols-4 gap-2 md:gap-3" aria-label="In the complete set">
        {formats.map((f) => (
          <li key={f.label} className="flex flex-col items-center gap-2">
            <span className="flex aspect-square w-full items-center justify-center rounded-xl bg-paper/8 ring-1 ring-paper/10">
              <span style={themeStyle(theme)} className={cn('@container relative overflow-hidden shadow-md ring-1 ring-foil/40', f.ratio, f.round)}>
                <Art kind={template.cover} initial={initial} />
              </span>
            </span>
            <span className="text-center text-[0.7rem] leading-tight text-paper/80 md:text-xs">{f.label}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-paper/75 md:text-sm">
        <Sparkles className="mt-0.5 size-3.5 shrink-0 text-foil" aria-hidden="true" />
        RSVP page with a live guest list, a QR code to your invitation on every file, two free fixes within 48 hours.
      </p>
    </label>
  )
}

function SlugField({ value, onChange, state, error }: { value: string; onChange: (v: string) => void; state: SlugState; error?: string }) {
  const bad = state.kind === 'taken' || state.kind === 'reserved' || state.kind === 'invalid'
  return (
    <div className="mt-4">
      <label htmlFor="co-slug" className="sr-only">
        your invitation link
      </label>
      <div
        className={cn(
          'flex min-h-13 items-center overflow-hidden rounded-2xl border bg-card transition-colors focus-within:border-ink',
          bad || error ? 'border-primary' : state.kind === 'available' ? 'border-leaf/60' : 'border-ink/15',
        )}
      >
        <span className="flex shrink-0 items-center self-stretch whitespace-nowrap bg-muted/60 pl-3.5 pr-1 text-sm text-muted-foreground">starlitinvites.com/</span>
        <input
          id="co-slug"
          value={value}
          onChange={(e) => onChange(e.target.value.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '').slice(0, 40))}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-invalid={bad}
          aria-describedby="co-slug-status"
          className="h-13 min-w-0 flex-1 bg-transparent pl-1 pr-3 font-semibold outline-none"
        />
        <span className="pr-4">
          {state.kind === 'checking' && <Loader2 className="size-4 animate-spin text-muted-foreground" aria-hidden="true" />}
          {state.kind === 'available' && <Check className="size-4 text-leaf" aria-hidden="true" />}
          {bad && <AlertCircle className="size-4 text-primary" aria-hidden="true" />}
        </span>
      </div>
      <p id="co-slug-status" role="status" className="mt-2 min-h-6 text-sm">
        {state.kind === 'checking' && <span className="text-muted-foreground">checking…</span>}
        {state.kind === 'available' && <span className="font-semibold text-leaf">available ✓ it’s yours once you pay</span>}
        {state.kind === 'taken' && (
          <span className="text-primary">
            taken. try{' '}
            <button type="button" onClick={() => onChange(state.suggestion)} className="inline-flex min-h-6 items-center gap-1 font-semibold underline underline-offset-4">
              {state.suggestion}
            </button>
          </span>
        )}
        {state.kind === 'reserved' && <span className="text-primary">that word is saved for our own pages. Try another.</span>}
        {state.kind === 'invalid' && <span className="text-primary">{state.reason}</span>}
      </p>
    </div>
  )
}

const inputCls = (bad: boolean) =>
  cn(
    'h-13 w-full rounded-2xl border bg-card px-4 outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-ink',
    bad ? 'border-primary' : 'border-ink/15',
  )

function Field({
  id,
  label,
  required,
  error,
  help,
  className,
  children,
}: {
  id: string
  label: string
  required?: boolean
  error?: string
  help?: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
        {required && <span className="text-primary"> *</span>}
      </label>
      {children}
      {(error || help) && (
        <p className={cn('mt-1.5 flex items-center gap-1.5 text-xs', error ? 'text-primary' : 'text-muted-foreground')}>
          {error && <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />}
          {error ?? help}
        </p>
      )}
    </div>
  )
}

/** Why the server didn't take the order, in words. */
function Refused({ message, design }: { message: string; design?: string }) {
  return (
    <p role="alert" className="mx-auto mb-3 flex max-w-xl items-start gap-2 text-sm font-semibold text-primary">
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span>
        {message}{' '}
        {design && (
          <a href={`/ph/create/${design}?check=1`} className="underline underline-offset-4">
            edit my invitation
          </a>
        )}
      </span>
    </p>
  )
}

function ContinueButton({ busy, onClick, className }: { busy: boolean; onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className={cn(
        'group inline-flex min-h-13 items-center justify-center gap-2 rounded-full bg-primary px-6 font-semibold text-primary-foreground shadow-[0_3px_0_0_var(--ink)] transition-transform hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-80',
        className,
      )}
    >
      {busy ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : null}
      continue to GCash
      {!busy && <ArrowRight className="size-5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />}
    </button>
  )
}

function Summary({
  template,
  draft,
  theme,
  product,
  rsvpPlus,
  slug,
  total,
  busy,
  onContinue,
  code,
  refused,
}: {
  template: Template
  draft: Draft
  theme: ReturnType<typeof paletteOf>['theme']
  product: ProductKey
  rsvpPlus: boolean
  slug: string | null
  total: number
  busy: boolean
  onContinue: () => void
  /** The order's code; a real one comes with the order itself. */
  code: string | null
  refused: React.ReactNode
}) {
  const { prices } = useCatalog()
  const [copied, setCopied] = useState(false)
  const name = draft.fields.name.trim() || 'Your Name'
  return (
    <div className="rounded-[1.5rem] border border-ink/10 bg-card p-5 shadow-[0_24px_48px_-32px_oklch(0.23_0.028_20/0.5)] md:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 id="co-summary" className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-primary">
          <Sparkle /> order summary
        </h2>
        {code && (
        <button
          type="button"
          onClick={() => {
            navigator.clipboard?.writeText(code).catch(() => {})
            setCopied(true)
            setTimeout(() => setCopied(false), 1800)
          }}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-ink/15 bg-paper px-3 font-mono text-xs font-semibold tracking-wider"
          aria-label={`Order code ${code}, copy`}
        >
          {code}
          {copied ? <Check className="size-3.5 text-leaf" aria-hidden="true" /> : <Copy className="size-3.5 opacity-60" aria-hidden="true" />}
        </button>
        )}
      </div>

      <div className="mt-4 flex items-center gap-4">
        <div style={themeStyle(theme)} className="relative w-16 shrink-0 rounded-xl bg-paper p-1.5 ring-1 ring-ink/10">
          <ShapedPhoto shape="arch" photo={draft.photos.hero} initial={initialsOf(name)} className="w-full" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-2xl leading-tight">
            <NameText name={name} style={template.look.name} />
          </p>
          <p className="text-sm leading-snug text-muted-foreground">
            {template.name}
            <span className="block text-xs">{dateLabel(draft.fields.date)}</span>
          </p>
          <a href={`/ph/create/${template.slug}`} className="text-xs font-semibold text-primary underline-offset-4 hover:underline">
            edit design
          </a>
        </div>
      </div>

      <dl className="mt-5 flex flex-col gap-2 border-t border-ink/10 pt-4 text-sm">
        <div className="flex items-baseline justify-between gap-3">
          <dt>
            {productName[product]}
            {product === 'complete' && <span className="block text-xs text-muted-foreground">Live Invitation, image, reel & print PDF</span>}
            {(product === 'image' || product === 'reel') && <span className="block text-xs text-muted-foreground">file only</span>}
          </dt>
          <dd className="font-serif text-base tabular-nums">₱{prices[product]}</dd>
        </div>
        {rsvpPlus && (
          <div className="flex items-baseline justify-between gap-3">
            <dt>RSVP Plus</dt>
            <dd className="font-serif text-base tabular-nums">₱{prices.rsvpPlus}</dd>
          </div>
        )}
        {slug && (
          <div className="flex items-baseline justify-between gap-3 text-muted-foreground">
            <dt>link</dt>
            <dd className="min-w-0 truncate text-right text-xs">starlitinvites.com/{slug}</dd>
          </div>
        )}
      </dl>

      <div className="mt-4 flex items-end justify-between border-t border-ink/10 pt-4">
        <div>
          <p className="text-sm font-semibold">total</p>
          <p className="text-xs text-muted-foreground">launch price · GCash</p>
        </div>
        <p className="font-serif text-5xl leading-none tabular-nums">
          <span className="text-2xl">₱</span>
          {total}
        </p>
      </div>

      {refused && <div className="mt-5 hidden lg:block">{refused}</div>}
      <ContinueButton busy={busy} onClick={onContinue} className="mt-5 hidden w-full lg:inline-flex" />

      <ul className="mt-5 flex flex-col gap-2 text-xs text-muted-foreground">
        {['pay with GCash, then send the screenshot on Messenger', 'confirmed within about 1 hour (8am–10pm)', 'two free fixes within 48 hours', 'your private order link comes next. No account needed.'].map((t) => (
          <li key={t} className="flex items-start gap-2">
            <Check className="mt-0.5 size-3.5 shrink-0 text-leaf" aria-hidden="true" /> {t}
          </li>
        ))}
      </ul>
    </div>
  )
}

type DevState = 'filled' | 'taken' | 'reserved' | 'invalid' | 'image' | 'errors'

function DevSwitcher({ onState }: { onState: (s: DevState) => void }) {
  const [open, setOpen] = useState(false)
  const dev = useDevTools()
  if (!dev) return null
  const states: { value: DevState; label: string }[] = [
    { value: 'filled', label: 'fill in sample details' },
    { value: 'taken', label: 'link: taken' },
    { value: 'reserved', label: 'link: reserved word' },
    { value: 'invalid', label: 'link: too short' },
    { value: 'image', label: 'image only (file only)' },
    { value: 'errors', label: 'show errors' },
  ]
  return (
    <div className="fixed bottom-24 right-3 z-[80] text-sm lg:bottom-3">
      {open && (
        <div className="mb-2 w-56 rounded-2xl border border-ink/15 bg-card p-2 shadow-xl">
          <p className="px-2 pb-1 pt-1 text-xs font-semibold uppercase tracking-[0.18em] text-primary">dev · checkout</p>
          {states.map((s) => (
            <button key={s.value} type="button" onClick={() => onState(s.value)} className="flex min-h-10 w-full items-center rounded-xl px-2 text-left hover:bg-muted">
              {s.label}
            </button>
          ))}
        </div>
      )}
      <button type="button" onClick={() => setOpen((o) => !o)} className="min-h-10 rounded-full bg-ink px-3 text-xs font-semibold text-paper shadow-lg">
        dev states
      </button>
    </div>
  )
}
