'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowRight, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useCatalog } from '@/components/catalog'
import { Preview, type PreviewTab } from '@/components/editor/preview'
import { FileModeContext } from '@/components/files/shared'
import { NameText } from '@/components/look'
import { themeStyle } from '@/lib/invitations'
import { initialsOf, newDraft } from '@/lib/templates'
import { cn } from '@/lib/utils'

/** What the sample inside the frame sends when somebody presses Escape in there. */
const closeLook = 'starlit:close-look'

const tabs: { id: PreviewTab; label: string; about: string }[] = [
  { id: 'live', label: 'Live Invitation', about: 'What your guests open from the link: scroll through it, and tap the speaker for music.' },
  { id: 'image', label: 'image', about: 'For Facebook, Instagram and the family GC. You get a feed size and a story size.' },
  { id: 'reel', label: 'reel', about: 'A 24-second video with music, made for Messenger, Viber and stories.' },
  { id: 'print', label: 'print', about: 'A 5×7 card, ready for any print shop. The code opens the Live Invitation.' },
]
const short: Partial<Record<PreviewTab, string>> = { live: 'live' }
const noop = () => {}

export function QuickLook({ slug, onClose }: { slug: string; onClose: () => void }) {
  const { templates, getTemplate, kindLabel } = useCatalog()
  const ref = useRef<HTMLDialogElement>(null)
  const [current, setCurrent] = useState(slug)
  const [tab, setTab] = useState<PreviewTab>('live')
  const t = getTemplate(current)!
  const at = templates.findIndex((x) => x.slug === current)
  const next = templates[(at + 1) % templates.length]
  const prev = templates[(at - 1 + templates.length) % templates.length]
  const go = (to: string) => {
    setCurrent(to)
    setTab('live')
  }

  /** Closes, and takes our step out of the browser's history again. */
  const close = useCallback(() => {
    ref.current?.close()
    onClose()
    if (window.history.state?.look) window.history.back()
  }, [onClose])

  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    dialog?.focus() // not the sample inside: while it loads, it would swallow Escape
    const html = document.documentElement
    const overflow = html.style.overflow
    html.style.overflow = 'hidden'
    return () => {
      html.style.overflow = overflow
      dialog?.close() // gives the focus back to the button that opened it
    }
  }, [])

  useEffect(() => {
    const back = () => {
      if (!window.history.state?.look) onClose()
    }
    const message = (e: MessageEvent) => {
      if (e.origin === window.location.origin && e.data === closeLook) close()
    }
    window.addEventListener('popstate', back)
    window.addEventListener('message', message)
    return () => {
      window.removeEventListener('popstate', back)
      window.removeEventListener('message', message)
    }
  }, [close, onClose])

  const arrow = 'inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-ink/15 bg-card hover:border-ink'

  return (
    <dialog
      ref={ref}
      tabIndex={-1}
      aria-label={`${t.name}, a sample invitation`}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
      className="fixed inset-0 m-0 h-dvh outline-none max-h-none w-full max-w-none overflow-hidden bg-paper p-0 text-foreground backdrop:bg-ink/60 backdrop:backdrop-blur-[3px] open:animate-in open:fade-in open:duration-300 motion-reduce:open:animate-none lg:m-auto lg:h-[min(92dvh,56rem)] lg:w-[min(94vw,64rem)] lg:rounded-[2rem] lg:shadow-2xl"
    >
      <div className="flex h-full flex-col lg:grid lg:grid-cols-[1fr_24rem]">
        {/* phones: a slim bar. desktop: the panel on the right */}
        <header className="flex items-center gap-2 px-3 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] lg:hidden">
          <button type="button" onClick={() => go(prev.slug)} className={arrow} aria-label={`Previous design: ${prev.name}`}>
            <ChevronLeft className="size-5" aria-hidden="true" />
          </button>
          <div className="min-w-0 flex-1 text-center">
            <p className="truncate font-serif text-xl italic leading-tight">{t.name}</p>
            <p className="truncate text-xs text-muted-foreground">
              sample · {kindLabel(t).toLowerCase()} · {at + 1} of {templates.length}
            </p>
          </div>
          <button type="button" onClick={() => go(next.slug)} className={arrow} aria-label={`Next design: ${next.name}`}>
            <ChevronRight className="size-5" aria-hidden="true" />
          </button>
          <button type="button" onClick={close} className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-ink text-paper" aria-label="Close the sample">
            <X className="size-5" aria-hidden="true" />
          </button>
        </header>

        <Tabs tab={tab} onTab={setTab} className="px-3 pb-2 lg:hidden" />

        <div style={themeStyle(t.palettes[0].theme)} className="relative min-h-0 flex-1 bg-kraft/70 lg:order-first lg:h-full lg:p-7">
          {tab === 'live' ? <Live key={t.slug} slug={t.slug} name={t.sample.fields.name} /> : <File key={`${t.slug}-${tab}`} slug={t.slug} tab={tab} />}
        </div>

        <div className="hidden min-h-0 flex-col overflow-y-auto p-8 lg:flex">
          <div className="flex items-start justify-between gap-4">
            <p className="pt-3 text-xs font-semibold uppercase tracking-[0.18em] text-primary">sample · {kindLabel(t)}</p>
            <button type="button" onClick={close} className="-mr-2 inline-flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-muted" aria-label="Close the sample">
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>
          <h2 className="mt-2 font-serif text-4xl italic leading-none" style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}>
            {t.name}
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{t.description}</p>
          <Tabs tab={tab} onTab={setTab} className="mt-7" column />
          <div className="mt-auto pt-7">
            <Use slug={t.slug} />
            <a href={`/ph/templates/${t.slug}`} className="mt-1 flex min-h-11 items-center justify-center text-sm font-semibold underline decoration-foil decoration-2 underline-offset-[6px] hover:text-primary">
              colours and details
            </a>
            <div className="mt-4 flex items-center justify-between border-t border-ink/10 pt-4">
              <button type="button" onClick={() => go(prev.slug)} className={arrow} aria-label={`Previous design: ${prev.name}`}>
                <ChevronLeft className="size-5" aria-hidden="true" />
              </button>
              <p className="text-sm text-muted-foreground">
                design {at + 1} of {templates.length}
              </p>
              <button type="button" onClick={() => go(next.slug)} className={arrow} aria-label={`Next design: ${next.name}`}>
                <ChevronRight className="size-5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        <div className="border-t border-ink/10 bg-card px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 lg:hidden">
          <Use slug={t.slug} />
        </div>
      </div>
    </dialog>
  )
}

