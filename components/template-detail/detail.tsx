'use client'

import { useMemo, useRef, useState } from 'react'
import { ArrowRight, Eye, FileText, Film, Image as ImageIcon, MessageCircle, Music, QrCode as QrIcon, Smartphone, Sparkles } from 'lucide-react'
import { Preview, previewTabs, type PreviewTab } from '@/components/editor/preview'
import { Sparkle } from '@/components/motifs'
import { TemplateCard, kindLabel, occasionName, previewHref } from '@/components/template-card'
import { completeSaving, completeSeparately, prices } from '@/lib/pricing'
import { messengerUrl } from '@/lib/site-data'
import { newDraft, templateList, type Template } from '@/lib/templates'
import { cn } from '@/lib/utils'

// B8 · a design's detail page (FR-06). Phones: a swipeable media carousel (Live Invitation, reel,
// image, print), then the details. Desktop: a big media stage on the left, a sticky info card on
// the right. The palette swatches recolour every preview. The previews are the editor's own, so
// what you see here is exactly what you'll personalize.

const openerText: Record<Template['opener'], string> = {
  doors: 'capiz doors swing open',
  letter: 'a wax-sealed letter opens',
  envelope: 'an envelope with a wax seal opens',
}
const letteringText: Record<Template['look']['name'], string> = {
  script: 'names in flowing calligraphy',
  serif: 'names in an editorial serif',
  party: 'names in playful party letters',
}

