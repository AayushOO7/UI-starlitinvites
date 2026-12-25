'use client'

import { useCatalog, useOrdering } from '@/components/catalog'
import { ask, sendPhotos } from '@/lib/shop-api'
import { phToday } from '@/lib/dates'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Link2, Loader2, MessageCircle, RotateCcw, Sparkles } from 'lucide-react'
import { formatPeso } from '@/lib/pricing'
import { messengerUrl } from '@/lib/site-data'
import type { Draft, DraftError, EditorStep, FieldKey, Template } from '@/lib/templates'
import { decodeDraft, draftKey, encodeDraft, newDraft, normalizeDraft, validateDraft } from '@/lib/templates'
import { cn } from '@/lib/utils'
import { sampleLeft, type SampleLeft } from '@/lib/samples'
import { freeFixStatus, orderPath, siteHost, type RealOrder } from '@/lib/orders'
import { FixSheet } from './fix-sheet'
import { FileModeContext } from '@/components/files/shared'
import { SampleCheck } from './sample-check'
import { StepChips, StepPanel } from './controls'
import { Preview, previewTabs, type PreviewTab } from './preview'
import { SnapSheet, type Snap } from './snap-sheet'

// The editor (B3, FR-08–FR-19). Phones: the preview on top, the controls in a bottom sheet that
// snaps to 3 heights, a sticky bar with "preview & continue". Desktop: preview left (~60%),
// controls right. The draft autosaves on the device (FR-14); "copy draft link" moves it to another
// device. Continue validates (FR-15) and jumps to the first thing that's missing.

type SaveState = 'idle' | 'saving' | 'saved' | 'saved-no-photos'

