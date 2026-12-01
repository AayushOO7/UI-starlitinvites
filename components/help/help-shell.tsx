import { MessageCircle } from 'lucide-react'
import { CreateSheetProvider } from '@/components/create-sheet'
import { Sparkle } from '@/components/motifs'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { messengerUrl } from '@/lib/site-data'

/** B11 · the shared layout of find my order, the FAQ and the legal pages: site header, content,
 *  a "still stuck?" Messenger card and the ink footer. */
export function HelpShell({ children }: { children: React.ReactNode }) {
  return (
    <CreateSheetProvider>
      <SiteHeader />
      <main className="pb-16">{children}</main>
      <StillStuck />
      <SiteFooter />
    </CreateSheetProvider>
  )
}

export function StillStuck() {
  return (
    <section className="mx-auto mb-20 max-w-3xl px-5 md:px-8">
      <div className="flex flex-col items-start gap-4 rounded-[1.5rem] bg-kraft/70 p-6 md:flex-row md:items-center md:justify-between md:p-8">
        <div>
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-primary">
            <Sparkle /> still stuck?
          </p>
          <p className="mt-1 font-serif text-2xl leading-snug">Real people reply every day, 8am to 10pm.</p>
        </div>
        <a
          href={messengerUrl}
          target="_blank"
          rel="noopener"
          className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-full border-2 border-ink px-5 font-semibold transition-colors hover:bg-ink hover:text-paper"
        >
          <MessageCircle className="size-5" aria-hidden="true" /> chat with us on Messenger
        </a>
      </div>
    </section>
  )
}

export function HelpTitle({ eyebrow, title, accent, children }: { eyebrow: string; title: string; accent: string; children?: React.ReactNode }) {
  return (
    <div>
      <p className="mb-3 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-primary">
        <Sparkle /> {eyebrow}
      </p>
      <h1 className="font-serif text-[2.5rem] leading-[1.02] tracking-tight text-balance md:text-6xl" style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}>
        {title}
        <em className="text-primary">{accent}</em>
      </h1>
      {children && <p className="mt-4 max-w-xl text-muted-foreground md:text-lg">{children}</p>}
    </div>
  )
}