function Tabs({ tab, onTab, className, column }: { tab: PreviewTab; onTab: (t: PreviewTab) => void; className?: string; column?: boolean }) {
  return (
    <div role="group" aria-label="The four pieces" className={cn(column ? 'flex flex-col gap-2' : 'grid grid-cols-4 gap-1.5', className)}>
      {tabs.map((x) => (
        <button
          key={x.id}
          type="button"
          onClick={() => onTab(x.id)}
          aria-pressed={tab === x.id}
          className={cn(
            'min-h-11 border transition-colors',
            column ? 'rounded-2xl px-4 py-3 text-left' : 'rounded-full px-2 text-sm font-semibold',
            tab === x.id ? 'border-ink bg-ink text-paper' : 'border-ink/15 bg-card hover:border-ink',
          )}
        >
          {column ? (
            <>
              <span className="block font-semibold">{x.label}</span>
              {tab === x.id && <span className="mt-1 block text-sm leading-snug text-paper/75">{x.about}</span>}
            </>
          ) : (
            (short[x.id] ?? x.label)
          )}
        </button>
      ))}
    </div>
  )
}

function Use({ slug }: { slug: string }) {
  const { prices, separately } = useCatalog()
  return (
  <a
    href={`/ph/create/${slug}`}
    className="group flex min-h-13 items-center justify-center gap-2 rounded-full bg-primary px-5 font-semibold text-primary-foreground shadow-[0_3px_0_0_var(--ink)] transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
  >
    use this design · <s className="font-normal opacity-75">₱{separately}</s> ₱{prices.complete}
    <ArrowRight className="size-5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
  </a>
  )
}

/** The real guest page, in a phone. It opens by itself. */
function Live({ slug, name }: { slug: string; name: string }) {
  const [ready, setReady] = useState(false)
  return (
    <div className="relative mx-auto h-full overflow-hidden bg-paper lg:aspect-[9/19] lg:rounded-[2.4rem] lg:border-[7px] lg:border-[oklch(0.23_0.028_20)] lg:shadow-[0_30px_50px_-25px_rgba(0,0,0,0.6)]">
      {!ready && (
        <div role="status" className="absolute inset-0 grid place-items-center text-ink">
          <span className="text-center">
            <span className="block text-6xl motion-safe:animate-pulse">
              <NameText name={initialsOf(name)} />
            </span>
            <span className="mt-3 block text-sm text-muted-foreground">opening the sample…</span>
          </span>
        </div>
      )}
      <iframe
        src={`/ph/look/${slug}`}
        title="The sample Live Invitation"
        onLoad={() => setReady(true)}
        className={cn('relative size-full transition-opacity duration-500 lg:rounded-[2rem]', ready ? 'opacity-100' : 'opacity-0')}
      />
    </div>
  )
}

/** The image, reel and print, exactly as the customer gets them. */
function File({ slug, tab }: { slug: string; tab: PreviewTab }) {
  const { getTemplate } = useCatalog()
  const t = getTemplate(slug)!
  const [draft] = useState(() => newDraft(t))
  return (
    <FileModeContext.Provider value={{ plain: true, clean: true, link: undefined }}>
      <div className="size-full p-4 lg:p-0">
        <Preview template={t} draft={draft} tab={tab} activeField={null} onEdit={noop} fullPreviewHref="" />
      </div>
    </FileModeContext.Provider>
  )
}
