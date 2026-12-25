'use client'

import { useCatalog } from '@/components/catalog'
import { useDevTools } from '@/lib/dev'
import { MiniFooter } from '@/components/mini-footer'
import { dashKey, sampleGuests, stats, type Guest } from '@/lib/dashboard'
import { NameText } from '@/components/look'
import { useCallback, useEffect, useState } from 'react'
import {
  ArrowRight,
  Check,
  ChevronDown,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Film,
  Globe,
  Loader2,
  Image as ImageIcon,
  MessageCircle,
  Pause,
  Pencil,
  Play,
  Send,
  Share2,
  Smartphone,
  Users,
} from 'lucide-react'
import { Art } from '@/components/art'
import { FlowHeader } from '@/components/flow-header'
import { ConfettiBurst } from '@/components/live-invitation/motion'
import { Sparkle } from '@/components/motifs'
import { ImageFace, PrintFace } from '@/components/files/faces'
import { ReelFace } from '@/components/files/reel'
import { FileModeContext } from '@/components/files/shared'
import { siteLink } from '@/components/qr-code'
import { themeStyle } from '@/lib/invitations'
import {
  findOrderByLink,
  freeFixes,
  freeFixHours,
  freeFixStatus,
  hasLiveInvitation,
  isExpired,
  orderPath,
  orderUrl,
  orderView,
  sampleOrder,
  upgradePrice,
  saveOrder,
  siteHost,
  payPath,
  orderWhat,
  fileKinds,
  type FileKind,
  type ExtraKind,
  type Order,
  type RealOrder,
} from '@/lib/orders'
import { askOrder, bringDraft } from '@/lib/shop-api'
import { UpgradeSheet } from '@/components/order/upgrade-sheet'
import { ShapedPhoto } from '@/components/editor/photo-frame'
import { messengerUrl } from '@/lib/site-data'
import { eventWords } from '@/lib/event'
import { dateLabel, draftKey, hostNames, secondStop, timeRange, initialsOf, newDraft, normalizeDraft, paletteOf, titleOf, type Draft, type Template } from '@/lib/templates'
import { cn } from '@/lib/utils'

// B6 · the private order page /o/<id>-<token> (FR-30…FR-41). No login: the link is the key.
// Leads with the share kit (the Live Invitation link is the main thing), then the files, the
// dashboard shortcut and the 48 h free fixes. States: rendering · taking longer · delivered, and
// file-only orders, which get download tips and the upgrade for the price difference.

type View = 'rendering' | 'slow' | 'delivered' | 'unpaid' | 'refunded'

/** A real order says itself when it takes too long. */
const viewFor = (o: Order): View => (o.status === 'refunded' ? 'refunded' : o.status === 'rendering' && o.late ? 'slow' : orderView(o))

