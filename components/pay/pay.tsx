'use client'

import { useCatalog } from '@/components/catalog'
import { useDevTools } from '@/lib/dev'
import { MiniFooter } from '@/components/mini-footer'
import { useCallback, useEffect, useRef, useState } from 'react'
import { AlertTriangle, ArrowRight, Clock, Copy, Download, MessageCircle, Moon, RefreshCw, TriangleAlert } from 'lucide-react'
import { Envelope } from '@/components/envelope'
import { FlowHeader } from '@/components/flow-header'
import { Sparkle } from '@/components/motifs'
import { QrCode } from '@/components/qr-code'
import {
  confirmHours,
  expiryHours,
  heldUntil,
  isExpired,
  isWithinHours,
  loadOrder,
  orderPath,
  orderUrl,
  paidMessage,
  orderWhat,
  sampleOrder,
  upgradePrice,
  saveOrder,
  stillToPay,
  type Order,
  type RealOrder,
} from '@/lib/orders'
import { gcashAccountName, messengerUrl, viberLabel, viberNumber } from '@/lib/site-data'
import { ask, askOrder, bringDraft } from '@/lib/shop-api'
import { cn } from '@/lib/utils'

// B5 · pay with GCash + Messenger (FR-25…FR-29). Manual payments, made to feel simple and safe:
// the QR, the exact amount and the order code (each one tap to copy), four short steps, then
// "I've paid: send screenshot on Messenger", which copies the message first (FR-26) and moves the
// order to "awaiting verification". States: pay · waiting (in hours / outside hours) · rejected · expired.

type View = 'pay' | 'waiting' | 'rejected' | 'expired'
const viewOf = (o: Order): View => (o.status === 'awaiting-verification' ? 'waiting' : o.status === 'rejected' ? 'rejected' : isExpired(o) ? 'expired' : 'pay')
/** Seconds between two looks at a payment that is being checked. */
const lookEvery = 30