/** `fix`: the words of an order that is already paid. They go to our server, not to checkout. */
export function Editor({ template, fix }: { template: Template; fix?: RealOrder }) {
  const key = fix ? `starlit:fix:${fix.order.id}:${fix.order.fixesUsed ?? 0}` : draftKey(template.slug)
  const { prices } = useCatalog()
  const ordering = useOrdering()
  const [copying, setCopying] = useState(false)
  const [opening, setOpening] = useState(false) // a draft link is on its way: typing now would be lost
  const [draft, setDraft] = useState<Draft>(() => (fix ? normalizeDraft(template, fix.draft) : newDraft(template)))
  const [loaded, setLoaded] = useState(false)
  const [step, setStep] = useState<EditorStep>('details')
  const [snap, setSnap] = useState<Snap>('half')
  const [tab, setTab] = useState<PreviewTab>(() => (fix?.order.product === 'image' || fix?.order.product === 'reel' ? fix.order.product : 'live'))
  const [activeField, setActiveField] = useState<string | null>(null)
  const [errors, setErrors] = useState<DraftError[]>([])
  const [showErrors, setShowErrors] = useState(false)
  const [save, setSave] = useState<SaveState>('idle')
  const [toast, setToast] = useState<string | null>(null)
  const [checking, setChecking] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const flash = useCallback((msg: string) => {
    setToast(msg)
    setTimeout(() => setToast((t) => (t === msg ? null : t)), 2800)
  }, [])

  // Load: a shared draft link wins, then this device's draft, then the template's sample.
  useEffect(() => {
    const code = fix ? null : new URLSearchParams(window.location.search).get('draft')
    // A link to a draft we keep ("d_…"): words and photos come from the server.
    if (code?.startsWith('d_')) {
      let current = true
      setOpening(true)
      flash('Opening your draft…')
      void ask<{ design: string; draft: Partial<Draft> }>(`drafts/${encodeURIComponent(code)}`).then((res) => {
        if (!current) return
        setOpening(false)
        // no connection: the link stays in the address, so loading the page again tries again
        if (res.ok || res.status === 404) window.history.replaceState(null, '', window.location.pathname)
        if (res.ok && res.data.design === template.slug) {
          setDraft({ ...normalizeDraft(template, res.data.draft), updatedAt: Date.now() })
          flash('Draft opened, photos too. Changes stay on this device.')
        } else {
          try {
            const raw = localStorage.getItem(key)
            if (raw) setDraft(normalizeDraft(template, JSON.parse(raw)))
          } catch {}
          flash(res.ok || res.status === 404 ? 'This draft link doesn’t work anymore. Ask for a new one.' : res.message)
        }
        setLoaded(true)
      })
      return () => {
        current = false
      }
    }
    let next: Draft | null = code ? decodeDraft(template, code) : null
    if (next) {
      flash('Draft opened. Add your photos again on this device.')
      window.history.replaceState(null, '', window.location.pathname)
    } else {
      try {
        const raw = localStorage.getItem(key)
        if (raw) next = normalizeDraft(template, JSON.parse(raw))
      } catch {}
    }
    // A page kept in a cache for a while still says its old "today": start the sample from the real one.
    if (!fix && !next && document.documentElement.dataset.today !== phToday()) {
      document.documentElement.dataset.today = phToday()
      next = newDraft(template)
    }
    // Coming from a design's detail page with a palette picked there.
    const pal = fix ? null : new URLSearchParams(window.location.search).get('palette')
    if (pal && template.palettes.some((p) => p.id === pal)) {
      next = { ...(next ?? newDraft(template)), palette: pal }
      window.history.replaceState(null, '', window.location.pathname)
    }
    if (next) setDraft(next)
    if (fix?.order.photosGone && !next) flash('We deleted your photos 30 days after delivery. Add them again in “photos”.')
    // sent back from checkout: show what is still ours
    if (new URLSearchParams(window.location.search).get('check')) {
      setChecking(true)
      window.history.replaceState(null, '', window.location.pathname)
    }
    setLoaded(true)
  }, [template, flash, key, fix])

  // Autosave on the device, a moment after each change (FR-14).
  useEffect(() => {
    if (!loaded) return
    setSave('saving')
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      try {
        localStorage.setItem(key, JSON.stringify(draft))
        setSave('saved')
      } catch {
        // Too big for this phone's storage (photos): keep the words, photos stay until the tab closes.
        try {
          const photos = Object.fromEntries(Object.entries(draft.photos).map(([k, p]) => [k, p?.src ? (template.art[k] ? { src: '', art: template.art[k], zoom: 1, x: 0, y: 0 } : null) : p]))
          localStorage.setItem(key, JSON.stringify({ ...draft, photos }))
          setSave('saved-no-photos')
        } catch {
          setSave('idle')
        }
      }
    }, 450)
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current)
    }
  }, [draft, loaded, template, key])

  // Once the customer has tried to continue, keep the error list live as they fix things.
  useEffect(() => {
    if (showErrors) setErrors(validateDraft(template, draft))
  }, [draft, showErrors, template])

  const update = (fn: (d: Draft) => Draft) => setDraft((d) => ({ ...fn(d), updatedAt: Date.now() }))

  const focusTarget = (target: string) => {
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const el = document.getElementById(`field-${target}`)
        el?.scrollIntoView({ block: 'center', behavior: 'smooth' })
        el?.focus({ preventScroll: true })
      }),
    )
  }

  /** Tap-to-edit from the preview (FR-9): open the right step and focus the field. */
  const edit = (target: string) => {
    const nextStep: EditorStep =
      target === 'photos' ? 'photos' : ['extras', 'lists', 'program', 'notes'].includes(target) ? 'extras' : target === 'look' ? 'look' : 'details'
    setStep(nextStep)
    setSnap((s) => (s === 'peek' ? 'half' : s))
    if (nextStep === 'details') {
      setActiveField(target)
      focusTarget(target)
    } else if (nextStep === 'extras') focusTarget(target === 'extras' ? 'lists' : target)
  }

  /** From the sample check: close it and go to the words to change. */
  const changeSample = (x: SampleLeft) => {
    setChecking(false)
    setSnap('full')
    edit(x.field)
  }

  const goStep = (s: EditorStep) => {
    setStep(s)
    setSnap((x) => (x === 'peek' ? 'half' : x))
    document.getElementById('editor-panel-top')?.scrollIntoView({ block: 'start' })
  }

  const continueToCheckout = () => {
    const errs = validateDraft(template, draft)
    setErrors(errs)
    setShowErrors(true)
    if (errs.length) {
      const first = errs[0]
      setStep(first.step)
      setSnap('full')
      flash(errs.length === 1 ? 'One thing to fill in first.' : `${errs.length} things to fill in first.`)
      if (first.step === 'details') {
        setActiveField(first.key)
        focusTarget(first.key)
      }
      setChecking(false)
      return
    }
    // none of our sample words may reach a real invitation unseen
    if (sampleLeft(template, draft).length) return setChecking(true)
    if (fix) {
      setChecking(false)
      return setConfirming(true)
    }
    try {
      localStorage.setItem(key, JSON.stringify(draft))
    } catch {}
    window.location.href = `/ph/checkout?template=${template.slug}`
  }

  const copyDraftLink = async () => {
    if (copying) return
    const base = `${window.location.origin}/ph/create/${template.slug}?draft=`
    let withPhotos = false
    const make = async () => {
      if (ordering) {
        try {
          const res = await ask<{ key: string }>('drafts', { design: template.slug, draft: await sendPhotos(draft) })
          if (res.ok) {
            withPhotos = true
            return base + res.data.key
          }
        } catch {}
      }
      return base + encodeDraft(draft) // no connection: the words still travel inside the link itself
    }
    setCopying(true)
    const link = make()
    try {
      // Safari only copies during the tap itself, so it gets the promise of a link
      if (ordering && typeof ClipboardItem !== 'undefined') await navigator.clipboard.write([new ClipboardItem({ 'text/plain': link.then((t) => new Blob([t], { type: 'text/plain' })) })])
      else await navigator.clipboard.writeText(await link)
      flash(withPhotos ? 'Draft link copied. It opens on any phone, photos too.' : 'Draft link copied. Photos stay on this device.')
    } catch {
      window.prompt('Copy your draft link:', await link)
    }
    setCopying(false)
  }

  const fixes = freeFixStatus(fix?.order ?? {})
  const free = !!fix && fixes.free
  const customTouch = `/ph/custom?template=${template.slug}`
  const errorCount = showErrors ? errors.length : 0

  // The words stay the same while saving; only the small icon changes, so nothing jumps.
  const saveLabel = (
    <span className="inline-flex items-center gap-1">
      {save === 'saving' ? (
        <Loader2 className="size-3 shrink-0 motion-safe:animate-spin" aria-hidden="true" />
      ) : (
        <Check className={cn('size-3 shrink-0', save === 'idle' ? 'opacity-0' : 'text-leaf')} aria-hidden="true" />
      )}
      {save === 'saved-no-photos' ? 'saved, without photos' : 'saved on this device'}
    </span>
  )

  return (
    <div className="min-h-dvh bg-paper lg:bg-kraft/40">
      {/* header */}
      <header className="sticky top-0 z-50 flex h-14 items-center gap-2 border-b border-ink/10 bg-paper/95 px-3 backdrop-blur-md lg:px-6">
        <a href={fix ? orderPath(fix.order) : `/ph/templates/${template.slug}`} className="inline-flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-muted" aria-label={fix ? 'Back to my order' : 'Back to the designs'}>
          <ArrowLeft className="size-5" aria-hidden="true" />
        </a>
        <div className="min-w-0 flex-1 leading-tight">
          <h1 className="sr-only">personalize {template.name}</h1>
          <p className="truncate font-serif text-lg italic" style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}>
            {template.name}
          </p>
          <p className="truncate text-[0.7rem] uppercase tracking-[0.18em] text-muted-foreground">{fix ? `changing order ${fix.order.code}` : template.mood}</p>
        </div>
        {!fix && <button
          type="button"
          onClick={copyDraftLink}
          aria-busy={copying}
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-ink/15 px-3.5 text-sm font-semibold hover:border-ink/40"
        >
          <Link2 className="size-4" aria-hidden="true" />
          <span className="hidden sm:inline">copy draft link</span>
          <span className="sm:hidden">draft link</span>
        </button>}
      </header>

      <div inert={opening} className="lg:mx-auto lg:grid lg:max-w-[90rem] lg:grid-cols-[minmax(0,1fr)_30rem] lg:gap-10 lg:px-8">
        {/* preview */}
        <div className="flex h-[calc(100dvh-3.5rem-4.75rem-150px)] min-h-[18rem] flex-col px-4 pb-3 pt-3 lg:sticky lg:top-14 lg:h-[calc(100dvh-3.5rem)] lg:px-0 lg:py-6">
          <div role="tablist" aria-label="Preview" className="no-scrollbar mx-auto flex max-w-full gap-1 overflow-x-auto rounded-full bg-card p-1 ring-1 ring-ink/10">
            {previewTabs.filter((t) => !fix || fix.order.product === 'complete' || t.id === fix.order.product).map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={cn(
                  'inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-semibold sm:text-sm',
                  tab === t.id ? 'bg-ink text-paper' : 'text-ink/70 hover:text-ink',
                )}
              >
                <t.icon className="size-3.5" aria-hidden="true" />
                {t.label}
              </button>
            ))}
          </div>
          <div className="mt-3 min-h-0 flex-1 lg:mt-5">
            {/* a fix shows exactly what its file gets: the order's own QR code, or our small credit without a link */}
            <FileModeContext.Provider value={fix ? { link: fix.order.slug ? `https://${siteHost}/${fix.order.slug}` : null } : {}}>
              <Preview
                template={template}
                draft={draft}
                tab={tab}
                activeField={activeField}
                onEdit={edit}
                fullPreviewHref={fix ? undefined : `/ph/create/${template.slug}/preview`}
              />
            </FileModeContext.Provider>
          </div>
          <p className="mt-2 hidden text-center text-sm text-muted-foreground lg:block">Tap any text on the preview to edit it.</p>
        </div>

        {/* controls: bottom sheet on phones, side panel on desktop */}
        <div className="lg:py-6">
          <SnapSheet
            snap={snap}
            onSnap={setSnap}
            className="lg:rounded-[1.75rem] lg:bg-card lg:p-6 lg:ring-1 lg:ring-ink/10"
            header={
              <div id="editor-panel-top" className="scroll-mt-20">
                <StepChips only={fix?.order.product} template={template} step={step} onStep={goStep} errors={showErrors ? errors : []} />
                {errorCount > 0 && (
                  <p role="alert" className="mt-2 rounded-xl bg-primary/10 px-3 py-2 text-sm text-primary">
                    {errorCount === 1 ? 'One thing' : `${errorCount} things`} to fill in before you continue.
                  </p>
                )}
              </div>
            }
          >
            <StepPanel
              only={fix?.order.product}
              template={template}
              draft={draft}
              step={step}
              errors={showErrors ? errors : []}
              activeField={activeField}
              onStep={goStep}
              onField={(key: FieldKey, value) => update((d) => ({ ...d, fields: { ...d.fields, [key]: value } }))}
              onFocusField={setActiveField}
              onPhoto={(id, p) => update((d) => ({ ...d, photos: { ...d.photos, [id]: p } }))}
              onPalette={(id) => update((d) => ({ ...d, palette: id }))}
              onMusic={(id) => update((d) => ({ ...d, music: id }))}
              onUpdate={update}
            />

            {!fix && <div className="mt-10 flex flex-col gap-3 border-t border-ink/10 pt-6 text-sm">
              <a
                href={customTouch}
                className="inline-flex min-h-11 items-center gap-2 font-semibold underline decoration-foil decoration-2 underline-offset-[6px]"
              >
                <Sparkles className="size-4" aria-hidden="true" />
                want it more personal? Custom Touch from ₱{formatPeso(prices.customFrom)}
              </a>
              {process.env.NODE_ENV !== 'production' && (
                <button
                  type="button"
                  onClick={() => {
                    localStorage.removeItem(key)
                    setDraft(newDraft(template))
                    setErrors([])
                    setShowErrors(false)
                    flash('Draft reset to the design’s sample.')
                  }}
                  className="inline-flex min-h-11 w-fit items-center gap-2 rounded-full border border-dashed border-ink/30 px-4 text-xs font-semibold text-muted-foreground"
                >
                  <RotateCcw className="size-3.5" aria-hidden="true" /> dev: reset draft
                </button>
              )}
            </div>}
          </SnapSheet>

          {/* bottom bar: fixed on phones, sticky under the panel on desktop */}
          <div className="fixed inset-x-0 bottom-0 z-50 border-t border-ink/10 bg-paper/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-md lg:sticky lg:bottom-6 lg:mt-4 lg:rounded-[1.5rem] lg:border lg:bg-card lg:p-4 lg:shadow-[0_16px_40px_-20px_oklch(0.23_0.028_20/0.45)]">
            <div className="flex items-center gap-3">
              {/* fixed width, so the save status changing never resizes the button */}
              <div className="w-[8rem] shrink-0 leading-none">
                <p className="font-serif text-xl">{free ? 'free fix' : `₱${fix ? prices.rerender : prices.complete}`}</p>
                <p className="mt-1 text-[0.7rem] text-muted-foreground">{fix ? (free ? `${fixes.left} left` : 'new files') : 'complete set'}</p>
                <p className="mt-1 h-3 truncate text-[0.65rem] text-muted-foreground" aria-live="polite">
                  {saveLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={continueToCheckout}
                className="group inline-flex min-h-13 flex-1 items-center justify-center gap-2 rounded-full bg-primary px-5 font-semibold text-primary-foreground shadow-[0_3px_0_0_var(--ink)] transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
              >
                {fix ? 'make my new files' : 'preview & continue'}
                <ArrowRight className="size-5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <SampleCheck template={template} left={sampleLeft(template, draft)} open={checking} onClose={() => setChecking(false)} onUpdate={update} onChange={changeSample} onContinue={continueToCheckout} continueLabel={fix && 'continue'} />
      {fix && <FixSheet open={confirming} onClose={() => setConfirming(false)} fix={fix} template={template} draft={draft} storageKey={key} />}

      {toast && (
        <div role="status" className="animate-rise fixed inset-x-4 top-16 z-[60] mx-auto w-fit max-w-sm rounded-full bg-ink px-4 py-2.5 text-center text-sm text-paper shadow-lg">
          {toast}
        </div>
      )}
    </div>
  )
}