export function OrderPage({ link, real }: { link: string; real?: RealOrder }) {
  const { prices, getTemplate } = useCatalog()
  const [order, setOrder] = useState<Order | null>(null)
  const [template, setTemplate] = useState<Template | null>(null)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [view, setView] = useState<View>('delivered')
  const [toast, setToast] = useState<string | null>(null)
  const [inApp, setInApp] = useState(false)
  const [burst, setBurst] = useState(0)

  const flash = useCallback((msg: string) => {
    setToast(msg)
    setTimeout(() => setToast((t) => (t === msg ? null : t)), 2600)
  }, [])

  useEffect(() => {
    setInApp(/FBAN|FBAV|FB_IAB|Messenger|Instagram|Line\//i.test(navigator.userAgent))
    if (real) {
      const t = real.template
      setOrder(real.order)
      setTemplate(t)
      setDraft(normalizeDraft(t, real.draft))
      setView(viewFor(real.order))
      bringDraft(real)
      return
    }
    let o = findOrderByLink(link)
    if (!o) {
      // A device that never checked out (e.g. the founder opening the sample link): a delivered sample.
      const [id, token] = link.split('-')
      o = { ...sampleOrder(prices), id: id || '7k3q', token: token || 'p9x2mf4t', status: 'delivered', deliveredAt: new Date(Date.now() - 36e5).toISOString() }
    }
    const t = getTemplate(o.template) ?? getTemplate('capiz-at-dusk')!
    let d = newDraft(t)
    try {
      const raw = localStorage.getItem(draftKey(t.slug))
      if (raw) d = normalizeDraft(t, JSON.parse(raw))
    } catch {}
    setOrder(o)
    setTemplate(t)
    setDraft(d)
    setView(orderView(o))
  }, [link, prices, getTemplate, real])

  const making = !!order && (order.status === 'rendering' || !!order.remaking)
  // A real order: this page changes by itself when the payment is confirmed or the files are ready.
  useEffect(() => {
    if (!real) return
    let wasMaking = false
    const look = async () => {
      if (document.hidden) return
      const res = await askOrder(link)
      if (!res.ok) return
      // new files after a fix or an upgrade: a little party, as the first time
      if (wasMaking && !res.data.order.remaking) setBurst((b) => b + 1)
      wasMaking = !!res.data.order.remaking
      setOrder(res.data.order)
      setView(viewFor(res.data.order))
    }
    const t = setInterval(look, making ? 5_000 : 30_000) // files appear within seconds of being ready
    document.addEventListener('visibilitychange', look)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', look)
    }
  }, [real, link, making])

  const update = useCallback((patch: Partial<Order>) => {
    setOrder((o) => {
      if (!o) return o
      const next = { ...o, ...patch }
      saveOrder(next)
      return next
    })
  }, [])

  const finishRendering = useCallback(() => {
    update({ status: 'delivered', deliveredAt: new Date().toISOString() })
    setView('delivered')
    setBurst((b) => b + 1)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [update])

  useEffect(() => {
    if (view === 'delivered') {
      const t = setTimeout(() => setBurst((b) => b + 1), 300)
      return () => clearTimeout(t)
    }
  }, [view])

  if (!order || !template || !draft) return <div className="min-h-dvh" />

  const copy = (text: string, msg: string) =>
    navigator.clipboard?.writeText(text).then(
      () => flash(msg),
      () => flash('couldn’t copy. Press and hold to copy instead.'),
    )
  const theme = paletteOf(template, draft).theme

  return (
    <div className="min-h-dvh pb-20">
      <FlowHeader step={view === 'unpaid' ? 'pay' : 'done'} />
      {inApp && view !== 'unpaid' && view !== 'refunded' && <InAppHint onCopy={() => copy(orderUrl(order), 'link copied. Paste it in Chrome or Safari')} />}

      {view === 'refunded' && <Refunded order={order} />}
      {view === 'unpaid' && <Unpaid order={order} template={template} draft={draft} theme={theme} />}
      {(view === 'rendering' || view === 'slow') && <Rendering order={order} slow={view === 'slow'} real={!!real} onDone={finishRendering} copy={copy} />}
      {view === 'delivered' && (
        <Delivered key={order.product} real={!!real} order={order} template={template} draft={draft} theme={theme} burst={burst} copy={copy} flash={flash} />
      )}

      <MiniFooter />

      <div
        role="status"
        aria-live="polite"
        className={cn(
          'pointer-events-none fixed inset-x-0 bottom-6 z-50 mx-auto w-fit max-w-[90vw] rounded-full bg-ink px-5 py-3 text-center text-sm font-semibold text-paper shadow-xl transition-[opacity,transform] duration-300',
          toast ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0',
        )}
      >
        {toast}
      </div>

      {!real && <DevSwitcher
        onState={(s) => {
          if (s === 'rendering') {
            update({ status: 'rendering' })
            setView('rendering')
          }
          if (s === 'slow') setView('slow')
          if (s === 'complete' || s === 'image' || s === 'reel' || s === 'live') {
            update({ product: s, total: prices[s], status: 'delivered', deliveredAt: new Date(Date.now() - 36e5).toISOString(), fixesUsed: 0 })
            setView('delivered')
          }
          if (s === 'fixes') update({ fixesUsed: freeFixes })
          if (s === 'inapp') setInApp((v) => !v)
          window.scrollTo({ top: 0 })
        }}
      />}
    </div>
  )
}

/* ─── delivered ────────────────────────────────────────────────────────── */

function Delivered({
  real,
  order,
  template,
  draft,
  theme,
  burst,
  copy,
  flash,
}: {
  /** A real order downloads real files and pays for changes; the sample only shows how it looks. */
  real: boolean
  order: Order
  template: Template
  draft: Draft
  theme: ReturnType<typeof paletteOf>['theme']
  burst: number
  copy: (text: string, msg: string) => void
  flash: (msg: string) => void
}) {
  const live = hasLiveInvitation(order.product)
  const name = draft.fields.name.trim() || 'Your Name'
  const title = titleOf(template, name)
  const files = order.product === 'complete' ? (['image', 'reel', 'print'] as const) : order.product === 'image' ? (['image'] as const) : order.product === 'reel' ? (['reel'] as const) : ([] as const)
  const open = order.published !== false // guests can open the invitation
  const ready = order.remaking ? 'new files are coming' : !open && live ? (files.length ? 'your files are ready' : 'your order is confirmed') : order.product === 'complete' ? 'your set is ready' : order.product === 'live' ? 'your invitation is live' : order.product === 'image' ? 'your image is ready' : 'your reel is ready'
  const gone = order.photosGone ? (kind: FileKind) => `${fileUrl(order, kind)}?show=1` : undefined
  const get = (kind: FileKind) => ({
    href: real ? fileUrl(order, kind) : undefined,
    bytes: order.files?.find((f) => f.kind === kind)?.bytes,
    making: order.remaking ? (order.making?.includes(kind) ? ('done' as const) : ('yes' as const)) : undefined,
    onSample: () => flash('prototype: your file downloads here'),
  })
  const thumb = { template, draft, theme, link: live ? `${siteLink}/${order.slug ?? ''}` : null }

  return (
    <main className="mx-auto max-w-6xl px-5 md:px-8">
      {/* hero */}
      <section className="relative pt-8 text-center md:pt-14">
        <ConfettiBurst burst={burst} className="top-16" />
        <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-primary">
          <Sparkle /> order {order.code}
        </p>
        <h1 className="mx-auto mt-3 max-w-3xl font-serif text-[2.4rem] leading-[1.02] tracking-tight text-balance md:text-6xl" style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}>
          {ready}, <em className="text-primary">{title}!</em>
        </h1>
        <ul className="mt-4 flex flex-wrap justify-center gap-2 text-sm font-semibold">
          {['paid', live && open ? 'invitation live' : null, files.length && !order.remaking ? 'files delivered' : null].filter(Boolean).map((c) => (
            <li key={c} className="inline-flex items-center gap-1.5 rounded-full bg-leaf/12 px-3 py-1 text-leaf ring-1 ring-leaf/25">
              <Check className="size-4" aria-hidden="true" /> {c}
            </li>
          ))}
        </ul>
        <div className="mx-auto mt-5 flex max-w-md items-center gap-2 rounded-full bg-card p-1.5 pl-4 text-left text-sm ring-1 ring-ink/10">
          <span className="min-w-0 flex-1">
            <span className="font-semibold">bookmark this page.</span> <span className="text-muted-foreground">It’s also in your Messenger chat with us.</span>
          </span>
          <button
            type="button"
            onClick={() => copy(orderUrl(order), 'order link copied')}
            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-ink px-4 font-semibold text-paper"
          >
            <Copy className="size-4" aria-hidden="true" /> copy link
          </button>
        </div>
      </section>

      {order.open && <OpenExtra open={order.open} />}

      <div className={cn('mt-10 grid grid-cols-[minmax(0,1fr)] gap-6 md:mt-14 lg:gap-10', files.length ? 'lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]' : 'mx-auto w-full max-w-xl')}>
        {/* left: share kit (or upgrade), dashboard, fixes */}
        <div className="flex flex-col gap-6">
          {live && order.slug && !open ? (
            <LinkKept slug={order.slug} />
          ) : live && order.slug ? (
            <ShareKit order={order} slug={order.slug} title={title} draft={draft} template={template} theme={theme} copy={copy} />
          ) : order.open?.kind === 'upgrade' ? null : (
            <Upgrade order={order} real={real} template={template} draft={draft} />
          )}
          {live && open && <DashboardCard order={order} />}
          {!(real && !files.length) && <FixCard order={order} template={template} live={live && open} real={real} />}
          {order.product === 'live' && order.open?.kind !== 'upgrade' && <Upgrade order={order} real={real} template={template} draft={draft} />}
        </div>

        {/* right: the files (first on phones for file-only orders: downloading is the job there) */}
        <div className={cn('flex flex-col gap-5', (!live || !open) && 'order-first lg:order-none')}>
          {files.length > 0 && (
            <>
              <h2 className="font-serif text-3xl">
                your <em className="text-primary">files.</em>
              </h2>
              {order.remaking && (
                <p role="status" className={cn('flex items-start gap-3 rounded-2xl p-4 text-sm', order.late ? 'bg-kraft/70' : 'bg-foil/15')}>
                  <Loader2 className="mt-0.5 size-5 shrink-0 text-primary motion-safe:animate-spin" aria-hidden="true" />
                  <span>
                    <span className="font-semibold">{order.late ? 'Taking longer than usual.' : `Making your new files: ${order.making?.length ?? 0} of ${fileKinds(order.product).length} ready.`}</span>{' '}
                    {order.late ? 'You don’t need to do anything. We’ll message you on Messenger when they’re ready.' : 'About 3 minutes. They show up here by themselves.'}
                  </span>
                </p>
              )}
              {files.map((f) => (
                <FileCard key={f} kind={f} thumb={thumb} withQr={live} get={get} gone={gone} />
              ))}
              <p className="text-xs text-muted-foreground">Files stay ready to download for 90 days.</p>
            </>
          )}
        </div>
      </div>

      <p className="mt-14 text-center text-sm text-muted-foreground">
        questions?{' '}
        <a
          href={`${messengerUrl}?text=${encodeURIComponent(`Hi Starlit Invites! A question about my order ${order.code}.`)}`}
          target="_blank"
          rel="noopener"
          className="inline-flex min-h-11 items-center font-semibold text-ink underline decoration-foil decoration-2 underline-offset-4"
        >
          message us on Messenger
        </a>
      </p>
    </main>
  )
}