export function Pay({ code, upgrade, addon, real }: { code: string; upgrade?: boolean; addon?: 'rsvp-plus'; real?: RealOrder }) {
  const { prices } = useCatalog()
  const [order, setOrder] = useState<Order | null>(real?.order ?? null)
  const [view, setView] = useState<View>(real ? viewOf(real.order) : 'pay')
  const [forceOutside, setForceOutside] = useState<boolean | null>(null)
  const [due, setDue] = useState<{ amount: number; note?: string; addon?: boolean } | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const flash = useCallback((msg: string) => {
    setToast(msg)
    setTimeout(() => setToast((t) => (t === msg ? null : t)), 2600)
  }, [])

  // Opened on another phone: the design comes along, so "edit my design" shows it there too.
  useEffect(() => {
    if (real && !real.order.extra) bringDraft(real)
  }, [real])

  useEffect(() => {
    if (real) return
    const o = loadOrder(code) ?? { ...sampleOrder(prices), code }
    setOrder(o)
    setView(viewOf(o))
    if (upgrade && o.product !== 'complete') setDue({ amount: upgradePrice(o, prices), note: 'upgrade to the complete set: you only pay the difference' })
    // RSVP Plus bought later from the dashboard (FR-46): a small payment of its own; the order stays as it is.
    if (addon === 'rsvp-plus') {
      setDue({ amount: prices.rsvpPlusLater, note: 'adding RSVP Plus to your invitation', addon: true })
      setView('pay')
    }
  }, [code, upgrade, addon, prices, real])

  const update = (patch: Partial<Order>) =>
    setOrder((o) => {
      if (!o) return o
      const next = { ...o, ...patch }
      if (!real) saveOrder(next)
      return next
    })

  const link = real && `${real.order.id}-${real.order.token}`

  /** Asks the server how the order is doing. A tap on "I've paid" that got lost on the way is sent again. */
  const look = useCallback(async () => {
    if (!link) return
    const res = await askOrder(link)
    if (!res.ok) return
    const said = res.data.order.status === 'awaiting-payment' || res.data.order.status === 'expired' ? await ask<{ order: Order }>(`orders/${link}/paid`, {}) : res
    if (!said.ok) return
    const o = said.data.order
    setOrder(o)
    if (o.status === 'rejected') setView('rejected')
    if (o.status === 'rendering' || o.status === 'delivered') window.location.assign(orderPath(o))
  }, [link])

  // Still on the pay page, but we already found the money (or it expired): show that on return.
  useEffect(() => {
    if (!link || view !== 'pay') return
    const back = async () => {
      if (document.hidden) return
      const res = await askOrder(link)
      if (res.ok && (res.data.order.status === 'rendering' || res.data.order.status === 'delivered')) window.location.assign(orderPath(res.data.order))
    }
    document.addEventListener('visibilitychange', back)
    return () => document.removeEventListener('visibilitychange', back)
  }, [link, view])

  if (!order) return <div className="min-h-dvh" />

  const amount = due?.amount ?? stillToPay(order) ?? order.total
  const message = paidMessage(order, amount) + (due?.note ? `\n(${due.note})` : '')
  const outside = forceOutside ?? !isWithinHours()

  const copy = (text: string, msg: string) => {
    navigator.clipboard?.writeText(text).then(
      () => flash(msg),
      () => flash('couldn’t copy. Press and hold to copy instead.'),
    )
  }

  const paid = () => {
    // FR-26: copy the message first, in case the pre-fill doesn't show up in Messenger.
    navigator.clipboard?.writeText(message).catch(() => {})
    if (link) {
      // keepalive: Messenger opens over this page the same moment
      void ask<{ order: Order }>(`orders/${link}/paid`, {}, { keepalive: true }).then((res) => res.ok && setOrder(res.data.order))
    } else if (!due?.addon) update({ status: 'awaiting-verification', paidTapAt: new Date().toISOString() })
    setTimeout(() => {
      setView('waiting')
      window.scrollTo({ top: 0 })
    }, 400)
  }

  return (
    <div className="min-h-dvh pb-16">
      <FlowHeader step="pay" back={view === 'pay' && order.extra ? { href: `/o/${order.extra.link}`, label: 'back to my order', short: 'back' } : view === 'pay' ? { href: `/ph/checkout?template=${order.template}`, label: 'back to details', short: 'back' } : undefined} />

      {view === 'pay' && <PayView order={order} amount={amount} note={due?.note} message={message} copy={copy} onPaid={paid} />}
      {view === 'waiting' && (
        <WaitingView
          order={order}
          outside={outside}
          message={message}
          copy={copy}
          onResend={() => navigator.clipboard?.writeText(message).catch(() => {})}
          look={link ? look : undefined}
        />
      )}
      {view === 'rejected' && (
        <RejectedView
          order={order}
          onPayDifference={(diff) => {
            setDue({ amount: diff, note: `the remaining ₱${diff} for ${order.code}` })
            if (!link) update({ status: 'awaiting-payment' })
            setView('pay')
            window.scrollTo({ top: 0 })
          }}
        />
      )}
      {view === 'expired' && (
        <ExpiredView
          order={order}
          onRestart={async () => {
            if (link) {
              const res = await ask<{ order: Order }>(`orders/${link}/again`, {})
              if (!res.ok) return flash(res.message)
              setOrder(res.data.order)
              if (res.data.order.slug !== order.slug) flash(`someone took your link, so yours is now /${res.data.order.slug}`)
            } else update({ status: 'awaiting-payment', createdAt: new Date().toISOString() })
            setView('pay')
            window.scrollTo({ top: 0 })
          }}
        />
      )}

      <MiniFooter />

      <div
        role="status"
        aria-live="polite"
        className={cn(
          'pointer-events-none fixed inset-x-0 bottom-6 z-50 mx-auto w-fit max-w-[90vw] rounded-full bg-ink px-5 py-3 text-sm font-semibold text-paper shadow-xl transition-[opacity,transform] duration-300',
          toast ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0',
        )}
      >
        {toast}
      </div>

      {!real && <DevSwitcher
        onState={(s) => {
          if (s === 'pay') {
            setDue(null)
            update({ status: 'awaiting-payment', createdAt: new Date().toISOString() })
            setView('pay')
          }
          if (s === 'waiting' || s === 'outside') {
            setForceOutside(s === 'outside')
            update({ status: 'awaiting-verification' })
            setView('waiting')
          }
          if (s === 'rejected') {
            update({ status: 'rejected', reject: { reason: 'The amount didn’t match your order.', received: order.total - 99 } })
            setView('rejected')
          }
          if (s === 'expired') {
            update({ status: 'expired' })
            setView('expired')
          }
          if (s === 'approve') {
            update({ status: 'rendering' })
            window.location.href = orderPath(order)
          }
          window.scrollTo({ top: 0 })
        }}
      />}
    </div>
  )
}

