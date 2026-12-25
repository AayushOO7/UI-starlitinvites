'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { AlertCircle, ArrowRight, Loader2, MessageCircle } from 'lucide-react'
import { useCatalog, useOrdering } from '@/components/catalog'
import { HelpTitle } from '@/components/help/help-shell'
import { formatMobile, isValidMobile, normalizeMobile, orderPath, sampleOrder, sampleOrderCode, type Order } from '@/lib/orders'
import { ask } from '@/lib/shop-api'
import { messengerUrl } from '@/lib/site-data'
import { cn } from '@/lib/utils'

// B11 · find my order (FR-39): order code + mobile number → the private order page. No account.

/** Without a database: orders saved on this device, plus the sample order (INV-7K3Q · 0917 123 4567). */
function lookup(code: string, mobile: string): Order | null {
  const all: Order[] = [sampleOrder()]
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (k?.startsWith('starlit:order:')) all.push(JSON.parse(localStorage.getItem(k) || 'null'))
    }
  } catch {}
  return all.find((o) => o && o.code.toUpperCase() === code && o.mobile === mobile) ?? null
}

/** "inv7k3q", "INV 7K3Q" → "INV-7K3Q". */
const tidyCode = (v: string) => {
  const raw = v.toUpperCase().replace(/[^A-Z0-9]/g, '')
  const rest = raw.startsWith('INV') ? raw.slice(3) : raw
  return `INV-${rest.slice(0, 4)}`
}