/** "sunday · 14 february 2027" → "Sunday, 14 February 2027" (for messages guests read). */
const niceDate = (iso: string) => dateLabel(iso).replace(' · ', ', ').replace(/\b[a-z]/g, (c) => c.toUpperCase())

function inviteMessage(title: string, slug: string, draft: Draft, occasion: Template['occasion']) {
  const when = draft.fields.date ? ` on ${niceDate(draft.fields.date)}` : ''
  return `You’re invited to ${title}${occasion === 'wedding' ? '’s wedding' : ''}${when}! ✦\nOpen your invitation and RSVP in a few taps: https://${siteHost}/${slug}`
}

function ShareKit({
  order,
  slug,
  title,
  draft,
  template,
  theme,
  copy,
}: {
  order: Order
  slug: string
  title: string
  draft: Draft
  template: Template
  theme: ReturnType<typeof paletteOf>['theme']
  copy: (text: string, msg: string) => void
}) {
  const url = `https://${siteHost}/${slug}`
  const [message, setMessage] = useState(() => inviteMessage(title, slug, draft, template.occasion))
  const [canShare, setCanShare] = useState(false)
  useEffect(() => setCanShare(typeof navigator !== 'undefined' && 'share' in navigator), [])
  const enc = encodeURIComponent(message)
  const buttons = [
    { label: 'Messenger', href: `fb-messenger://share/?link=${encodeURIComponent(url)}`, icon: MessageCircle },
    { label: 'Viber', href: `viber://forward?text=${enc}`, icon: Send },
    { label: 'WhatsApp', href: `https://wa.me/?text=${enc}`, icon: MessageCircle },
    { label: 'SMS', href: `sms:?&body=${enc}`, icon: Smartphone },
  ]

  return (
    <section aria-labelledby="share-title" className="overflow-hidden rounded-[1.75rem] bg-ink text-paper">
      <div className="p-5 md:p-7">
        <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-foil">
          <Sparkle /> the main thing
        </p>
        <h2 id="share-title" className="mt-2 font-serif text-3xl leading-tight md:text-4xl">
          send this link to your <em className="text-foil">guests.</em>
        </h2>

        <div className="mt-5 rounded-2xl bg-paper/8 p-4 ring-1 ring-paper/15">
          <p className="text-xs uppercase tracking-[0.18em] text-paper/60">your Live Invitation</p>
          <p className="mt-1 font-serif text-xl md:text-2xl">
            {siteHost}/<wbr />
            <span className="text-foil">
              {slug.split('-').map((part, i) => (
                <span key={i}>
                  {i > 0 && '-'}
                  {i > 0 && <wbr />}
                  {part}
                </span>
              ))}
            </span>
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => copy(url, 'invitation link copied')}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-paper font-semibold text-ink shadow-[0_3px_0_0_var(--foil)] active:scale-[0.98]"
            >
              <Copy className="size-4" aria-hidden="true" /> copy link
            </button>
            {/* prototype: the customer's link isn't published, so this opens their saved design */}
            <a href={`/ph/create/${template.slug}/preview`} target="_blank" rel="noopener" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-paper/30 font-semibold hover:border-paper">
              <ExternalLink className="size-4" aria-hidden="true" /> open it
            </a>
          </div>
        </div>

        <label htmlFor="share-msg" className="mt-6 block text-sm font-semibold">
          a message for the family GC
        </label>
        <textarea
          id="share-msg"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={4}
          className="mt-2 w-full resize-none rounded-2xl bg-paper/8 p-4 text-sm leading-relaxed text-paper outline-none ring-1 ring-paper/15 focus:ring-foil"
        />
        <button
          type="button"
          onClick={() => copy(message, 'message copied. Paste it in the GC')}
          className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-full border border-paper/30 px-4 text-sm font-semibold hover:border-paper"
        >
          <Copy className="size-4" aria-hidden="true" /> copy message
        </button>

        <p className="mt-6 text-sm font-semibold">share it on</p>
        <ul className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-5">
          {buttons.map((b) => (
            <li key={b.label}>
              <a
                href={b.href}
                target={b.href.startsWith('http') ? '_blank' : undefined}
                rel="noopener"
                className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-2xl bg-paper/8 text-xs font-semibold ring-1 ring-paper/15 hover:bg-paper/15"
              >
                <b.icon className="size-5 text-foil" aria-hidden="true" />
                {b.label}
              </a>
            </li>
          ))}
          <li>
            <button
              type="button"
              onClick={() => (canShare ? navigator.share({ title, text: message, url }).catch(() => {}) : copy(url, 'invitation link copied'))}
              className="flex min-h-16 w-full flex-col items-center justify-center gap-1 rounded-2xl bg-paper/8 text-xs font-semibold ring-1 ring-paper/15 hover:bg-paper/15"
            >
              {canShare ? <Share2 className="size-5 text-foil" aria-hidden="true" /> : <Copy className="size-5 text-foil" aria-hidden="true" />}
              {canShare ? 'more' : 'copy'}
            </button>
          </li>
        </ul>
      </div>

      {/* how the link looks when pasted (FR-41) */}
      <div className="border-t border-paper/10 bg-paper/5 p-5 md:p-7">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-paper/60">how it looks in Messenger</p>
        <div className="mt-3 rounded-[1.4rem] bg-card p-3 text-ink">
          <div className="ml-auto w-[88%] max-w-sm">
            <p className="rounded-2xl rounded-br-md bg-ink px-3.5 py-2 text-sm leading-snug text-paper">{message.split('\n')[0]}</p>
            <div className="mt-1 overflow-hidden rounded-2xl rounded-tr-md bg-muted ring-1 ring-ink/5">
              <div style={themeStyle(theme)} className="@container relative aspect-[1.91/1] overflow-hidden bg-paper">
                {draft.photos.hero?.src ? (
                  // eslint-disable-next-line @next/next/no-img-element -- device photo (data URL)
                  <img src={draft.photos.hero.src} alt="" className="absolute inset-0 size-full object-cover" />
                ) : (
                  <Art kind={draft.photos.hero?.art ?? template.cover} initial={initialsOf(draft.fields.name)} />
                )}
                <div className="absolute inset-x-[18%] bottom-[10%] rounded-md bg-card/95 px-3 py-2 text-center shadow-md">
                  <p className="text-balance text-[clamp(1.1rem,7cqw,1.8rem)] leading-tight">
                    <NameText name={draft.fields.name || 'Your Name'} style={template.look.name} />
                  </p>
                </div>
              </div>
              <div className="px-3 py-2">
                <p className="truncate text-sm font-semibold">{title} · you’re invited ✦</p>
                <p className="truncate text-xs text-muted-foreground">
                  {draft.fields.date ? niceDate(draft.fields.date) : 'date to follow'} · {draft.fields.venue || 'venue'}
                </p>
                <p className="mt-0.5 text-[0.7rem] uppercase tracking-wide text-muted-foreground">{siteHost}</p>
              </div>
            </div>
          </div>
        </div>
        <p className="mt-3 text-xs text-paper/60">Guests tap the card and the invitation opens. No app needed.</p>
      </div>
      <span className="sr-only">order {order.code}</span>
    </section>
  )
}

