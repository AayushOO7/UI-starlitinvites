'use client'

import { useCatalog, useOrdering } from '@/components/catalog'
import { cameFrom } from '@/lib/came-from'
import { ask, sendPhoto, sendPhotos } from '@/lib/shop-api'
import { useDevTools } from '@/lib/dev'
import { useEffect, useMemo, useRef, useState } from 'react'
import { AlertCircle, ArrowRight, Check, ImagePlus, Loader2, MessageCircle, Sparkles, X } from 'lucide-react'
import { Art } from '@/components/art'
import { BottomSheet } from '@/components/bottom-sheet'
import { DatePicker } from '@/components/editor/date-picker'
import { compressPhoto } from '@/components/editor/photo-frame'
import { Sparkle } from '@/components/motifs'
import { TemplateCover } from '@/components/template-card'
import { changeOptions, customSteps, customTouch, examples, nextAvailable, requestKey, type ChangeId } from '@/lib/custom'
import { beaDate, phToday } from '@/lib/dates'
import { themeStyle } from '@/lib/invitations'
import { formatMobile, isValidMobile, normalizeMobile } from '@/lib/orders'
import { formatPeso } from '@/lib/pricing'
import { messengerUrl } from '@/lib/site-data'
import { dateLabel, draftKey, normalizeDraft, type Draft, type Template } from '@/lib/templates'
import { cn } from '@/lib/utils'

// B12 · Custom Touch request (FR-61…FR-65): from ₱999, about 2–3 days, 2 revision rounds.
// Story + examples on the left, the request form on the right (phones: the form comes first).
// States: open · slots full (shows the next available date, FR-65) · sent (reply on Messenger).

type View = 'open' | 'full' | 'sent'
type Sent = { code: string; template: string; changes: ChangeId[]; note: string; date: string; images: number; name: string }

