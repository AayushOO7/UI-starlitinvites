import Image from 'next/image'
import { Heart, MailOpen, Music, PartyPopper, Play } from 'lucide-react'
import { LiveInvitationDemo } from '@/components/live-invitation-demo'
import { SectionHeading } from '@/components/section-heading'

function QrCode() {
  const size = 21
  const finder = (x: number, y: number) => {
    const inBox = (ox: number, oy: number) => x >= ox && x < ox + 7 && y >= oy && y < oy + 7
    const ring = (ox: number, oy: number) => {
      const dx = x - ox
      const dy = y - oy
      return dx === 0 || dx === 6 || dy === 0 || dy === 6 || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4)
    }
    if (inBox(0, 0)) return ring(0, 0) ? 1 : 0
    if (inBox(14, 0)) return ring(14, 0) ? 1 : 0
    if (inBox(0, 14)) return ring(0, 14) ? 1 : 0
    return -1
  }
  const cells: { x: number; y: number }[] = []
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const f = finder(x, y)
      const on = f === -1 ? (x * 7 + y * 13 + x * y * 3) % 5 < 2 : f === 1
      if (on) cells.push({ x, y })
    }
  }
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="size-full" aria-hidden="true">
      {cells.map((c) => (
        <rect key={`${c.x}-${c.y}`} x={c.x} y={c.y} width="1" height="1" fill="currentColor" />
      ))}
    </svg>
  )
}

function FormatCard({ label, spec, children }: { label: string; spec: string; children: React.ReactNode }) {
  return (
    <li className="flex w-[78%] shrink-0 snap-center flex-col md:w-auto">
      <div className="flex aspect-[4/5] items-center justify-center rounded-[1.25rem] bg-paper/[0.06] p-5 ring-1 ring-paper/10">
        {children}
      </div>
      <h3 className="mt-4 font-serif text-2xl">{label}</h3>
      <p className="mt-1 text-sm leading-relaxed text-paper/70">{spec}</p>
    </li>
  )
}

const liveFeatures = [
  { icon: MailOpen, label: 'a one-tap opener', detail: 'the wax seal cracks and the envelope opens' },
  { icon: Heart, label: 'scratch-to-reveal heart', detail: 'guests scratch the gold to see the name' },
  { icon: Music, label: 'background music', detail: 'starts with the tap, with a mute button' },
  { icon: PartyPopper, label: 'RSVP with confetti', detail: 'yes, maybe or can’t make it, no app needed' },
]