function DashboardCard({ order }: { order: Order }) {
  const { getTemplate } = useCatalog()
  // The same numbers the dashboard shows (its saved state, else the sample replies).
  const [rsvp, setRsvp] = useState({ going: 0, maybe: 0, no: 0 })
  useEffect(() => {
    let guests: Guest[] | null = null
    try {
      guests = (JSON.parse(localStorage.getItem(dashKey(order.id)) || 'null') as { guests: Guest[] } | null)?.guests ?? null
    } catch {}
    const t = getTemplate(order.template)
    setRsvp(stats(guests ?? sampleGuests(t?.occasion ?? 'debut')))
  }, [order.id, order.template])
  return (
    <a
      href={`${orderPath(order)}/dashboard`}
      className="group flex items-center gap-4 rounded-[1.5rem] border border-ink/10 bg-card p-5 transition-colors hover:border-ink/40"
    >
      <span className="grid size-12 shrink-0 place-items-center rounded-full bg-kraft">
        <Users className="size-5 text-primary" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-serif text-xl">track your RSVPs</span>
        <span className="block text-sm text-muted-foreground">
          <span className="font-semibold text-leaf">{rsvp.going} going</span> · {rsvp.maybe} maybe · {rsvp.no} sending love
        </span>
        <span className="mt-0.5 block text-xs text-muted-foreground">Change the time, venue or message anytime, for free.</span>
      </span>
      <ArrowRight className="size-5 shrink-0 text-primary transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
    </a>
  )
}

