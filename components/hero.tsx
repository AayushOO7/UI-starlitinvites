import Image from 'next/image'
import { getCatalog } from '@/lib/catalog-server'
import { CreateButton } from '@/components/create-sheet'
import { LiveInvitationDemo } from '@/components/live-invitation-demo'
import { Play } from 'lucide-react'
import { QuickLookButton } from '@/components/quick-look/button'
import { ReelPlayer } from '@/components/reel-player'
import { beaDate, dateLabel } from '@/lib/dates'

export async function Hero() {
  const { saving, templates, shows } = await getCatalog()
  // Bea's letter is our best first look; if it rests, any other design will do
  const sample = shows('blush-letter') ? 'blush-letter' : templates[0]?.slug
  return (
    <section id="top" aria-labelledby="hero-title" className="relative overflow-x-clip">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 pb-20 pt-8 md:px-8 md:pt-14 lg:grid-cols-[1fr_1.15fr] lg:items-center lg:gap-14 lg:pb-28">
        <div className="relative z-10">
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-ink/15 bg-card px-3 py-1.5 text-xs font-medium">
            <span className="size-2 rounded-full bg-leaf" aria-hidden="true" />
            live invitations, reels & print-ready PDFs
          </p>
          <h1
            id="hero-title"
            className="font-serif text-[3.1rem] leading-[0.95] tracking-[-0.02em] text-balance md:text-7xl lg:text-[5.4rem]"
            style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}
          >
            the party starts the moment they <em className="text-primary">open&nbsp;it.</em>
          </h1>
          <p className="mt-5 max-w-md text-[1.05rem] leading-relaxed text-pretty text-muted-foreground md:text-lg">
            One design, the whole set: a Live Invitation your guests open from one link, plus the image, a reel for
            Messenger and Viber, and a print-ready PDF for lola.
          </p>
          <div id="hero-cta" className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
            <CreateButton className="w-full sm:w-auto" />
            {sample && (
              <QuickLookButton
                slug={sample}
                label="See a sample invitation"
                className="inline-flex min-h-13 items-center justify-center gap-2.5 rounded-full border-2 border-ink px-6 font-semibold transition-colors hover:bg-ink hover:text-paper"
              >
                <Play className="size-3.5 fill-primary text-primary" aria-hidden="true" /> see a sample
              </QuickLookButton>
            )}
          </div>
          <p className="mt-5 text-sm text-muted-foreground">
            launch price · save ₱{saving} · pay with GCash
          </p>
        </div>

        <div className="relative pb-12 sm:pb-14">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[1.75rem] shadow-[0_30px_60px_-30px_oklch(0.23_0.028_20/0.45)] sm:aspect-[5/4]">
            <div className="@container absolute inset-y-0 left-[50%] aspect-[1408/768] h-full -translate-x-[50.5%] sm:left-[38%]">
              <Image
                src="/images/hero-suite.png"
                alt="A foil-bordered debut invitation resting on an envelope with a woven banig liner, surrounded by sampaguita"
                fill
                priority
                sizes="(min-width: 1024px) 1100px, 180vw"
                className="object-cover"
              />
              <div className="absolute left-[41%] top-[31%] hidden w-[19%] flex-col items-center text-center text-[oklch(0.45_0.07_65)] sm:flex">
                <p className="text-[length:0.9cqw] font-semibold uppercase tracking-[0.3em]">you’re invited to</p>
                <p
                  className="mt-[1.2cqw] font-serif text-[length:3.6cqw] italic leading-none"
                  style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}
                >
                  Bea
                </p>
                <p className="mt-[0.4cqw] font-serif text-[length:1.55cqw] leading-none">at eighteen</p>
                <span className="my-[1.4cqw] block h-px w-1/3 bg-current opacity-50" />
                <p className="text-[length:0.95cqw] leading-relaxed">
                  {dateLabel(beaDate())}
                  <br />
                  The Manila Hotel
                </p>
              </div>
            </div>
          </div>

          <ReelPlayer className="absolute -bottom-1 left-[4%] w-[40%] -rotate-[4deg] sm:-bottom-3 sm:left-[3%] sm:w-[25%]" />

          <div className="absolute bottom-0 right-[4%] z-10 w-[46%] rotate-[2deg] sm:w-[31%]">
            <LiveInvitationDemo />
            {/* tapping the phone opens the real thing; its pause button stays on top */}
            {sample && <QuickLookButton slug={sample} label="Open this invitation" className="absolute inset-0 z-10 rounded-[2rem]" />}
          </div>

          <p className="absolute left-3 top-4 -rotate-[4deg] rounded-sm bg-card px-3 py-2 font-serif text-sm italic shadow-md sm:left-auto sm:right-6 sm:top-6 sm:rotate-[5deg]">
            a link for the GC,
            <br />
            printed for lola
          </p>
        </div>
      </div>
    </section>
  )
}