export function Formats() {
  return (
    <section aria-labelledby="formats-title" className="relative">
      <div className="scallop-top" aria-hidden="true" />
      <div className="bg-ink py-16 text-paper md:py-24">
        <div className="mx-auto max-w-7xl px-5 md:px-8">
          <SectionHeading id="formats-title" tone="dark" eyebrow="the complete set" title={<>one design, <em className="text-foil">every</em> format.</>}>
            Personalize once. Everything matches, from the link in the family GC to the card on lola’s ref.
          </SectionHeading>

          <article
            aria-labelledby="live-title"
            className="mt-10 grid overflow-hidden rounded-[1.5rem] bg-paper/[0.06] ring-1 ring-paper/10 md:grid-cols-2 lg:grid-cols-[1.05fr_1fr]"
          >
            <div className="relative flex items-center justify-center px-5 pb-4 pt-14 md:py-12">
              <span className="absolute left-4 top-4 rounded-full bg-foil px-2.5 py-1 text-xs font-semibold text-ink">
                the main event
              </span>
              <LiveInvitationDemo className="w-[58%] max-w-[250px] -rotate-[2deg] md:w-[56%]" />
            </div>
            <div className="flex flex-col justify-center p-6 pt-4 md:p-10 md:pl-4">
              <h3
                id="live-title"
                className="font-serif text-4xl italic leading-tight md:text-5xl"
                style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}
              >
                Live Invitation
              </h3>
              <p className="mt-3 max-w-md leading-relaxed text-paper/70">
                An animated invitation page your guests open from one link in Messenger or Viber. Countdown, map, program
                and RSVP, all in one place. No app, no sign-up.
              </p>
              <ul className="mt-7 grid gap-5 sm:grid-cols-2">
                {liveFeatures.map((f) => (
                  <li key={f.label} className="flex gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-paper/10 text-foil">
                      <f.icon className="size-5" aria-hidden="true" />
                    </span>
                    <span>
                      <span className="block font-semibold">{f.label}</span>
                      <span className="block text-sm leading-snug text-paper/60">{f.detail}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </article>
        </div>

        <ul className="no-scrollbar mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 md:mx-auto md:mt-8 md:grid md:max-w-7xl md:grid-cols-3 md:gap-6 md:overflow-visible md:px-8">
          <FormatCard label="invitation image" spec="Feed (4:5) and story (9:16) sizes for Facebook and Instagram, with a QR code to your Live Invitation.">
            <div className="@container relative size-full">
              <div className="absolute right-[3%] top-[2%] aspect-[9/16] h-[80%] rotate-[5deg] overflow-hidden rounded-[3cqw] shadow-xl ring-2 ring-paper/80">
                <Image src="/images/reel-1.png" alt="" fill sizes="160px" className="object-cover" />
                <div className="absolute inset-0 bg-gradient-to-b from-ink/50 via-transparent to-ink/75" />
                <p
                  className="absolute inset-x-0 bottom-[9%] text-center font-serif text-[length:7cqw] italic leading-none text-paper"
                  style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}
                >
                  Bea at eighteen
                </p>
                <span className="absolute left-[5%] top-[3%] rounded-[1cqw] bg-ink/60 px-[2cqw] py-[0.5cqw] text-[length:3cqw] text-paper">
                  story 9:16
                </span>
              </div>
              <div className="absolute bottom-[2%] left-[2%] aspect-[4/5] w-[64%] -rotate-[3deg] overflow-hidden rounded-[3cqw] shadow-2xl ring-2 ring-paper/80">
                <Image src="/images/reel-2.png" alt="" fill sizes="200px" className="object-cover object-[50%_62%]" />
                <div className="absolute inset-0 bg-gradient-to-b from-ink/70 via-ink/10 to-transparent" />
                <div className="absolute inset-x-0 top-[8%] text-center text-paper">
                  <p className="text-[length:2.6cqw] font-semibold uppercase tracking-[0.25em] text-foil">you’re invited</p>
                  <p
                    className="mt-[1cqw] font-serif text-[length:10cqw] italic leading-none"
                    style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}
                  >
                    Bea
                  </p>
                  <p className="font-serif text-[length:4cqw]">at eighteen</p>
                  <p className="mt-[1.5cqw] text-[length:2.8cqw] text-paper/80">14.02.2027 · The Manila Hotel</p>
                </div>
                <span className="absolute bottom-[4%] right-[5%] size-[11cqw] rounded-[1cqw] bg-paper p-[1cqw] text-ink">
                  <QrCode />
                </span>
                <span className="absolute bottom-[4%] left-[5%] rounded-[1cqw] bg-ink/60 px-[2cqw] py-[0.5cqw] text-[length:3cqw] text-paper">
                  feed 4:5
                </span>
              </div>
            </div>
          </FormatCard>

          <FormatCard label="vertical reel" spec="A 15 to 30 second 9:16 video with music, made for Messenger, Viber and TikTok.">
            <div className="relative aspect-[9/16] h-[92%] overflow-hidden rounded-xl ring-4 ring-paper/90">
              <Image src="/images/reel-3.png" alt="" fill sizes="160px" className="object-cover" />
              <div className="@container absolute inset-0 bg-gradient-to-b from-ink/55 via-transparent to-ink/80">
                <div className="absolute inset-x-[5%] top-[3%] flex gap-[2cqw]" aria-hidden="true">
                  <span className="h-[1.5cqw] flex-1 rounded-full bg-paper" />
                  <span className="h-[1.5cqw] flex-1 rounded-full bg-paper" />
                  <span className="h-[1.5cqw] flex-1 rounded-full bg-paper/35" />
                </div>
                <span className="absolute inset-0 flex items-center justify-center">
                  <span className="flex size-11 items-center justify-center rounded-full bg-paper/90 text-ink">
                    <Play className="ml-0.5 size-4 fill-current" aria-hidden="true" />
                  </span>
                </span>
                <div className="absolute inset-x-0 bottom-0 p-[7cqw] text-paper">
                  <p className="text-[length:4.5cqw] font-semibold uppercase tracking-[0.2em] text-foil">saturday · 14.02.2027</p>
                  <p
                    className="mt-[1.5cqw] font-serif text-[length:11cqw] italic leading-[1.02]"
                    style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}
                  >
                    see you in the garden
                  </p>
                </div>
                <span className="absolute right-[5%] top-[7%] rounded bg-ink/70 px-1.5 py-0.5 text-[0.6rem]">0:24</span>
              </div>
            </div>
          </FormatCard>

          <FormatCard
            label="print-ready PDF"
            spec="5×7 inches with bleed and crop marks, for lola and the titos who like paper. The QR code opens your Live Invitation."
          >
            <div className="relative w-[70%] bg-card p-[10%] text-ink shadow-xl">
              <span className="absolute -left-3 top-3 h-px w-2 bg-paper/60" aria-hidden="true" />
              <span className="absolute -top-3 left-3 h-2 w-px bg-paper/60" aria-hidden="true" />
              <span className="absolute -right-3 bottom-3 h-px w-2 bg-paper/60" aria-hidden="true" />
              <span className="absolute -bottom-3 right-3 h-2 w-px bg-paper/60" aria-hidden="true" />
              <div className="border border-foil/70 px-2 py-5 text-center">
                <p className="text-[0.5rem] font-semibold uppercase tracking-[0.25em] text-foil">join us for the debut of</p>
                <p
                  className="mt-2 font-serif text-xl italic leading-none"
                  style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}
                >
                  Bea Santos
                </p>
                <p className="mt-1 font-serif text-xs">at eighteen</p>
                <p className="mt-2 text-[0.55rem] text-muted-foreground">14.02.2027 · The Manila Hotel</p>
                <div className="mx-auto mt-3 size-9 text-ink">
                  <QrCode />
                </div>
              </div>
            </div>
          </FormatCard>
        </ul>
      </div>
      <div className="scallop-bottom" aria-hidden="true" />
    </section>
  )
}