function FixCard({ order, template, live, real }: { order: Order; template: Template; live: boolean; real: boolean }) {
  const { prices } = useCatalog()
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60_000)
    return () => clearInterval(t)
  }, [])
  const { msLeft, left, free } = freeFixStatus(order, now)
  const h = Math.floor(msLeft / 36e5)
  const m = Math.floor((msLeft % 36e5) / 6e4)
  const change = real ? `${orderPath(order)}/fix` : `/ph/create/${template.slug}`
  const rerender = real ? change : `${messengerUrl}?text=${encodeURIComponent(`Hi Starlit Invites! I’d like a re-render (₱${prices.rerender}) for order ${order.code}.`)}`

  return (
    <section aria-labelledby="fix-title" className="rounded-[1.5rem] border border-dashed border-foil bg-card p-5">
      <div className="flex items-start gap-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-foil/20">
          {free ? <Clock className="size-5 text-primary" aria-hidden="true" /> : <Pencil className="size-5 text-primary" aria-hidden="true" />}
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="fix-title" className="font-serif text-xl">
            {free ? `${left} free ${left === 1 ? 'fix' : 'fixes'} left` : 'need another change to the files?'}
          </h2>
          <p className="text-sm text-muted-foreground">
            {free ? (
              <>
                Spotted a typo? Fix it and we’ll remake the files. <span className="font-semibold text-ink tabular-nums">{h} h {m} m</span> left to use them.
              </>
            ) : (
              <>
                {left === 0 ? 'Your free fixes are used up.' : `The ${freeFixHours} hours for free fixes are over.`} New files with new details are ₱{prices.rerender}.
              </>
            )}
          </p>
          {free && (
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
              <span className="block h-full origin-left rounded-full bg-foil" style={{ transform: `scaleX(${Math.min(1, msLeft / (freeFixHours * 36e5))})` }} />
            </div>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            {order.remaking ? (
              <p className="text-sm font-semibold">You can change them again when the new files are ready.</p>
            ) : free ? (
              <a href={change} className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-ink px-4 text-sm font-semibold transition-colors hover:bg-ink hover:text-paper">
                <Pencil className="size-4" aria-hidden="true" /> fix a typo
              </a>
            ) : (
              <a href={rerender} {...(!real && { target: '_blank', rel: 'noopener' })} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-[0_3px_0_0_var(--ink)]">
                re-render · ₱{prices.rerender}
              </a>
            )}
          </div>
          {live && <p className="mt-3 text-xs text-muted-foreground">Changes to the Live Invitation itself are free anytime, from your dashboard.</p>}
        </div>
      </div>
    </section>
  )
}

function Upgrade({ order, real, template, draft }: { order: Order; real: boolean; template: Template; draft: Draft }) {
  const { prices } = useCatalog()
  const [picking, setPicking] = useState(false)
  const diff = upgradePrice(order, prices)
  if (order.product === 'complete') return null
  const gets =
    order.product === 'live'
      ? 'the image (feed + story), the reel and the print PDF'
      : order.product === 'image'
        ? 'the Live Invitation with RSVP, the reel and the print PDF'
        : 'the Live Invitation with RSVP, the image and the print PDF'
  return (
    <section aria-labelledby="up-title" className="relative overflow-hidden rounded-[1.75rem] bg-ink p-6 text-paper md:p-8">
      <span className="absolute -top-0 right-5 rotate-3 rounded-b-xl bg-foil px-3 py-1.5 text-xs font-semibold text-ink">just the difference</span>
      <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-foil">
        <Sparkle /> complete your set
      </p>
      <h2 id="up-title" className="mt-2 font-serif text-3xl leading-tight">
        get {order.product === 'live' ? 'the files' : 'the Live Invitation'} <em className="text-foil">too.</em>
      </h2>
      <p className="mt-2 text-paper/75">
        Upgrade to the complete set for just ₱{diff}: you also get {gets}, from the same design.
      </p>
      {real && order.photosGone ? (
        <a href={`${messengerUrl}?text=${encodeURIComponent(`Hi Starlit Invites! I’d like to upgrade ${order.code} to the complete set.`)}`} target="_blank" rel="noopener" className="mt-5 inline-flex min-h-13 items-center gap-2 rounded-full bg-paper px-6 font-semibold text-ink shadow-[0_3px_0_0_var(--foil)]">
          <MessageCircle className="size-5" aria-hidden="true" /> upgrade on Messenger
        </a>
      ) : real ? (
        <button type="button" onClick={() => setPicking(true)} className="mt-5 inline-flex min-h-13 items-center gap-2 rounded-full bg-paper px-6 font-semibold text-ink shadow-[0_3px_0_0_var(--foil)]">
          upgrade for ₱{diff} <ArrowRight className="size-5" aria-hidden="true" />
        </button>
      ) : (
        <a
          href={`/ph/pay/${order.code}?upgrade=complete`}
          className="mt-5 inline-flex min-h-13 items-center gap-2 rounded-full bg-paper px-6 font-semibold text-ink shadow-[0_3px_0_0_var(--foil)]"
        >
          upgrade for ₱{diff} <ArrowRight className="size-5" aria-hidden="true" />
        </a>
      )}
      {real && <UpgradeSheet open={picking} onClose={() => setPicking(false)} order={order} template={template} draft={draft} diff={diff} />}
      {order.product !== 'live' && (
        <div className="mt-6 border-t border-paper/15 pt-5">
          <p className="text-sm font-semibold">sending your {order.product === 'image' ? 'image' : 'reel'}</p>
          <ul className="mt-2 flex flex-col gap-1.5 text-sm text-paper/75">
            <li className="flex gap-2">
              <Check className="mt-0.5 size-4 shrink-0 text-foil" aria-hidden="true" /> Save it to your phone first, then send it from your gallery.
            </li>
            <li className="flex gap-2">
              <Check className="mt-0.5 size-4 shrink-0 text-foil" aria-hidden="true" />
              {order.product === 'image' ? 'Post the feed size on Facebook and the story size on your stories.' : 'Send it as a video, not a link, so it plays right in the chat.'}
            </li>
          </ul>
        </div>
      )}
    </section>
  )
}

/* ─── files ────────────────────────────────────────────────────────────── */

type Thumb = { template: Template; draft: Draft; theme: ReturnType<typeof paletteOf>['theme']; link: string | null }

type Get = { href?: string; bytes?: number; making?: 'yes' | 'done'; onSample: () => void }

const fileUrl = (o: Order, kind: FileKind) => `/api/shop/orders/${o.id}-${o.token}/files/${kind}`
const mb = (bytes: number) => `${(bytes / 1e6).toFixed(bytes < 95_000 ? 2 : 1)} MB`

/** `size`: what the sample says; a real file says its own. */
function DownloadButton({ label, type, size, get }: { label: string; type: string; size: string; get: Get }) {
  const look = 'flex min-h-12 w-full items-center gap-3 rounded-full px-4 text-left'
  const words = (
    <>
      <span className="flex-1 text-sm font-semibold">{label}</span>
      <span className="text-xs opacity-60">
        {type} · {get.bytes ? mb(get.bytes) : size}
      </span>
    </>
  )
  if (get.making)
    return (
      <span className={cn(look, 'bg-muted text-ink/70')}>
        {get.making === 'done' ? <Check className="size-4 shrink-0 text-leaf" aria-hidden="true" /> : <Loader2 className="size-4 shrink-0 motion-safe:animate-spin" aria-hidden="true" />}
        <span className="flex-1 text-sm font-semibold">{label}</span>
        <span className="text-xs">{get.making === 'done' ? 'almost there' : 'being made'}</span>
      </span>
    )
  const button = cn(look, 'bg-ink text-paper transition-transform active:scale-[0.98]')
  // a plain link: the phone's own download, which goes on after a lost connection
  return get.href ? (
    <a href={get.href} download className={button}>
      <Download className="size-4 shrink-0" aria-hidden="true" />
      {words}
    </a>
  ) : (
    <button type="button" onClick={get.onSample} className={button}>
      <Download className="size-4 shrink-0" aria-hidden="true" />
      {words}
    </button>
  )
}

/** The customer's own files, drawn by the same code that makes the real ones. */
function FileFrame({ thumb, className, children }: { thumb: Thumb; className?: string; children: React.ReactNode }) {
  return (
    <FileModeContext.Provider value={{ plain: true, clean: true, link: thumb.link }}>
      <div style={themeStyle(thumb.theme)} className={cn('overflow-hidden rounded-lg shadow-md ring-1 ring-ink/10', className)}>
        {children}
      </div>
    </FileModeContext.Provider>
  )
}

/** `gone`: their photos were deleted, so the drawing would miss them; the finished file is shown instead. */
function FileCard({ kind, thumb, withQr, get, gone }: { kind: 'image' | 'reel' | 'print'; thumb: Thumb; withQr: boolean; get: (kind: FileKind) => Get; gone?: (kind: FileKind) => string }) {
  const [playing, setPlaying] = useState(false)

  if (kind === 'image') {
    return (
      <article className="rounded-[1.5rem] border border-ink/10 bg-card p-5">
        <header className="flex items-center gap-2">
          <ImageIcon className="size-5 text-primary" aria-hidden="true" />
          <h3 className="font-serif text-xl">invitation image</h3>
        </header>
        <div className="mt-4 flex items-end justify-center gap-4 rounded-2xl bg-kraft/50 p-5">
          {gone ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element -- a private file */}
              <img src={gone('feed')} alt="Your feed image" loading="lazy" className="w-[44%] rounded-lg shadow-md" />
              {/* eslint-disable-next-line @next/next/no-img-element -- a private file */}
              <img src={gone('story')} alt="Your story image" loading="lazy" className="w-[30%] rounded-lg shadow-md" />
            </>
          ) : (
            <>
              <FileFrame thumb={thumb} className="w-[44%]">
                <ImageFace template={thumb.template} draft={thumb.draft} />
              </FileFrame>
              <FileFrame thumb={thumb} className="w-[30%]">
                <ImageFace template={thumb.template} draft={thumb.draft} story />
              </FileFrame>
            </>
          )}
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <DownloadButton label="feed · 4:5" type="PNG" size="0.8 MB" get={get('feed')} />
          <DownloadButton label="story · 9:16" type="PNG" size="1.3 MB" get={get('story')} />
        </div>
        {!withQr && <p className="mt-3 text-xs text-muted-foreground">With a small “made with starlitinvites.com” credit in the corner.</p>}
      </article>
    )
  }

  if (kind === 'reel') {
    return (
      <article className="rounded-[1.5rem] border border-ink/10 bg-card p-5">
        <header className="flex items-center gap-2">
          <Film className="size-5 text-primary" aria-hidden="true" />
          <h3 className="font-serif text-xl">vertical reel</h3>
        </header>
        <div className="mt-4 flex gap-4">
          {gone ? (
            <video src={gone('reel')} controls playsInline preload="metadata" aria-label="Your reel" className="w-[38%] shrink-0 rounded-xl bg-ink" />
          ) : (
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? 'Pause the reel' : 'Play the reel'}
            className="relative w-[38%] shrink-0 overflow-hidden rounded-xl"
          >
            <FileFrame thumb={thumb} className="rounded-xl">
              <ReelFace template={thumb.template} draft={thumb.draft} playing={playing} />
              <span className={cn('absolute inset-0 grid place-items-center transition-opacity', playing ? 'opacity-0' : 'opacity-100')}>
                <span className="grid size-12 place-items-center rounded-full bg-ink/70 text-paper backdrop-blur-sm">
                  <Play className="ml-0.5 size-5" aria-hidden="true" />
                </span>
              </span>
              {playing && (
                <span className="absolute bottom-2 right-2 grid size-7 place-items-center rounded-full bg-ink/60 text-paper">
                  <Pause className="size-3.5" aria-hidden="true" />
                </span>
              )}
            </FileFrame>
          </button>
          )}
          <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
            <div className="rounded-2xl bg-foil/15 p-3 text-sm">
              <p className="font-semibold">send it as a video, not a link</p>
              <p className="mt-1 text-muted-foreground">Save it, then in Messenger or Viber tap ＋ → gallery → pick the video. It plays right in the chat.</p>
            </div>
            <p className="text-xs text-muted-foreground">MP4 · 9:16 · 24 seconds with music</p>
          </div>
        </div>
        <div className="mt-4">
          <DownloadButton label="reel" type="MP4" size="6 MB" get={get('reel')} />
        </div>
      </article>
    )
  }

  return (
    <article className="rounded-[1.5rem] border border-ink/10 bg-card p-5">
      <header className="flex items-center gap-2">
        <FileText className="size-5 text-primary" aria-hidden="true" />
        <h3 className="font-serif text-xl">print-ready PDF</h3>
      </header>
      <div className="mt-4 flex justify-center rounded-2xl bg-kraft/50 p-5">
        <div className="relative w-[46%] bg-card p-[3%] shadow-md">
          {['left-0 top-0 border-l border-t', 'right-0 top-0 border-r border-t', 'left-0 bottom-0 border-l border-b', 'right-0 bottom-0 border-r border-b'].map((c) => (
            <span key={c} aria-hidden="true" className={cn('absolute size-3 border-ink/40', c)} />
          ))}
          <FileFrame thumb={thumb} className="rounded-none">
            <PrintFace template={thumb.template} draft={thumb.draft} className="w-full" />
          </FileFrame>
        </div>
      </div>
      <div className="mt-4">
        <DownloadButton label="5×7 in, with bleed" type="PDF" size="0.3 MB" get={get('print')} />
      </div>
      <details className="group mt-4 rounded-2xl bg-muted/50 px-4 open:pb-4">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between font-semibold">
          printing tips for lola’s copy
          <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden="true" />
        </summary>
        <ul className="flex flex-col gap-2 text-sm text-muted-foreground">
          {[
            'Print at 100% (“actual size”), not “fit to page”.',
            'Ask for 250–300 gsm cardstock, matte or linen. It feels like a real invitation.',
            'Trim at the little corner marks; the extra edge (bleed) is there so no white lines show.',
            'Print one copy first and check the names before printing many.',
            'Most print shops and malls can do this the same day.',
          ].map((t) => (
            <li key={t} className="flex gap-2">
              <Check className="mt-0.5 size-4 shrink-0 text-leaf" aria-hidden="true" /> {t}
            </li>
          ))}
        </ul>
      </details>
    </article>
  )
}