/* ─── pay ──────────────────────────────────────────────────────────────── */

function PayView({
  order,
  amount,
  note,
  message,
  copy,
  onPaid,
}: {
  order: Order
  amount: number
  note?: string
  message: string
  copy: (text: string, msg: string) => void
  onPaid: () => void
}) {
  const qrRef = useRef<HTMLDivElement>(null)
  const hoursLeft = Math.max(1, Math.ceil((heldUntil(order) - Date.now()) / 36e5))

  const downloadQr = () => {
    const svg = qrRef.current?.querySelector('svg')
    if (!svg) return
    const clone = svg.cloneNode(true) as SVGSVGElement
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
    clone.setAttribute('width', '600')
    clone.setAttribute('height', '600')
    clone.style.background = '#ffffff'
    const url = URL.createObjectURL(new Blob([clone.outerHTML.replaceAll('currentColor', '#2b1d1a')], { type: 'image/svg+xml' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `starlit-gcash-${order.code}.svg`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const items = orderWhat(order)

  return (
    <main className="mx-auto max-w-6xl px-5 pt-6 md:px-8 md:pt-10">
      <p className="mx-auto flex w-fit items-center gap-2 rounded-full bg-foil/20 px-4 py-2 text-center text-xs font-semibold md:text-sm">
        <TriangleAlert className="size-4 shrink-0 text-primary" aria-hidden="true" /> please don’t close this page until you send the screenshot
      </p>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 lg:mt-10 lg:grid-cols-2 lg:gap-12">
        {/* left: amount + QR */}
        <div className="flex flex-col gap-5">
          <div>
            <p className="mb-3 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-primary">
              <Sparkle /> pay with GCash
            </p>
            <h1 className="font-serif text-[2.4rem] leading-[1.02] tracking-tight md:text-6xl" style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}>
              one scan, <em className="text-primary">done.</em>
            </h1>
            {note && <p className="mt-3 rounded-2xl bg-kraft/70 px-4 py-3 text-sm font-semibold">{note}</p>}
          </div>

          <div className="rounded-[1.5rem] border border-ink/10 bg-card p-5 md:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">amount</p>
                <p className="mt-1 font-serif text-5xl leading-none tabular-nums md:text-6xl">
                  <span className="text-2xl md:text-3xl">₱</span>
                  {amount}
                </p>
                <p className="mt-2 text-sm text-muted-foreground">{note ? 'the amount still to pay' : items}</p>
              </div>
              <div className="text-right">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground whitespace-nowrap">order code</p>
                <p className="mt-1 whitespace-nowrap font-mono text-xl font-bold tracking-wider">{order.code}</p>
              </div>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <CopyButton onClick={() => copy(String(amount), `copied ₱${amount}`)}>copy amount</CopyButton>
              <CopyButton onClick={() => copy(order.code, `copied ${order.code}`)}>copy code</CopyButton>
            </div>
          </div>

          <div className="relative rounded-[1.5rem] bg-paper p-2 shadow-[0_24px_48px_-32px_oklch(0.23_0.028_20/0.6)] ring-1 ring-foil/60">
            <div className="rounded-[1.1rem] border border-foil/50 bg-card px-5 pb-5 pt-6 text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary">scan with GCash</p>
              <div ref={qrRef} className="mx-auto mt-4 aspect-square w-[min(15rem,70%)] rounded-2xl bg-white p-3 text-ink ring-1 ring-ink/10">
                <QrCode />
              </div>
              <p className="mt-4 font-semibold">{gcashAccountName}</p>
              <p className="text-sm text-muted-foreground">GCash · personal account of the Starlit Invites team</p>
              <button
                type="button"
                onClick={downloadQr}
                className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-ink px-5 text-sm font-semibold transition-colors hover:bg-ink hover:text-paper"
              >
                <Download className="size-4" aria-hidden="true" /> download QR
              </button>
              <p className="mt-2 text-xs text-muted-foreground">paying on this phone? Save the QR, then upload it in GCash.</p>
            </div>
          </div>
        </div>

        {/* right: steps + the button */}
        <div className="flex flex-col">
          <h2 className="font-serif text-2xl md:mt-[5.5rem]">four quick steps</h2>
          <ol className="mt-5 flex flex-col">
            <Step n={1} title="open GCash and scan the QR" detail="Tap “Pay QR”, then scan, or upload the QR from your gallery.">
              <Mock label="Pay QR" value="scan · upload" />
            </Step>
            <Step n={2} title={`enter exactly ₱${amount}`} detail="The exact amount helps us find your payment fast.">
              <Mock label="Amount" value={`₱${amount}.00`} onCopy={() => copy(String(amount), `copied ₱${amount}`)} />
            </Step>
            <Step n={3} title={`type ${order.code} in the message`} detail="So we know the payment is yours.">
              <Mock label="Message (optional)" value={order.code} onCopy={() => copy(order.code, `copied ${order.code}`)} />
            </Step>
            <Step n={4} title="pay, then screenshot the receipt" detail="The receipt with the reference number is all we need." last>
              <Mock label="Sent via GCash ✓" value="Ref. No. 0123 456 789" />
            </Step>
          </ol>

          <a
            href={`${messengerUrl}?text=${encodeURIComponent(message)}`}
            target="_blank"
            rel="noopener"
            onClick={onPaid}
            className="group mt-4 inline-flex min-h-14 items-center justify-center gap-2 rounded-full bg-primary px-6 text-center font-semibold text-primary-foreground shadow-[0_3px_0_0_var(--ink)] transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
          >
            <MessageCircle className="size-5 shrink-0" aria-hidden="true" />
            I’ve paid: send screenshot on Messenger
          </a>
          <p className="mt-2 text-center text-xs text-muted-foreground">We copy the message for you too, in case it doesn’t show up in Messenger.</p>

          <div className="mt-5 grid grid-cols-2 gap-2">
            <CopyButton onClick={() => copy(message, 'copied! paste it in Messenger')}>copy message</CopyButton>
            <a
              href={`viber://chat?number=${encodeURIComponent(viberNumber)}`}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-ink/20 px-4 text-sm font-semibold transition-colors hover:border-ink"
            >
              no Messenger? Viber
            </a>
          </div>
          <p className="mt-2 text-center text-xs text-muted-foreground">or text us on Viber at {viberLabel}</p>

          <ul className="mt-8 flex flex-col gap-2 border-t border-ink/10 pt-5 text-sm text-muted-foreground">
            <li className="flex gap-2">
              <Clock className="mt-0.5 size-4 shrink-0 text-foil" aria-hidden="true" />
              confirmed by a real person, usually within 1 hour ({confirmHours.from}am–{confirmHours.to - 12}pm PH time)
            </li>
            <li className="flex gap-2">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-foil" aria-hidden="true" />
              we hold this order for {hoursLeft} more {hoursLeft === 1 ? 'hour' : 'hours'}. Your design stays saved either way.
            </li>
          </ul>
        </div>
      </div>
    </main>
  )
}

function CopyButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-ink/20 bg-paper px-4 text-sm font-semibold transition-colors hover:border-ink active:scale-[0.98]"
    >
      <Copy className="size-4" aria-hidden="true" /> {children}
    </button>
  )
}

function Step({ n, title, detail, last, children }: { n: number; title: string; detail: string; last?: boolean; children?: React.ReactNode }) {
  return (
    <li className="relative flex gap-4 pb-6">
      {!last && <span aria-hidden="true" className="absolute bottom-0 left-[1.15rem] top-11 border-l-2 border-dotted border-ink/25" />}
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-ink font-serif text-lg italic text-paper">{n}</span>
      <div className="min-w-0 flex-1 pt-1">
        <p className="font-semibold leading-snug">{title}</p>
        <p className="mt-0.5 text-sm text-muted-foreground">{detail}</p>
        {children}
      </div>
    </li>
  )
}

/** A tiny drawing of the GCash field this step is about. */
function Mock({ label, value, onCopy }: { label: string; value: string; onCopy?: () => void }) {
  return (
    <div className="mt-3 flex items-center gap-3 rounded-xl bg-kraft/60 p-2 pl-3">
      <div className="min-w-0 flex-1 rounded-lg bg-card px-3 py-2 shadow-sm ring-1 ring-ink/5">
        <p className="text-[0.65rem] uppercase tracking-[0.14em] text-muted-foreground">{label}</p>
        <p className="truncate font-mono text-sm font-semibold">{value}</p>
      </div>
      {onCopy && (
        <button type="button" onClick={onCopy} aria-label={`Copy ${value}`} className="grid size-11 shrink-0 place-items-center rounded-full bg-card ring-1 ring-ink/10 hover:ring-ink/40">
          <Copy className="size-4" aria-hidden="true" />
        </button>
      )}
    </div>
  )
}

/* ─── waiting ──────────────────────────────────────────────────────────── */

function WaitingView({
  order,
  outside,
  message,
  copy,
  onResend,
  look,
}: {
  order: Order
  outside: boolean
  message: string
  copy: (text: string, msg: string) => void
  onResend: () => void
  look?: () => void
}) {
  const [next, setNext] = useState(lookEvery)
  useEffect(() => {
    let left = lookEvery
    const t = setInterval(() => {
      left = left <= 1 ? lookEvery : left - 1
      setNext(left)
      if (left === lookEvery) look?.()
    }, 1000)
    // back from Messenger: look straight away
    const back = () => !document.hidden && look?.()
    document.addEventListener('visibilitychange', back)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', back)
    }
  }, [look])

  return (
    <main className="mx-auto max-w-2xl px-5 pt-10 text-center md:pt-16">
      <div className="relative mx-auto mt-6 w-[min(18rem,72%)]">
        {[[-8, 10], [104, 18], [-4, 78], [100, 72], [48, -14]].map(([x, y], i) => (
          <span
            key={i}
            aria-hidden="true"
            className="animate-twinkle absolute text-foil"
            style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${-i * 0.6}s` }}
          >
            <Sparkle className={i % 2 ? 'size-3' : 'size-4'} />
          </span>
        ))}
        <div className="animate-sway" style={{ transformOrigin: 'top center' }}>
          <Envelope open={false} initial="s" />
        </div>
      </div>

      <p className="mt-10 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-primary">
        <Sparkle /> {outside ? 'payment sent' : 'thank you!'}
      </p>
      <h1 className="mt-2 font-serif text-[2.3rem] leading-[1.05] tracking-tight text-balance md:text-5xl" style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}>
        {outside ? (
          <>
            we’ll confirm it <em className="text-primary">after 8am.</em>
          </>
        ) : (
          <>
            confirming your <em className="text-primary">payment…</em>
          </>
        )}
      </h1>
      <p className="mx-auto mt-3 max-w-md text-muted-foreground">
        {outside ? (
          <>It’s late here in the Philippines, so our team is resting. Your order is safe: we confirm payments first thing, from 8am PH time.</>
        ) : (
          <>Usually within 1 hour ({confirmHours.from}am–{confirmHours.to - 12}pm PH time). Then your files start, and we reply in your Messenger chat.</>
        )}
      </p>

      <p className="mx-auto mt-5 flex w-fit items-center gap-2 rounded-full bg-card px-4 py-2 text-sm ring-1 ring-ink/10" aria-live="off">
        <span className="relative flex size-2.5">
          <span className="animate-twinkle absolute inset-0 rounded-full bg-leaf" />
          <span className="relative size-2.5 rounded-full bg-leaf" />
        </span>
        checks by itself · next in 0:{String(next).padStart(2, '0')}
      </p>

      <div className="mx-auto mt-8 max-w-md rounded-[1.5rem] border border-ink/10 bg-card p-5 text-left">
        <p className="font-semibold">bookmark this page</p>
        <p className="mt-1 text-sm text-muted-foreground">It’s your private order link: your files, your invitation link and your guest list all live here. It’s also in your Messenger chat with us.</p>
        <div className="mt-3 flex items-center gap-2 rounded-xl bg-muted/60 p-1.5 pl-3">
          <span className="min-w-0 flex-1 truncate text-sm">{orderUrl(order).replace('https://', '')}</span>
          <button
            type="button"
            onClick={() => copy(orderUrl(order), 'order link copied')}
            className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-ink px-4 text-sm font-semibold text-paper"
          >
            <Copy className="size-4" aria-hidden="true" /> copy
          </button>
        </div>
        <a href={orderPath(order)} className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline">
          open my order page <ArrowRight className="size-4" aria-hidden="true" />
        </a>
      </div>

      <div className="mx-auto mt-6 max-w-md text-sm text-muted-foreground">
        didn’t send the screenshot yet?{' '}
        <a
          href={`${messengerUrl}?text=${encodeURIComponent(message)}`}
          target="_blank"
          rel="noopener"
          onClick={onResend}
          className="inline-flex min-h-11 items-center font-semibold text-ink underline decoration-foil decoration-2 underline-offset-4"
        >
          send it on Messenger
        </a>
      </div>
      {outside && (
        <p className="mx-auto mt-2 inline-flex items-center gap-2 text-xs text-muted-foreground">
          <Moon className="size-3.5" aria-hidden="true" /> messages sent tonight are answered from 8am
        </p>
      )}
    </main>
  )
}

/* ─── rejected · expired ───────────────────────────────────────────────── */

function RejectedView({ order, onPayDifference }: { order: Order; onPayDifference: (diff: number) => void }) {
  const received = order.reject?.received
  const diff = stillToPay(order)
  const chat = `${messengerUrl}?text=${encodeURIComponent(`Hi Starlit Invites! About my order ${order.code}: my payment wasn’t confirmed. Can you help?`)}`
  return (
    <main className="mx-auto max-w-xl px-5 pt-10 md:pt-16">
      <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-primary">
        <Sparkle /> payment not confirmed
      </p>
      <h1 className="mt-2 font-serif text-[2.3rem] leading-[1.05] tracking-tight md:text-5xl" style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}>
        let’s sort this <em className="text-primary">out.</em>
      </h1>
      <p className="mt-3 text-muted-foreground">Your design and your order are still saved. Nothing is lost.</p>

      <div className="mt-6 rounded-[1.5rem] border-2 border-primary/40 bg-card p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">the reason</p>
        <p className="mt-1 font-serif text-xl">{order.reject?.reason ?? 'We couldn’t find this payment in GCash.'}</p>
        {received != null && (
          <dl className="mt-4 grid grid-cols-3 gap-2 text-center text-sm">
            <div className="rounded-xl bg-muted/60 p-2">
              <dt className="text-xs text-muted-foreground">your order</dt>
              <dd className="font-serif text-lg">₱{order.total}</dd>
            </div>
            <div className="rounded-xl bg-muted/60 p-2">
              <dt className="text-xs text-muted-foreground">we received</dt>
              <dd className="font-serif text-lg">₱{received}</dd>
            </div>
            <div className="rounded-xl bg-foil/20 p-2">
              <dt className="text-xs text-muted-foreground">still to pay</dt>
              <dd className="font-serif text-lg">₱{diff}</dd>
            </div>
          </dl>
        )}
        <p className="mt-4 text-sm text-muted-foreground">We’ve also explained it in your Messenger chat.</p>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        {diff != null && diff > 0 ? (
          <button
            type="button"
            onClick={() => onPayDifference(diff)}
            className="inline-flex min-h-13 flex-1 items-center justify-center gap-2 rounded-full bg-primary px-6 font-semibold text-primary-foreground shadow-[0_3px_0_0_var(--ink)]"
          >
            pay the difference · ₱{diff}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onPayDifference(order.total)}
            className="inline-flex min-h-13 flex-1 items-center justify-center gap-2 rounded-full bg-primary px-6 font-semibold text-primary-foreground shadow-[0_3px_0_0_var(--ink)]"
          >
            pay again
          </button>
        )}
        <a href={chat} target="_blank" rel="noopener" className="inline-flex min-h-13 flex-1 items-center justify-center gap-2 rounded-full border-2 border-ink px-6 font-semibold">
          <MessageCircle className="size-5" aria-hidden="true" /> message us
        </a>
      </div>
    </main>
  )
}

function ExpiredView({ order, onRestart }: { order: Order; onRestart: () => void | Promise<void> }) {
  return (
    <main className="mx-auto max-w-xl px-5 pt-10 text-center md:pt-16">
      <span className="mx-auto grid size-16 place-items-center rounded-full bg-kraft">
        <Clock className="size-7 text-primary" aria-hidden="true" />
      </span>
      <h1 className="mt-6 font-serif text-[2.3rem] leading-[1.05] tracking-tight md:text-5xl" style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}>
        this order <em className="text-primary">expired.</em>
      </h1>
      <p className="mx-auto mt-3 max-w-sm text-muted-foreground">
        We hold orders for {expiryHours} hours. Your design is saved, so you can pay now and carry on where you left off.
      </p>
      <div className="mt-7 flex flex-col items-center gap-3">
        <button
          type="button"
          onClick={onRestart}
          className="inline-flex min-h-13 items-center gap-2 rounded-full bg-primary px-7 font-semibold text-primary-foreground shadow-[0_3px_0_0_var(--ink)]"
        >
          <RefreshCw className="size-5" aria-hidden="true" /> start payment again · ₱{order.total}
        </button>
        <a href={order.extra ? `/o/${order.extra.link}` : `/ph/create/${order.template}`} className="inline-flex min-h-11 items-center text-sm font-semibold underline decoration-foil decoration-2 underline-offset-[6px]">
          {order.extra ? 'back to my order' : 'edit my design first'}
        </a>
      </div>
      {order.slug && <p className="mt-6 text-xs text-muted-foreground">Your link starlitinvites.com/{order.slug} is open to others again. If someone takes it first, we give you one close to it.</p>}
    </main>
  )
}

/* ─── dev ──────────────────────────────────────────────────────────────── */

type DevState = 'pay' | 'waiting' | 'outside' | 'rejected' | 'expired' | 'approve'

function DevSwitcher({ onState }: { onState: (s: DevState) => void }) {
  const [open, setOpen] = useState(false)
  const dev = useDevTools()
  if (!dev) return null
  const states: { value: DevState; label: string }[] = [
    { value: 'pay', label: 'pay' },
    { value: 'waiting', label: 'waiting (in hours)' },
    { value: 'outside', label: 'waiting (outside hours)' },
    { value: 'rejected', label: 'rejected · amount short' },
    { value: 'expired', label: 'expired after 24 h' },
    { value: 'approve', label: 'approve → order page' },
  ]
  return (
    <div className="fixed bottom-3 right-3 z-[80] text-sm">
      {open && (
        <div className="mb-2 w-56 rounded-2xl border border-ink/15 bg-card p-2 shadow-xl">
          <p className="px-2 pb-1 pt-1 text-xs font-semibold uppercase tracking-[0.18em] text-primary">dev · pay</p>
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