export function TemplateDetail({ template: t }: { template: Template }) {
  const [palette, setPalette] = useState(t.palettes[0].id)
  const [tab, setTab] = useState<PreviewTab>('live')
  const draft = useMemo(() => ({ ...newDraft(t), palette }), [t, palette])
  const carousel = useRef<HTMLUListElement>(null)
  const [slide, setSlide] = useState(0)
  const customize = `/ph/create/${t.slug}?palette=${palette}`
  const demo = previewHref(t)
  const similar = [...templateList.filter((x) => x.occasion === t.occasion && x.slug !== t.slug), ...templateList.filter((x) => x.occasion !== t.occasion && x.featured)].slice(0, 4)
  const chat = `${messengerUrl}?text=${encodeURIComponent(`Hi Starlit Invites! I'd like a Custom Touch on the ${t.name} design.`)}`
  const tabs = previewTabs.filter((p) => p.id === 'live' || p.id === 'reel' || p.id === 'image' || p.id === 'print')
  const ordered: PreviewTab[] = ['live', 'reel', 'image', 'print']
  const noop = () => {}

  const goSlide = (i: number) => {
    const ul = carousel.current
    const li = ul?.children[i] as HTMLElement | undefined
    if (ul && li) ul.scrollTo({ left: li.offsetLeft - 20, behavior: 'smooth' })
  }

  return (
    <>
      <nav aria-label="Breadcrumb" className="mx-auto max-w-7xl px-5 pt-5 text-sm text-muted-foreground md:px-8">
        <a href="/ph/templates" className="hover:text-ink">
          designs
        </a>
        <span aria-hidden="true"> / </span>
        <a href={`/ph/templates?occasion=${t.occasion}`} className="hover:text-ink">
          {occasionName(t).toLowerCase()}
        </a>
        <span aria-hidden="true"> / </span>
        <span className="text-ink">{t.name}</span>
      </nav>

      <div className="mx-auto mt-4 grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-8 md:px-8 lg:mt-6 lg:grid-cols-[minmax(0,1fr)_25rem] lg:gap-12">
        {/* media */}
        <section aria-label="Previews">
          {/* phones: swipe through the four formats */}
          <div className="lg:hidden">
            <ul
              ref={carousel}
              onScroll={(e) => {
                const ul = e.currentTarget
                const w = (ul.children[0] as HTMLElement | undefined)?.offsetWidth ?? 1
                setSlide(Math.round(ul.scrollLeft / (w + 12)))
              }}
              className="no-scrollbar relative flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-5 px-5 pb-2"
            >
              {ordered.map((id) => (
                <li key={id} className="relative h-[min(34rem,68svh)] w-[82%] shrink-0 snap-start rounded-[1.75rem] bg-kraft/50 p-3">
                  <Preview template={t} draft={draft} tab={id} activeField={null} onEdit={noop} fullPreviewHref={demo} />
                </li>
              ))}
            </ul>
            <div className="mt-3 flex items-center justify-center gap-2 px-5" role="tablist" aria-label="Formats">
              {ordered.map((id, i) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={slide === i}
                  onClick={() => goSlide(i)}
                  className={cn('inline-flex min-h-10 items-center rounded-full px-3 text-xs font-semibold transition-colors', slide === i ? 'bg-ink text-paper' : 'text-ink/60')}
                >
                  {tabs.find((x) => x.id === id)?.label}
                </button>
              ))}
            </div>
          </div>

          {/* desktop: one big stage with format tabs */}
          <div className="hidden lg:block">
            <div role="tablist" aria-label="Formats" className="flex gap-1 rounded-full border border-ink/15 bg-card p-1 lg:w-fit">
              {ordered.map((id) => {
                const x = tabs.find((p) => p.id === id)!
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={tab === id}
                    onClick={() => setTab(id)}
                    className={cn('inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors', tab === id ? 'bg-ink text-paper' : 'text-ink/70 hover:text-ink')}
                  >
                    <x.icon className="size-4" aria-hidden="true" /> {x.label}
                  </button>
                )
              })}
            </div>
            <div className="mt-5 h-[min(46rem,calc(100vh-11rem))] rounded-[2rem] bg-kraft/50 p-8">
              <Preview template={t} draft={draft} tab={tab} activeField={null} onEdit={noop} fullPreviewHref={demo} />
            </div>
          </div>
        </section>

        {/* info */}
        <aside className="px-5 md:px-0 lg:sticky lg:top-24 lg:self-start">
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-primary">
            <Sparkle /> {kindLabel(t)}
          </p>
          <h1 className="mt-2 font-serif text-5xl italic leading-[0.98] tracking-tight md:text-6xl" style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}>
            {t.name}
          </h1>
          <p className="mt-2 text-sm font-semibold text-muted-foreground">{t.mood}</p>
          <p className="mt-3 leading-relaxed">{t.description}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {t.isNew && <span className="rounded-full bg-card px-2.5 py-1 text-xs font-semibold ring-1 ring-ink/10">new</span>}
            {t.foil && <span className="rounded-full bg-foil px-2.5 py-1 text-xs font-semibold text-ink">foil finish</span>}
            {t.styles.map((s) => (
              <span key={s} className="rounded-full border border-ink/15 px-2.5 py-1 text-xs">
                {s}
              </span>
            ))}
          </div>

          <fieldset className="mt-6">
            <legend className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              colours · <span className="normal-case tracking-normal text-ink">{t.palettes.find((p) => p.id === palette)?.name}</span>
            </legend>
            <div className="mt-3 flex flex-wrap gap-3">
              {t.palettes.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={palette === p.id}
                  aria-label={p.name}
                  onClick={() => setPalette(p.id)}
                  className={cn('flex h-11 items-center gap-0.5 rounded-full p-1.5 ring-1 transition-shadow', palette === p.id ? 'ring-2 ring-ink' : 'ring-ink/15 hover:ring-ink/40')}
                >
                  {p.swatches.map((c, i) => (
                    <span key={i} className="size-7 rounded-full ring-1 ring-ink/10" style={{ background: c }} />
                  ))}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="mt-6 rounded-[1.5rem] border border-ink/10 bg-card p-5">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-sm font-semibold">complete set</p>
                <p className="text-xs text-muted-foreground">
                  <s>₱{completeSeparately}</s> · <span className="font-semibold text-primary">save ₱{completeSaving}</span> · launch price
                </p>
              </div>
              <p className="font-serif text-5xl leading-none">
                <span className="text-2xl">₱</span>
                {prices.complete}
              </p>
            </div>
            <a
              href={customize}
              className="group mt-5 flex min-h-13 items-center justify-center gap-2 rounded-full bg-primary px-6 font-semibold text-primary-foreground shadow-[0_3px_0_0_var(--ink)] transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
            >
              customize this design <ArrowRight className="size-5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </a>
            <a
              href={demo}
              className="mt-2 flex min-h-12 items-center justify-center gap-2 rounded-full border-2 border-ink px-6 font-semibold transition-colors hover:bg-ink hover:text-paper"
            >
              <Eye className="size-5" aria-hidden="true" /> see the live invitation demo
            </a>
            <p className="mt-3 text-center text-xs text-muted-foreground">single pieces from ₱{prices.image} at checkout · pay with GCash</p>
          </div>

          <section aria-labelledby="in-set" className="mt-7">
            <h2 id="in-set" className="font-serif text-2xl">
              what’s in the complete set
            </h2>
            <ul className="mt-3 flex flex-col gap-3 text-sm">
              {[
                { icon: Smartphone, title: 'Live Invitation', detail: `${openerText[t.opener]}${t.reveal === 'scratch' ? ', then guests scratch the gold heart for the date' : ''}. RSVP, map and countdown inside.` },
                { icon: ImageIcon, title: 'invitation image', detail: 'feed 4:5 + story 9:16, for Facebook and stories' },
                { icon: Film, title: 'vertical reel', detail: '15 to 30 seconds with music, plays in Messenger' },
                { icon: FileText, title: 'print-ready PDF', detail: '5×7 with bleed, for lola’s copy' },
                { icon: QrIcon, title: 'QR on every file', detail: 'it opens your Live Invitation' },
              ].map((x) => (
                <li key={x.title} className="flex gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-kraft">
                    <x.icon className="size-4 text-primary" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block font-semibold">{x.title}</span>
                    <span className="text-muted-foreground">{x.detail}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <dl className="mt-7 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 border-t border-ink/10 pt-5 text-sm">
            <dt className="text-muted-foreground">opening</dt>
            <dd>
              {openerText[t.opener]}
              {t.reveal === 'scratch' && ' · scratch the gold heart'}
            </dd>
            <dt className="text-muted-foreground">lettering</dt>
            <dd>{letteringText[t.look.name]}</dd>
            <dt className="text-muted-foreground">photos</dt>
            <dd>optional: every frame starts with the design’s animated artwork</dd>
            <dt className="text-muted-foreground">
              <Music className="mt-0.5 inline size-3.5" aria-hidden="true" /> music
            </dt>
            <dd>{t.tracks.map((x) => x.name).join(' · ')}</dd>
          </dl>

          <a href={chat} target="_blank" rel="noopener" className="mt-6 flex items-center gap-3 rounded-2xl bg-kraft/60 p-4 text-sm hover:bg-kraft">
            <Sparkles className="size-5 shrink-0 text-primary" aria-hidden="true" />
            <span className="flex-1">
              <span className="font-semibold">want changes?</span> A Custom Touch from ₱{prices.customFrom.toLocaleString('en-PH')}: we adjust the design for you.
            </span>
            <MessageCircle className="size-4 shrink-0" aria-hidden="true" />
          </a>
        </aside>
      </div>

      {/* families also loved */}
      <section aria-labelledby="similar" className="mt-20">
        <div className="mx-auto max-w-7xl px-5 md:px-8">
          <p className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-primary">
            <Sparkle /> more designs
          </p>
          <h2 id="similar" className="font-serif text-3xl md:text-5xl" style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}>
            families also <em className="text-primary">loved.</em>
          </h2>
        </div>
        <ul className="no-scrollbar mx-auto mt-8 flex max-w-7xl snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-5 px-5 pb-4 md:grid md:grid-cols-4 md:gap-6 md:overflow-visible md:px-8">
          {similar.map((x) => (
            <li key={x.slug} className="w-[62%] shrink-0 snap-start md:w-auto">
              <TemplateCard template={x} />
            </li>
          ))}
        </ul>
      </section>

      {/* 3 FAQs */}
      <section aria-labelledby="t-faq" className="mx-auto mt-16 max-w-3xl px-5 md:px-8">
        <h2 id="t-faq" className="font-serif text-3xl">
          good to know
        </h2>
        <div className="mt-5 divide-y divide-ink/10 border-y border-ink/10">
          {[
            {
              q: 'do I need my own photos?',
              a: 'No. Every photo frame starts with this design’s animated artwork. Keep it, or swap in your own photos, frame by frame.',
            },
            {
              q: 'can I change the words, colours and music?',
              a: `Yes: names, date, venue, message, ${t.palettes.length} colour palettes and ${t.tracks.length} songs (or no music). You see every change in the preview as you type.`,
            },
            {
              q: 'what if I spot a typo after paying?',
              a: `You get two free fixes within 48 hours, then a re-render is ₱${prices.rerender}. Details on the Live Invitation itself can be changed anytime, for free.`,
            },
          ].map((f) => (
            <details key={f.q} className="group py-2">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 font-serif text-xl">
                {f.q}
                <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full border border-ink/20 text-lg transition-transform group-open:rotate-45 group-open:border-primary group-open:text-primary">
                  +
                </span>
              </summary>
              <p className="pb-4 pr-10 text-muted-foreground">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* phones: price and the main button, always in reach */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-ink/10 bg-paper/95 px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-xl items-center gap-3">
          <p className="w-[5.5rem] shrink-0 text-sm leading-tight">
            <span className="font-serif text-2xl">₱{prices.complete}</span>
            <span className="block text-xs text-muted-foreground">complete set</span>
          </p>
          <a href={customize} className="inline-flex min-h-13 flex-1 items-center justify-center gap-2 rounded-full bg-primary px-5 font-semibold text-primary-foreground shadow-[0_3px_0_0_var(--ink)]">
            customize this design <ArrowRight className="size-5" aria-hidden="true" />
          </a>
        </div>
      </div>
    </>
  )
}