/* ─── rendering · unpaid · hints ───────────────────────────────────────── */

function Rendering({
  order,
  slow,
  real,
  onDone,
  copy,
}: {
  order: Order
  slow: boolean
  /** A real order waits for the server; only the sample pretends. */
  real: boolean
  onDone: () => void
  copy: (text: string, msg: string) => void
}) {
  const steps = [
    hasLiveInvitation(order.product) && order.published !== false && { label: 'publishing your Live Invitation', icon: Globe, needs: [] },
    (order.product === 'complete' || order.product === 'image') && { label: 'invitation image · feed + story', icon: ImageIcon, needs: ['feed', 'story'] },
    order.product === 'complete' && { label: 'print-ready PDF', icon: FileText, needs: ['print'] },
    (order.product === 'complete' || order.product === 'reel') && { label: 'vertical reel with music', icon: Film, needs: ['reel'] },
  ].filter(Boolean) as { label: string; icon: typeof Globe; needs: FileKind[] }[]
  const isDone = (needs: FileKind[]) => needs.every((k) => order.making?.includes(k))
  const now = steps.findIndex((s) => !isDone(s.needs))
  const [progress, setProgress] = useState(0)

  // Prototype pacing: each piece takes ~2 s (the real render takes about 3 minutes).
  useEffect(() => {
    if (slow || real) return
    const t = setInterval(() => setProgress((p) => p + 0.05), 100)
    return () => clearInterval(t)
  }, [slow, real])
  useEffect(() => {
    if (!slow && !real && progress >= steps.length + 0.4) onDone()
  }, [progress, slow, real, steps.length, onDone])

  return (
    <main className="mx-auto max-w-xl px-5 pt-10 md:pt-16">
      <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-primary">
        <Sparkle /> payment confirmed · {order.code}
      </p>
      <h1 className="mt-2 font-serif text-[2.4rem] leading-[1.02] tracking-tight md:text-6xl" style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}>
        {slow ? (
          <>
            taking a little <em className="text-primary">longer.</em>
          </>
        ) : (
          <>
            making your <em className="text-primary">files…</em>
          </>
        )}
      </h1>
      <p className="mt-3 text-muted-foreground">
        {slow
          ? 'Our printer elves are on it. You don’t need to do anything: we’ll message you on Messenger as soon as everything is ready.'
          : 'About 3 minutes. You can stay here or come back later with your order link.'}
      </p>

      <ol className="mt-8 flex flex-col gap-3">
        {steps.map((s, i) => {
          const p = real ? (isDone(s.needs) ? 1 : 0) : slow ? (i === 0 ? 1 : i === 1 ? 0.6 : 0) : Math.min(1, Math.max(0, progress - i))
          const done = p >= 1
          return (
            <li key={s.label} className="rounded-2xl border border-ink/10 bg-card p-4">
              <div className="flex items-center gap-3">
                <span className={cn('grid size-10 shrink-0 place-items-center rounded-full transition-colors', done ? 'bg-leaf text-paper' : 'bg-kraft text-primary')}>
                  {done ? <Check className="size-5" aria-hidden="true" /> : <s.icon className="size-5" aria-hidden="true" />}
                </span>
                <span className="flex-1 text-sm font-semibold">{s.label}</span>
                <span className="text-xs text-muted-foreground">{done ? 'ready' : p > 0 || (real && i === now) ? (slow ? 'still working' : 'making') : 'waiting'}</span>
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                {real && i === now && !slow ? (
                  <span className="block h-full w-1/3 rounded-full bg-foil animate-working" />
                ) : (
                  <span className={cn('block h-full origin-left rounded-full transition-transform duration-200', done ? 'bg-leaf' : 'bg-foil')} style={{ transform: `scaleX(${p})` }} />
                )}
              </div>
            </li>
          )
        })}
      </ol>

      {slow ? (
        <div className="mt-6 rounded-2xl bg-kraft/60 p-4 text-sm">
          <p>If your files aren’t ready within 24 hours, you get a full refund. That almost never happens.</p>
          <a
            href={`${messengerUrl}?text=${encodeURIComponent(`Hi Starlit Invites! My files for ${order.code} are taking a while.`)}`}
            target="_blank"
            rel="noopener"
            className="mt-2 inline-flex min-h-11 items-center gap-1.5 font-semibold underline decoration-foil decoration-2 underline-offset-4"
          >
            <MessageCircle className="size-4" aria-hidden="true" /> message us
          </a>
        </div>
      ) : null}

      <div className="mt-6 flex items-center gap-2 rounded-full bg-card p-1.5 pl-4 text-sm ring-1 ring-ink/10">
        <span className="min-w-0 flex-1 leading-tight">
          <span className="font-semibold">bookmark this page</span> <span className="block text-xs text-muted-foreground sm:inline sm:text-sm">it’s your order link</span>
        </span>
        <button type="button" onClick={() => copy(orderUrl(order), 'order link copied')} className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-ink px-4 font-semibold text-paper">
          <Copy className="size-4" aria-hidden="true" /> copy link
        </button>
      </div>
    </main>
  )
}

