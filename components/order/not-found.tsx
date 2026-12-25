import { ArrowRight, MessageCircle } from 'lucide-react'
import { FlowHeader } from '@/components/flow-header'
import { MiniFooter } from '@/components/mini-footer'
import { messengerUrl } from '@/lib/site-data'

/** A private link that opens nothing: mistyped, or cut off when it was copied. */
export function OrderNotFound() {
  return (
    <div className="min-h-dvh pb-16">
      <FlowHeader step="pay" />
      <main className="mx-auto max-w-xl px-5 pt-12 text-center md:pt-20">
        <h1 className="font-serif text-[2.3rem] leading-[1.05] tracking-tight md:text-5xl" style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}>
          we can’t find <em className="text-primary">this order.</em>
        </h1>
        <p className="mx-auto mt-3 max-w-sm text-muted-foreground">Part of the link may be missing. Find your order with its code and your mobile number instead.</p>
        <div className="mt-7 flex flex-col items-center gap-3">
          <a href="/ph/find-my-order" className="inline-flex min-h-13 items-center gap-2 rounded-full bg-primary px-6 font-semibold text-primary-foreground shadow-[0_3px_0_0_var(--ink)]">
            find my order <ArrowRight className="size-5" aria-hidden="true" />
          </a>
          <a href={`${messengerUrl}?text=${encodeURIComponent('Hi Starlit Invites! My order link doesn’t open.')}`} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline decoration-foil decoration-2 underline-offset-[6px]">
            <MessageCircle className="size-4" aria-hidden="true" /> message us on Messenger
          </a>
        </div>
      </main>
      <MiniFooter />
    </div>
  )
}