export function CustomTouch({ initialTemplate, full = false }: { initialTemplate?: string; full?: boolean }) {
  const ordering = useOrdering()
  const [refused, setRefused] = useState('')
  const { prices, templates, getTemplate, shows, kindLabel } = useCatalog()
  const [template, setTemplate] = useState<Template | null>(null)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [picking, setPicking] = useState(false)
  const [changes, setChanges] = useState<ChangeId[]>([])
  const [note, setNote] = useState('')
  const [date, setDate] = useState('')
  const [images, setImages] = useState<string[]>([])
  const [imgBusy, setImgBusy] = useState(false)
  const [imgError, setImgError] = useState('')
  const [name, setName] = useState('')
  const [mobile, setMobile] = useState('')
  const [showErrors, setShowErrors] = useState(false)
  const [view, setView] = useState<View>(full ? 'full' : 'open')
  const [sent, setSent] = useState<Sent | null>(null)
  const [busy, setBusy] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const today = phToday()

  // The design: from ?template=, else the draft edited most recently on this device (FR-61: attached automatically).
  useEffect(() => {
    const drafts: Draft[] = []
    try {
      for (const t of templates) {
        const raw = localStorage.getItem(draftKey(t.slug))
        if (raw) drafts.push(normalizeDraft(t, JSON.parse(raw)))
      }
      const saved = JSON.parse(localStorage.getItem('starlit:checkout') || '{}')
      if (saved.name) setName(saved.name)
      if (saved.mobile) setMobile(saved.mobile)
    } catch {}
    const t = (initialTemplate && getTemplate(initialTemplate)) || getTemplate(drafts.sort((a, b) => b.updatedAt - a.updatedAt)[0]?.template ?? '')
    if (t) choose(t, drafts.find((d) => d.template === t.slug) ?? null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTemplate])

  const choose = (t: Template, d?: Draft | null) => {
    let dd = d ?? null
    if (dd === null) {
      try {
        const raw = localStorage.getItem(draftKey(t.slug))
        if (raw) dd = normalizeDraft(t, JSON.parse(raw))
      } catch {}
    }
    setTemplate(t)
    setDraft(dd)
    if (dd?.fields.date && !date) setDate(dd.fields.date)
  }

  const digits = normalizeMobile(mobile)
  const errors = useMemo(() => {
    const e: Record<string, string> = {}
    if (!template) e.template = 'pick the design to start from'
    if (!changes.length && note.trim().length < 10) e.changes = 'pick what to change, or tell us in a sentence'
    if (!date) e.date = 'the event date, so we can plan your slot'
    if (!name.trim()) e.name = 'your name, so we know who’s asking'
    if (!isValidMobile(digits)) e.mobile = 'a PH mobile number (9xx xxx xxxx)'
    return e
  }, [template, changes, note, date, name, digits])

  const addImages = async (files: FileList | null) => {
    if (!files) return
    setImgError('')
    setImgBusy(true)
    const room = 5 - images.length
    const next: string[] = []
    for (const f of Array.from(files).slice(0, room)) {
      try {
        next.push(await compressPhoto(f))
      } catch (err) {
        setImgError(err instanceof Error ? err.message : 'That file didn’t work. Try a JPG or PNG.')
      }
    }
    if (files.length > room) setImgError('Up to 5 pictures. The first ones were kept.')
    setImages((x) => [...x, ...next])
    setImgBusy(false)
  }

  const submit = async () => {
    const first = Object.keys(errors)[0]
    if (first) {
      setShowErrors(true)
      document.getElementById(`ct-${first}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    setBusy(true)
    setRefused('')
    if (ordering) {
      const s = { template: template!.slug, changes, note: note.trim(), date, images: images.length, name: name.trim() }
      try {
        const [pictures, own] = await Promise.all([Promise.all(images.map(sendPhoto)), draft && sendPhotos(draft)])
        const res = await ask<{ code: string }>('requests', { design: s.template, draft: own, changes, note: s.note, date, pictures, name: s.name, mobile: digits, from: cameFrom() })
        if (res.ok) {
          setSent({ ...s, code: res.data.code })
          setView('sent')
          window.scrollTo({ top: 0, behavior: 'smooth' })
        } else setRefused(res.message)
      } catch (e) {
        setRefused(e instanceof Error ? e.message : 'Your pictures didn’t arrive. Please try again.')
      }
      setBusy(false)
      return
    }
    setTimeout(() => {
      const s: Sent = { code: 'CT-4F2K', template: template!.slug, changes, note: note.trim(), date, images: images.length, name: name.trim() }
      try {
        localStorage.setItem(requestKey, JSON.stringify(s))
      } catch {}
      setSent(s)
      setView('sent')
      setBusy(false)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }, 700)
  }

  const err = (k: string) => (showErrors ? errors[k] : undefined)
  const chatTop = `${messengerUrl}?text=${encodeURIComponent(`Hi Starlit Invites! I’d like a Custom Touch${template ? ` on the ${template.name} design` : ''}.`)}`

  return (
    <div className="mx-auto max-w-7xl px-5 pb-20 pt-10 md:px-8 md:pt-16">
      {/* hero */}
      <div className="max-w-3xl">
        <p className="mb-3 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-primary">
          <Sparkle /> Custom Touch
        </p>
        <h1 className="font-serif text-[2.6rem] leading-[1.02] tracking-tight text-balance md:text-7xl" style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}>
          make it unmistakably <em className="text-primary">yours.</em>
        </h1>
        <p className="mt-4 max-w-xl text-muted-foreground md:text-lg">We personalize a design for you: family colours, extra pages, a lola’s favourite flower. Your draft comes along.</p>
        <ul className="mt-5 flex flex-wrap gap-2 text-sm font-semibold">
          {[`from ₱${formatPeso(prices.customFrom)}`, `usually ${customTouch.turnaround}`, `${customTouch.revisions} revision rounds`].map((x) => (
            <li key={x} className="rounded-full bg-card px-3.5 py-1.5 ring-1 ring-ink/10">
              {x}
            </li>
          ))}
        </ul>
        <a href={chatTop} target="_blank" rel="noopener" className="mt-5 inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline decoration-foil decoration-2 underline-offset-[6px] hover:text-primary">
          <MessageCircle className="size-4" aria-hidden="true" /> rather chat? message us on Messenger
        </a>
      </div>

      <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-12 lg:mt-14 lg:grid-cols-[minmax(0,1fr)_28rem] lg:gap-16">
        {/* right on desktop, first on phones: the form */}
        <section aria-label="Your request" className="lg:order-2 lg:sticky lg:top-24 lg:self-start">
          {view === 'sent' && sent ? (
            <Confirmation sent={sent} />
          ) : (
            <div className="rounded-[1.75rem] border border-ink/10 bg-card p-5 shadow-[0_24px_48px_-32px_oklch(0.23_0.028_20/0.5)] md:p-6">
              {view === 'full' && (
                <div role="status" className="mb-5 rounded-2xl bg-foil/20 p-4 text-sm">
                  <p className="font-semibold">This week’s slots are full.</p>
                  <p className="mt-0.5 text-muted-foreground">
                    Next available: <span className="font-semibold text-ink">{nextAvailable()}</span>. Send your request now and we’ll save you a spot.
                  </p>
                </div>
              )}

              <h2 className="font-serif text-2xl">your request</h2>

              {/* 1 · design */}
              <div id="ct-template" className="mt-4">
                <p className="mb-1.5 text-sm font-semibold">the design you started from</p>
                {template ? (
                  <div className="flex items-center gap-3 rounded-2xl bg-paper p-2.5 ring-1 ring-ink/10">
                    <div
                      style={themeStyle((draft ? template.palettes.find((p) => p.id === draft.palette) : undefined)?.theme ?? template.palettes[0].theme)}
                      className="@container relative aspect-[4/5] w-14 shrink-0 overflow-hidden rounded-xl bg-paper ring-1 ring-ink/10"
                    >
                      <Art kind={template.cover} initial={template.sample.fields.name.charAt(0)} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-serif text-lg italic leading-tight">{template.name}</p>
                      <p className="truncate text-xs text-muted-foreground">{kindLabel(template)}</p>
                      <p className="truncate text-xs text-muted-foreground">{draft ? `your draft: ${draft.fields.name || 'untitled'} · ${dateLabel(draft.fields.date)}` : 'no draft yet: we’ll start from the sample'}</p>
                    </div>
                    <button type="button" onClick={() => setPicking(true)} className="inline-flex min-h-11 shrink-0 items-center rounded-full px-3 text-sm font-semibold text-primary hover:bg-muted">
                      change
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setPicking(true)}
                    className={cn('flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed text-sm font-semibold', err('template') ? 'border-primary text-primary' : 'border-ink/20')}
                  >
                    <Sparkles className="size-4" aria-hidden="true" /> pick a design
                  </button>
                )}
                <FieldError msg={err('template')} />
              </div>

              {/* 2 · changes */}
              <fieldset id="ct-changes" className="mt-6">
                <legend className="mb-2 text-sm font-semibold">what would you like changed?</legend>
                <div className="flex flex-wrap gap-2">
                  {changeOptions.map((c) => {
                    const on = changes.includes(c.id)
                    return (
                      <button
                        key={c.id}
                        type="button"
                        aria-pressed={on}
                        title={c.hint}
                        onClick={() => setChanges((x) => (on ? x.filter((y) => y !== c.id) : [...x, c.id]))}
                        className={cn('inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold transition-colors', on ? 'border-ink bg-ink text-paper' : 'border-ink/15 bg-paper hover:border-ink/40')}
                      >
                        {on && <Check className="size-3.5" aria-hidden="true" />}
                        {c.label}
                      </button>
                    )
                  })}
                </div>
                <label htmlFor="ct-note" className="sr-only">
                  Tell us more
                </label>
                <textarea
                  id="ct-note"
                  value={note}
                  onChange={(e) => setNote(e.target.value.slice(0, 600))}
                  rows={4}
                  placeholder={changes.length ? changeOptions.find((c) => c.id === changes[changes.length - 1])?.hint : 'Tell us in your own words. e.g. “Can we add the full entourage and use our motif, dusty blue?”'}
                  className={cn('mt-3 w-full resize-none rounded-2xl border bg-paper p-3.5 text-sm outline-none focus:border-ink', err('changes') ? 'border-primary' : 'border-ink/15')}
                />
                <p className="mt-1 text-right text-xs text-muted-foreground">{note.length}/600</p>
                <FieldError msg={err('changes')} />
              </fieldset>

              {/* 3 · date */}
              <div id="ct-date" className="mt-4">
                <label htmlFor="ct-date-btn" className="mb-1.5 block text-sm font-semibold">
                  event date
                </label>
                <DatePicker id="ct-date-btn" label="event date" value={date} onChange={setDate} min={today} invalid={Boolean(err('date'))} />
                <FieldError msg={err('date')} />
              </div>

              {/* 4 · reference images */}
              <div className="mt-6">
                <p className="text-sm font-semibold">reference pictures (optional)</p>
                <p className="text-xs text-muted-foreground">Up to 5: a motif, a flower, an invitation you loved.</p>
                <ul className="mt-3 grid grid-cols-5 gap-2">
                  {images.map((src, i) => (
                    <li key={i} className="relative aspect-square overflow-hidden rounded-xl ring-1 ring-ink/10">
                      {/* eslint-disable-next-line @next/next/no-img-element -- device photo (data URL) */}
                      <img src={src} alt={`Reference ${i + 1}`} className="size-full object-cover" />
                      <button type="button" onClick={() => setImages((x) => x.filter((_, j) => j !== i))} aria-label={`Remove reference ${i + 1}`} className="absolute right-0.5 top-0.5 grid size-7 place-items-center rounded-full bg-ink/75 text-paper">
                        <X className="size-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                  {images.length < 5 && (
                    <li>
                      <button
                        type="button"
                        onClick={() => fileRef.current?.click()}
                        disabled={imgBusy}
                        aria-label="Add reference pictures"
                        className="grid aspect-square w-full place-items-center rounded-xl border-2 border-dashed border-ink/20 text-muted-foreground hover:border-ink/40"
                      >
                        {imgBusy ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <ImagePlus className="size-5" aria-hidden="true" />}
                      </button>
                    </li>
                  )}
                </ul>
                <input ref={fileRef} type="file" tabIndex={-1} aria-label="Reference pictures" accept="image/*" multiple className="sr-only" onChange={(e) => {
                  addImages(e.target.files)
                  e.target.value = ''
                }} />
                <FieldError msg={imgError || undefined} soft />
              </div>

              {/* 5 · contact */}
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div id="ct-name">
                  <label htmlFor="ct-name-in" className="mb-1.5 block text-sm font-semibold">
                    your name
                  </label>
                  <input
                    id="ct-name-in"
                    value={name}
                    onChange={(e) => setName(e.target.value.slice(0, 60))}
                    autoComplete="name"
                    placeholder="e.g. Grace Santos"
                    className={cn('h-12 w-full rounded-2xl border bg-paper px-4 outline-none focus:border-ink', err('name') ? 'border-primary' : 'border-ink/15')}
                  />
                  <FieldError msg={err('name')} />
                </div>
                <div id="ct-mobile">
                  <label htmlFor="ct-mobile-in" className="mb-1.5 block text-sm font-semibold">
                    mobile number
                  </label>
                  <div className={cn('flex h-12 items-center gap-2 rounded-2xl border bg-paper focus-within:border-ink', err('mobile') ? 'border-primary' : 'border-ink/15')}>
                    <span className="flex h-full items-center border-r border-ink/15 pl-3 pr-2 text-sm font-semibold">+63</span>
                    <input
                      id="ct-mobile-in"
                      value={formatMobile(digits)}
                      onChange={(e) => setMobile(normalizeMobile(e.target.value).slice(0, 10))}
                      inputMode="tel"
                      autoComplete="tel-national"
                      placeholder="917 123 4567"
                      className="h-full min-w-0 flex-1 bg-transparent pr-3 outline-none"
                    />
                  </div>
                  <FieldError msg={err('mobile')} />
                </div>
              </div>

              <FieldError msg={refused} />
              <button
                type="button"
                onClick={submit}
                disabled={busy}
                className="mt-6 flex min-h-13 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 font-semibold text-primary-foreground shadow-[0_3px_0_0_var(--ink)] transition-transform active:scale-[0.98] disabled:opacity-80"
              >
                {busy && <Loader2 className="size-5 animate-spin" aria-hidden="true" />}
                {view === 'full' ? 'request a spot' : 'send my request'}
                {!busy && <ArrowRight className="size-5" aria-hidden="true" />}
              </button>
              <p className="mt-2 text-center text-xs text-muted-foreground">No payment yet. We send a quote first, on Messenger.</p>
            </div>
          )}
        </section>

        {/* left on desktop: examples + how it works */}
        <div className="flex flex-col gap-14 lg:order-1">
          <section aria-labelledby="ct-examples">
            <h2 id="ct-examples" className="font-serif text-3xl md:text-4xl">
              before & <em className="text-primary">after.</em>
            </h2>
            <ul className="mt-6 flex flex-col gap-6">
              {examples.filter((ex) => shows(ex.template)).map((ex) => {
                const t = getTemplate(ex.template)!
                const from = t.palettes.find((p) => p.id === ex.from) ?? t.palettes[0]
                const to = t.palettes.find((p) => p.id === ex.to) ?? t.palettes[1]
                return (
                  <li key={ex.template} className="rounded-[1.5rem] bg-kraft/50 p-4 md:p-5">
                    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                      <figure>
                        <TemplateCover template={t} palette={from} badges={false} />
                        <figcaption className="mt-2 text-center text-xs text-muted-foreground">the design</figcaption>
                      </figure>
                      <ArrowRight className="size-5 text-primary" aria-hidden="true" />
                      <figure className="relative">
                        <TemplateCover template={t} palette={to} badges={false} className="ring-2 ring-foil" />
                        <span className="absolute -right-1 -top-2 rotate-3 rounded-full bg-foil px-2 py-0.5 text-[0.65rem] font-semibold text-ink shadow">Custom Touch</span>
                        <figcaption className="mt-2 text-center text-xs text-muted-foreground">made theirs</figcaption>
                      </figure>
                    </div>
                    <p className="mt-3 text-sm">
                      <span className="font-serif italic">{t.name}</span> · {ex.note}
                    </p>
                  </li>
                )
              })}
            </ul>
          </section>

          <section aria-labelledby="ct-how">
            <h2 id="ct-how" className="font-serif text-3xl md:text-4xl">
              how it <em className="text-primary">works.</em>
            </h2>
            <ol className="mt-6 flex flex-col">
              {customSteps.map((s, i) => (
                <li key={s.title} className="relative flex gap-5 pb-7 last:pb-0">
                  {i < customSteps.length - 1 && <span aria-hidden="true" className="absolute bottom-0 left-[1.4rem] top-14 border-l-2 border-dotted border-ink/25" />}
                  <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-full border-2 border-ink bg-paper font-serif text-xl italic">
                    {i + 1}
                  </span>
                  <div className="pt-1">
                    <h3 className="font-serif text-2xl leading-tight">{s.title}</h3>
                    <p className="mt-1 max-w-md leading-relaxed text-muted-foreground">{s.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>

      <BottomSheet open={picking} onClose={() => setPicking(false)} title="which design?">
        <ul className="grid grid-cols-3 gap-3">
          {templates.map((t) => (
            <li key={t.slug}>
              <button
                type="button"
                onClick={() => {
                  choose(t)
                  setPicking(false)
                }}
                className={cn('w-full rounded-2xl p-1.5 text-left', template?.slug === t.slug ? 'ring-2 ring-ink' : 'hover:bg-muted')}
              >
                <TemplateCover template={t} badges={false} className="rounded-xl" />
                <span className="mt-1.5 block truncate text-xs font-semibold">{t.name}</span>
                <span className="block truncate text-[0.65rem] text-muted-foreground">{kindLabel(t)}</span>
              </button>
            </li>
          ))}
        </ul>
      </BottomSheet>

      <DevSwitcher onState={(s) => {
        if (s === 'sent') {
          setSent({ code: 'CT-4F2K', template: template?.slug ?? 'capiz-at-dusk', changes: ['colours', 'pages'], note: 'Our motif is dusty blue, and please add the full entourage.', date: date || beaDate(), images: 2, name: name || 'Grace Santos' })
          setView('sent')
        } else setView(s)
      }} />
    </div>
  )
}

function FieldError({ msg, soft }: { msg?: string; soft?: boolean }) {
  if (!msg) return null
  return (
    <p className={cn('mt-1.5 flex items-center gap-1.5 text-xs', soft ? 'text-muted-foreground' : 'text-primary')}>
      <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" /> {msg}
    </p>
  )
}

function Confirmation({ sent }: { sent: Sent }) {
  const ordering = useOrdering() // then we already have their pictures
  const { getTemplate } = useCatalog()
  const t = getTemplate(sent.template)
  const what = sent.changes.map((c) => changeOptions.find((o) => o.id === c)?.label).filter(Boolean).join(', ')
  const msg = [
    `Hi Starlit Invites! I sent a Custom Touch request: ${sent.code}.`,
    `Design: ${t?.name ?? sent.template}`,
    what && `Changes: ${what}`,
    sent.note && `Details: ${sent.note}`,
    `Event date: ${dateLabel(sent.date).replace(' · ', ', ')}`,
    sent.images && !ordering ? `I have ${sent.images} reference picture${sent.images > 1 ? 's' : ''} to send here.` : '',
  ]
    .filter(Boolean)
    .join('\n')
  return (
    <div role="status" className="rounded-[1.75rem] bg-ink p-6 text-paper md:p-8">
      <span className="grid size-12 place-items-center rounded-full bg-foil text-ink">
        <Check className="size-6" aria-hidden="true" />
      </span>
      <p className="mt-5 text-xs font-semibold uppercase tracking-[0.22em] text-foil">request {sent.code}</p>
      <h2 className="mt-2 font-serif text-3xl leading-tight">salamat, {sent.name.split(' ')[0]}! we’ll reply on Messenger within 1 business day.</h2>
      <p className="mt-3 text-paper/75">With a quote and a date. To make sure we can reply, send us your request on Messenger now: it’s already written for you.</p>
      <a
        href={`${messengerUrl}?text=${encodeURIComponent(msg)}`}
        target="_blank"
        rel="noopener"
        className="mt-6 flex min-h-13 items-center justify-center gap-2 rounded-full bg-paper font-semibold text-ink shadow-[0_3px_0_0_var(--foil)]"
      >
        <MessageCircle className="size-5" aria-hidden="true" /> open Messenger
      </a>
      <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 border-t border-paper/15 pt-5 text-sm">
        <dt className="text-paper/60">design</dt>
        <dd>{t?.name}</dd>
        {what && (
          <>
            <dt className="text-paper/60">changes</dt>
            <dd>{what}</dd>
          </>
        )}
        <dt className="text-paper/60">event</dt>
        <dd>{dateLabel(sent.date)}</dd>
        {sent.images > 0 && (
          <>
            <dt className="text-paper/60">pictures</dt>
            <dd>{sent.images}{ordering ? ' · we have them' : ' · send them in the chat too'}</dd>
          </>
        )}
      </dl>
    </div>
  )
}

function DevSwitcher({ onState }: { onState: (s: View) => void }) {
  const [open, setOpen] = useState(false)
  const dev = useDevTools()
  if (!dev) return null
  return (
    <div className="fixed bottom-3 right-3 z-[80] text-sm">
      {open && (
        <div className="mb-2 w-52 rounded-2xl border border-ink/15 bg-card p-2 shadow-xl">
          <p className="px-2 pb-1 pt-1 text-xs font-semibold uppercase tracking-[0.18em] text-primary">dev · custom touch</p>
          {(['open', 'full', 'sent'] as View[]).map((s) => (
            <button key={s} type="button" onClick={() => onState(s)} className="flex min-h-10 w-full items-center rounded-xl px-2 text-left hover:bg-muted">
              {s === 'open' ? 'open' : s === 'full' ? 'slots full' : 'request sent'}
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