export function FindOrder() {
  const { prices } = useCatalog()
  const ordering = useOrdering()
  const [tooMany, setTooMany] = useState('')
  const router = useRouter()
  const [code, setCode] = useState('')
  const [mobile, setMobile] = useState('')
  const [state, setState] = useState<'idle' | 'checking' | 'notfound'>('idle')
  const [touched, setTouched] = useState(false)
  const tidy = tidyCode(code)
  const digits = normalizeMobile(mobile)
  const codeOk = /^INV-[A-Z0-9]{4}$/.test(tidy)
  const mobileOk = isValidMobile(digits)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setTouched(true)
    if (!codeOk || !mobileOk) return
    setState('checking')
    setTooMany('')
    if (ordering && tidy !== sampleOrderCode) {
      const res = await ask<{ path: string }>('find', { code: tidy, mobile: digits })
      if (res.ok) return router.push(res.data.path)
      if (res.status !== 404) setTooMany(res.message)
      return setState(res.status === 404 ? 'notfound' : 'idle')
    }
    setTimeout(() => {
      const o = lookup(tidy, digits)
      if (o) router.push(orderPath(o))
      else setState('notfound')
    }, 700)
  }

  const help = `${messengerUrl}?text=${encodeURIComponent(`Hi Starlit Invites! I can’t find my order. My order code is ${codeOk ? tidy : '(not sure)'}.`)}`

  return (
    <div className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)] gap-10 px-5 pt-10 md:px-8 md:pt-16 lg:grid-cols-[1fr_22rem] lg:items-start lg:gap-14">
      <div>
        <HelpTitle eyebrow="find my order" title="lost your order " accent="link?">
          Type your order code and the mobile number you ordered with. We’ll open your order page.
        </HelpTitle>

        <form onSubmit={submit} noValidate className="mt-8 rounded-[1.75rem] border border-ink/10 bg-card p-5 shadow-[0_24px_48px_-32px_oklch(0.23_0.028_20/0.5)] md:p-7">
          <label htmlFor="fo-code" className="mb-1.5 block text-sm font-semibold">
            order code
          </label>
          <input
            id="fo-code"
            value={code}
            onChange={(e) => {
              setCode(e.target.value.slice(0, 12))
              setState('idle')
            }}
            onBlur={() => code && setCode(tidy)}
            autoCapitalize="characters"
            autoComplete="off"
            placeholder="INV-7K3Q"
            aria-invalid={touched && !codeOk}
            className={cn('h-13 w-full rounded-2xl border bg-paper px-4 font-mono text-lg tracking-wider outline-none focus:border-ink', touched && !codeOk ? 'border-primary' : 'border-ink/15')}
          />
          {touched && !codeOk && (
            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-primary">
              <AlertCircle className="size-3.5" aria-hidden="true" /> it looks like INV- and 4 letters or numbers
            </p>
          )}

          <label htmlFor="fo-mobile" className="mb-1.5 mt-5 block text-sm font-semibold">
            mobile number
          </label>
          <div className={cn('flex h-13 items-center gap-2 rounded-2xl border bg-paper focus-within:border-ink', touched && !mobileOk ? 'border-primary' : 'border-ink/15')}>
            <span className="flex h-full items-center border-r border-ink/15 pl-4 pr-3 text-sm font-semibold">🇵🇭 +63</span>
            <input
              id="fo-mobile"
              value={formatMobile(digits)}
              onChange={(e) => {
                setMobile(normalizeMobile(e.target.value).slice(0, 10))
                setState('idle')
              }}
              inputMode="tel"
              autoComplete="tel-national"
              placeholder="917 123 4567"
              aria-invalid={touched && !mobileOk}
              className="h-full min-w-0 flex-1 bg-transparent pr-4 outline-none"
            />
          </div>
          {touched && !mobileOk && (
            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-primary">
              <AlertCircle className="size-3.5" aria-hidden="true" /> the mobile number you ordered with (9xx xxx xxxx)
            </p>
          )}

          {state === 'notfound' && (
            <div role="alert" className="mt-5 rounded-2xl bg-primary/10 p-4 text-sm">
              <p className="font-semibold text-primary">we couldn’t find that order.</p>
              <p className="mt-1 text-muted-foreground">Check the code and number, or message us: we can find it by your name too.</p>
              <a href={help} target="_blank" rel="noopener" className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-4 font-semibold text-paper">
                <MessageCircle className="size-4" aria-hidden="true" /> message us on Messenger
              </a>
            </div>
          )}

          {tooMany && (
            <p role="alert" className="mt-5 flex items-start gap-2 text-sm font-semibold text-primary">
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> {tooMany}
            </p>
          )}

          <button
            type="submit"
            disabled={state === 'checking'}
            className="mt-6 flex min-h-13 w-full items-center justify-center gap-2 rounded-full bg-primary font-semibold text-primary-foreground shadow-[0_3px_0_0_var(--ink)] transition-transform active:scale-[0.98] disabled:opacity-80"
          >
            {state === 'checking' ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : null}
            {state === 'checking' ? 'looking…' : 'open my order'}
            {state !== 'checking' && <ArrowRight className="size-5" aria-hidden="true" />}
          </button>
        </form>
      </div>

      {/* where to find the code */}
      <aside aria-labelledby="where-code" className="rounded-[1.75rem] bg-kraft/60 p-5 md:p-6">
        <h2 id="where-code" className="font-serif text-2xl">
          where’s my order code?
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">It starts with INV- and it’s in two places:</p>
        <div className="mt-4">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">1 · your Messenger chat with us</p>
          <div className="mt-2 rounded-2xl bg-card p-3 shadow-sm">
            <p className="ml-auto w-fit max-w-[90%] rounded-2xl rounded-br-md bg-ink px-3 py-2 text-xs leading-relaxed text-paper">
              Hi Starlit Invites! I’ve paid for my order.
              <br />
              Order code: <mark className="rounded bg-foil px-1 font-mono font-bold text-ink">INV-7K3Q</mark>
              <br />
              Amount: ₱{prices.complete}
            </p>
          </div>
        </div>
        <div className="mt-5">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">2 · your GCash receipt</p>
          <div className="mt-2 rounded-2xl bg-card p-3 text-xs shadow-sm">
            <p className="flex justify-between text-muted-foreground">
              <span>Sent via GCash</span> <span>₱{prices.complete}.00</span>
            </p>
            <p className="mt-2 text-muted-foreground">Message</p>
            <p className="font-mono font-bold">
              <mark className="rounded bg-foil px-1 text-ink">INV-7K3Q</mark>
            </p>
          </div>
        </div>
      </aside>
    </div>
  )
}