const extraWords: Record<ExtraKind, string> = { rerender: 'your new files', upgrade: 'your upgrade to the complete set' }

/** A re-render or upgrade they started but that isn't paid or checked yet. */
function OpenExtra({ open }: { open: NonNullable<Order['open']> }) {
  const checking = open.status === 'awaiting-verification'
  return (
    <div role="status" className="mx-auto mt-6 flex max-w-xl flex-wrap items-center gap-x-4 gap-y-2 rounded-[1.5rem] border border-foil bg-foil/10 p-4 text-sm">
      <p className="min-w-0 flex-1 basis-52">
        <span className="font-semibold">{checking ? 'We’re checking your payment' : open.status === 'rejected' ? 'Something about your payment isn’t right' : 'Not paid yet'}</span>
        <span className="block text-muted-foreground">
          ₱{open.total} for {extraWords[open.kind]}
        </span>
      </p>
      <a href={`/ph/pay/${open.link}`} className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-ink px-4 font-semibold text-paper">
        {checking ? 'see the payment' : 'go to the payment'} <ArrowRight className="size-4" aria-hidden="true" />
      </a>
    </div>
  )
}

/** Until guests can open real invitations (Section 5): the link is theirs, but not something to send yet. */
function LinkKept({ slug }: { slug: string }) {
  return (
    <section aria-labelledby="kept-title" className="rounded-[1.75rem] bg-ink p-6 text-paper md:p-8">
      <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-foil">
        <Sparkle /> your Live Invitation
      </p>
      <h2 id="kept-title" className="mt-2 font-serif text-3xl leading-tight">
        your link is <em className="text-foil">yours.</em>
      </h2>
      <p className="mt-3 break-words font-serif text-xl">
        {siteHost}/<wbr />
        <span className="text-foil">{slug}</span>
      </p>
      <p className="mt-3 text-sm text-paper/75">It isn’t open for guests yet. We’ll message you on Messenger when it is; then you can share it from here.</p>
    </section>
  )
}

function Refunded({ order }: { order: Order }) {
  return (
    <main className="mx-auto max-w-xl px-5 pt-12 text-center md:pt-20">
      <h1 className="font-serif text-[2.3rem] leading-[1.05] md:text-5xl">
        this order was <em className="text-primary">refunded.</em>
      </h1>
      <p className="mx-auto mt-3 max-w-sm text-muted-foreground">We sent your money for {order.code} back to your GCash. Its files and link don’t work anymore.</p>
      <div className="mt-7 flex flex-col items-center gap-3">
        <a href="/ph/templates" className="inline-flex min-h-13 items-center gap-2 rounded-full bg-primary px-6 font-semibold text-primary-foreground shadow-[0_3px_0_0_var(--ink)]">
          see the designs <ArrowRight className="size-5" aria-hidden="true" />
        </a>
        <a href={`${messengerUrl}?text=${encodeURIComponent(`Hi Starlit Invites! A question about the refund for ${order.code}.`)}`} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold underline decoration-foil decoration-2 underline-offset-4">
          <MessageCircle className="size-4" aria-hidden="true" /> message us
        </a>
      </div>
    </main>
  )
}

function Unpaid({ order, template, draft, theme }: { order: Order; template: Template; draft: Draft; theme: ReturnType<typeof paletteOf>['theme'] }) {
  return (
    <main className="mx-auto max-w-xl px-5 pt-12 text-center md:pt-20">
      <span className="mx-auto grid size-16 place-items-center rounded-full bg-kraft">
        <Clock className="size-7 text-primary" aria-hidden="true" />
      </span>
      <h1 className="mt-6 font-serif text-[2.3rem] leading-[1.05] md:text-5xl">
        {order.status === 'awaiting-verification' ? (
          <>
            confirming your <em className="text-primary">payment…</em>
          </>
        ) : isExpired(order) ? (
          <>
            this order <em className="text-primary">expired.</em>
          </>
        ) : (
          <>
            waiting for your <em className="text-primary">payment.</em>
          </>
        )}
      </h1>
      <p className="mx-auto mt-3 max-w-sm text-muted-foreground">
        {isExpired(order)
          ? 'Your design is saved. Start the payment again whenever you’re ready.'
          : 'Your files and your invitation link show up here as soon as your GCash payment is confirmed.'}
      </p>
      {/* on another phone, this is how they see it's really theirs */}
      <div className="mx-auto mt-6 flex max-w-sm items-center gap-4 rounded-[1.5rem] border border-ink/10 bg-card p-4 text-left">
        <div style={themeStyle(theme)} className="relative w-16 shrink-0 rounded-xl bg-paper p-1.5 ring-1 ring-ink/10">
          <ShapedPhoto shape="arch" photo={draft.photos.hero} initial={initialsOf(draft.fields.name)} className="w-full" />
        </div>
        <div className="min-w-0">
          <p className="text-2xl leading-tight">
            <NameText name={draft.fields.name.trim() || 'Your Name'} style={template.look.name} />
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {orderWhat(order)} · ₱{order.total}
            <span className="block text-xs">order {order.code}</span>
          </p>
        </div>
      </div>
      <a href={payPath(order)} className="mt-6 inline-flex min-h-13 items-center gap-2 rounded-full bg-primary px-6 font-semibold text-primary-foreground shadow-[0_3px_0_0_var(--ink)]">
        go to the payment page <ArrowRight className="size-5" aria-hidden="true" />
      </a>
    </main>
  )
}

function InAppHint({ onCopy }: { onCopy: () => void }) {
  return (
    <div className="border-b border-foil/40 bg-foil/15">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-1 px-5 py-2.5 text-sm md:px-8">
        <span className="flex-1">
          <span className="font-semibold">downloads not working?</span> Open this page in Chrome or Safari: tap ⋯ → “open in browser”, or copy the link.
        </span>
        <button type="button" onClick={onCopy} className="inline-flex min-h-11 items-center gap-1.5 font-semibold underline decoration-foil decoration-2 underline-offset-4">
          <Copy className="size-4" aria-hidden="true" /> copy link
        </button>
      </div>
    </div>
  )
}

type DevState = 'rendering' | 'slow' | 'complete' | 'live' | 'image' | 'reel' | 'fixes' | 'inapp'

function DevSwitcher({ onState }: { onState: (s: DevState) => void }) {
  const [open, setOpen] = useState(false)
  const dev = useDevTools()
  if (!dev) return null
  const states: { value: DevState; label: string }[] = [
    { value: 'rendering', label: 'rendering' },
    { value: 'slow', label: 'taking longer' },
    { value: 'complete', label: 'delivered · complete set' },
    { value: 'live', label: 'delivered · Live Invitation only' },
    { value: 'image', label: 'delivered · image only' },
    { value: 'reel', label: 'delivered · reel only' },
    { value: 'fixes', label: 'free fixes used up' },
    { value: 'inapp', label: 'toggle in-app browser hint' },
  ]
  return (
    <div className="fixed bottom-3 right-3 z-[80] text-sm">
      {open && (
        <div className="mb-2 w-60 rounded-2xl border border-ink/15 bg-card p-2 shadow-xl">
          <p className="px-2 pb-1 pt-1 text-xs font-semibold uppercase tracking-[0.18em] text-primary">dev · order page</p>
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

