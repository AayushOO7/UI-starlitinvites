'use client'

import { useEffect, useRef, useState } from 'react'
import { DoorLeaf } from '@/components/live-invitation/openers'
import { Particles } from '@/components/live-invitation/particles'
import { useReducedMotion } from '@/components/live-invitation/motion'
import { NameText, Ornament } from '@/components/look'
import { eventWords } from '@/lib/event'
import { isDark, occasionWords } from '@/lib/invitations'
import { dateLabel, hostNames, initialsOf, paletteOf, secondStop, timeRange, titleOf } from '@/lib/templates'
import { cn } from '@/lib/utils'
import { Backdrop } from './faces'
import { scrub } from './scrub'
import { Credit, Editable, FileName, LinkMark, shortLink, useFileMode, Watermark, type EditTarget, type FaceProps } from './shared'

// The reel: 24 seconds, five scenes, in the design's own style. All movement is plain CSS with fixed
// starting times. In the editor the browser plays it; for the real MP4, files/ puts it at every
// 1/30 second and takes a picture (see scrub.ts). So the preview and the file can't drift apart.
//
//   0–4    the doors or the envelope open
//   3–9    who: the name, the line, who's inviting
//   9–14   when: the date on a sheet of paper
//   14–19  where: the place, the second place, the dress code
//   19–24  the link and the reply-by date

export const reelSeconds = 24
const cuts = { name: [3, 9], date: [8.8, 13.5], place: [13.9, 19.1], reply: [18.8, 99] } as const

/** The moment that shows a field best: tapping "venue" in the editor holds the reel there. */
const momentOf: Partial<Record<EditTarget, number>> = { name: 7.5, line: 7.5, hosts: 7.5, photos: 7.5, date: 12.5, time: 12.5, endTime: 12.5, venue: 17.5, secondVenue: 17.5, secondName: 17.5, secondTime: 17.5, dressCode: 17.5, dressColors: 17.5, rsvpBy: 22.5 }
const moments = [7.5, 12.5, 17.5, 22.5]

const at = (s: number, more?: React.CSSProperties) => ({ '--at': `${s}s`, ...more }) as React.CSSProperties

function Scene({ from, to, children, className }: { from: number; to: number; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('reel-scene absolute inset-0', className)} style={{ '--from': `${from}s`, '--to': `${to}s` } as React.CSSProperties}>
      {children}
    </div>
  )
}

/** The dark behind light words. It starts just above them however many lines there are, so they always read. */
const WordShade = () => (
  <span aria-hidden="true" className="absolute -inset-x-[7cqw] -bottom-[100cqw] -top-[34cqw] -z-10 bg-[linear-gradient(to_bottom,transparent,color-mix(in_srgb,var(--reel-shade)_82%,transparent)_34cqw,color-mix(in_srgb,var(--reel-shade)_94%,transparent)_70cqw,var(--reel-shade)_110cqw)]" />
)

/** Small spaced caps above the big words. */
const Kicker = ({ children, s }: { children: React.ReactNode; s: number }) => (
  <p className="reel-up text-[3.3cqw] font-semibold uppercase leading-tight tracking-[0.3em] text-[var(--reel-kicker)]" style={at(s)}>
    {children}
  </p>
)

function Opening({ template, draft }: FaceProps) {
  const theme = paletteOf(template, draft).theme
  const initial = initialsOf(draft.fields.name)
  const title = titleOf(template, draft.fields.name)
  // party letters are many colours, and some would vanish on a colourful envelope
  const lettering = template.look.name === 'party' ? 'serif' : template.look.name
  const wide = initial.length > 2 // "K & J"
  const hello = template.opener === 'doors' || isDark(theme.envelope) ? 'text-[oklch(0.96_0.015_90)]' : 'text-ink'
  const words = (
    <div className={cn('reel-out absolute inset-x-0 bottom-[14%] z-30 px-[8cqw] text-center', hello)} style={at(1.3)}>
      <p className="text-[2.9cqw] font-semibold uppercase tracking-[0.3em] opacity-85">{template.opener === 'doors' ? 'you’re invited to' : occasionWords[template.occasion].from}</p>
      <p className={cn('mt-[2cqw] text-balance leading-[1.05]', title.length > 18 ? 'text-[9cqw]' : 'text-[12cqw]')}>
        <NameText name={title} style={lettering} />
      </p>
    </div>
  )

  if (template.opener === 'doors') {
    return (
      <div aria-hidden="true" className="reel-out absolute inset-0 z-20 [perspective:900px]" style={at(3.8)}>
        <DoorLeaf side="left" theme={theme} className="reel-door-left" style={at(1.5)} />
        <DoorLeaf side="right" theme={theme} className="reel-door-right" style={at(1.5)} />
        <div className="absolute inset-0 grid place-items-center pb-[18%]">
          <span className="reel-out relative grid size-[32cqw] place-items-center rounded-full border border-foil shadow-[0_10px_30px_-10px_rgba(0,0,0,0.7)]" style={at(1.1, { backgroundColor: theme.envelopeDeep })}>
            <span className="absolute inset-[1.6cqw] rounded-full border border-foil/50" />
            <span className={cn('whitespace-nowrap font-script leading-none text-foil', wide ? 'text-[8.5cqw]' : 'text-[13cqw]')}>{initial}</span>
          </span>
        </div>
        <div className="reel-out absolute inset-x-0 bottom-0 h-2/5 bg-[linear-gradient(transparent,rgba(0,0,0,0.6)_55%)]" style={at(1.3)} />
        {words}
      </div>
    )
  }

  // the envelope: the seal lifts, the flap swings up, the pocket slides away
  return (
    <div aria-hidden="true" className="reel-out absolute inset-0 z-20 [perspective:900px]" style={at(3.5)}>
      <div className="reel-drop absolute inset-0" style={at(2.3)}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full">
          <polygon points="0,0 50,52 100,0 100,100 0,100" fill={theme.envelope} />
          <polyline points="0,100 50,66 100,100" fill="none" stroke={theme.envelopeDeep} strokeOpacity="0.6" vectorEffect="non-scaling-stroke" />
        </svg>
        {words}
      </div>
      <svg viewBox="0 0 100 52" preserveAspectRatio="none" className="reel-flap absolute inset-x-0 top-0 h-[52%] w-full" style={at(1.4)}>
        <polygon points="0,0 100,0 50,52" fill={theme.envelope} />
        <polyline points="0,0 50,52 100,0" fill="none" stroke="var(--foil)" strokeOpacity="0.8" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
      </svg>
      <span className="reel-out absolute left-1/2 top-[52%] -ml-[12cqw] -mt-[12cqw] grid size-[24cqw] place-items-center rounded-[47%_53%_52%_48%/52%_48%_53%_47%] bg-[radial-gradient(circle_at_35%_28%,oklch(0.86_0.08_84),var(--foil)_45%,oklch(0.55_0.1_64))] shadow-[0_6px_18px_-6px_rgba(0,0,0,0.5)]" style={at(1)}>
        <span className="absolute inset-[2.2cqw] rounded-full border border-[oklch(0.5_0.09_62/0.5)]" />
        <span className={cn('whitespace-nowrap font-script leading-none text-[oklch(0.36_0.07_58)]', wide ? 'text-[6cqw]' : 'text-[9cqw]')}>{initial}</span>
      </span>
    </div>
  )
}

/** A sheet of paper with an arched top that slides up over the picture. */
function Sheet({ s, children }: { s: number; children: React.ReactNode }) {
  return (
    <div className="reel-lift absolute inset-x-[6%] bottom-0 top-[13%] rounded-t-[999px] bg-card text-ink shadow-[0_-20px_60px_-20px_rgba(0,0,0,0.6)]" style={at(s)}>
      <span className="pointer-events-none absolute inset-x-[2.4cqw] bottom-0 top-[2.4cqw] rounded-t-[999px] border-x border-t border-foil/70" />
      <span className="pointer-events-none absolute inset-x-[3.8cqw] bottom-0 top-[3.8cqw] rounded-t-[999px] border-x border-t border-foil/35" />
      <div className="relative flex h-full flex-col items-center px-[9cqw] pb-[20%] pt-[30%] text-center">{children}</div>
    </div>
  )
}

/** One full play of the reel, from its first moment. */
function Film({ template, draft, ...edit }: FaceProps) {
  const { link } = useFileMode()
  const f = draft.fields
  const second = secondStop(template, draft)
  const common = { template, draft, ...edit }
  const [weekday, day, month, year] = titleCase(dateLabel(f.date)).split(/[ ·]+/)
  const colors = draft.dressColors.slice(0, 5)
  return (
    <>
      <div className="reel-zoom absolute inset-0">
        <Backdrop {...common} />
      </div>
      <div className="absolute inset-0 bg-[linear-gradient(to_bottom,color-mix(in_oklab,var(--reel-shade)_30%,transparent),transparent_22%,transparent_50%,color-mix(in_srgb,var(--reel-shade)_60%,transparent)_85%)]" />
      <Particles style={template.particles} />

      <Scene from={cuts.name[0]} to={cuts.name[1]} className="text-[var(--reel-words)]">
        <div className="absolute inset-x-[7cqw] bottom-[21%] isolate flex flex-col items-center text-center">
          <WordShade />
          <Kicker s={3.4}>you’re invited</Kicker>
          <Editable field="name" label="the name" {...edit} className="reel-up mt-[2.4cqw] block">
            {/* party letters on a dark scene: a lighter green, red and blue, or they disappear */}
            <span className="block" style={template.look.name === 'party' ? ({ '--leaf': 'var(--reel-leaf)', '--primary': 'var(--reel-red)' } as React.CSSProperties) : undefined}>
              <FileName {...common} script={18} other={12} />
            </span>
          </Editable>
          <div className="reel-up mt-[1.5cqw]" style={at(4.4)}>
            <Editable field="line" label="the line" {...edit}>
              <span className="block text-balance font-serif text-[6.4cqw] leading-tight">{f.line}</span>
            </Editable>
          </div>
          {hostNames(draft).length > 0 && (
            <div className="reel-up mt-[3cqw]" style={at(5.2)}>
              <Editable field="hosts" label="who’s inviting" {...edit}>
                <span className="block text-[3.4cqw] opacity-80">{eventWords[template.occasion].hostsLine}</span>
                {hostNames(draft).map((n) => (
                  <span key={n} className="block text-balance font-serif text-[4.6cqw] italic leading-snug">
                    {n}
                  </span>
                ))}
              </Editable>
            </div>
          )}
        </div>
      </Scene>

      <Scene from={cuts.date[0]} to={cuts.date[1]}>
        <Sheet s={8.9}>
          <p className="reel-up mt-[6cqw] text-[3.1cqw] font-semibold uppercase tracking-[0.3em] text-primary" style={at(9.7)}>save the date</p>
          <Editable field="date" label="the date" {...edit} className="mt-[4cqw] block w-full">
            <span className="reel-up block font-serif text-[6.5cqw] italic" style={at(10)}>{weekday}</span>
            <span className="reel-up block font-serif text-[44cqw] leading-[0.95] tracking-tight text-primary" style={at(10.3)}>{day}</span>
            <span className="reel-up block font-serif text-[8.5cqw] leading-tight" style={at(10.6)}>{month}</span>
            <span className="reel-up block text-[4cqw] tracking-[0.4em] text-muted-foreground" style={at(10.8)}>{year}</span>
          </Editable>
          <div className="reel-up" style={at(11.2)}>
            <Ornament kind={template.look.ornament} className="my-[4cqw]" />
            <Editable field="time" label="the time" {...edit}>
              <span className="block font-serif text-[6.6cqw] italic">{timeRange(f)}</span>
            </Editable>
          </div>
        </Sheet>
      </Scene>

      <Scene from={cuts.place[0]} to={cuts.place[1]} className="text-[var(--reel-words)]">
        <div className="absolute inset-x-[7cqw] bottom-[21%] isolate flex flex-col items-center text-center">
          <WordShade />
          <Kicker s={14.2}>{second ? eventWords[template.occasion].first : 'see you at'}</Kicker>
          <div className="reel-up mt-[2.4cqw]" style={at(14.5)}>
            <Editable field="venue" label="the venue" {...edit}>
              <span className={cn('block text-balance font-serif italic leading-[1.12]', f.venue.length > 34 ? 'text-[7.4cqw]' : 'text-[9.4cqw]')}>{f.venue}</span>
            </Editable>
          </div>
          {second && (
            <div className="reel-up mt-[4cqw]" style={at(15.3)}>
              <Editable field="secondVenue" label="the second place" {...edit}>
                <span className="block text-[3.6cqw] opacity-80">then {[second.label, second.time].filter(Boolean).join(', ')}</span>
                <span className={cn('block text-balance font-serif italic leading-[1.15]', second.venue.length > 34 ? 'text-[6cqw]' : 'text-[7.4cqw]')}>{second.venue}</span>
              </Editable>
            </div>
          )}
          {(f.dressCode.trim() || colors.length > 0) && (
            <div className="reel-up mt-[5cqw]" style={at(16)}>
              <Editable field="dressCode" label="the dress code" {...edit}>
                <span className="block text-[3.4cqw] opacity-80">wear {f.dressCode.trim() || 'these colours'}</span>
                <span className="mt-[2cqw] flex justify-center gap-[1.6cqw]">
                  {colors.map((c) => (
                    <span key={c.label} className="size-[6.4cqw] rounded-full ring-1 ring-foil/60" style={{ background: c.color }} />
                  ))}
                </span>
              </Editable>
            </div>
          )}
        </div>
      </Scene>

      <Scene from={cuts.reply[0]} to={cuts.reply[1]}>
        <Sheet s={18.9}>
          <p className="reel-up mt-[5cqw] text-[3.1cqw] font-semibold uppercase tracking-[0.3em] text-primary" style={at(19.7)}>{link === null ? 'see you there' : 'open your invitation'}</p>
          <div className="reel-up mt-[2.5cqw]" style={at(20)}>
            <FileName {...common} script={13.5} other={9} />
          </div>
          {link === null ? (
            <div className="reel-up mt-[4cqw]" style={at(20.4)}>
              <p className="text-balance font-serif text-[5.4cqw] italic leading-snug">{[titleCase(dateLabel(f.date)), timeRange(f), f.venue].filter(Boolean).join(' · ')}</p>
              <Ornament kind={template.look.ornament} className="my-[5cqw]" />
              <Credit className="text-[3cqw] text-muted-foreground" />
            </div>
          ) : (
            <div className="reel-up mt-[3.5cqw] flex flex-col items-center" style={at(20.4)}>
              <LinkMark className="w-[42cqw] p-[2cqw] shadow-none ring-1 ring-foil/50" />
              <p className="mt-[3cqw] whitespace-nowrap text-[3.7cqw] font-semibold">{link ? shortLink(link) : 'starlitinvites.com/your-link'}</p>
              <Editable field="rsvpBy" label="the RSVP deadline" {...edit} className="mt-[1cqw]">
                <span className="block whitespace-nowrap font-serif text-[4.2cqw] italic">kindly reply by {titleCase(dateLabel(f.rsvpBy)).split(' · ')[1]}</span>
              </Editable>
            </div>
          )}
        </Sheet>
      </Scene>

      <Opening {...common} />
    </>
  )
}

/** Dates are lowercase on our site, but a file for lola says "14 February". */
const titleCase = (s: string) => s.replace(/(^|\s)[a-z]/g, (c) => c.toUpperCase())

/**
 * The reel on a page: plays in a loop, holds still on the scene of the field being edited, and steps
 * through its scenes without movement when the visitor asked for less motion.
 */
export function ReelFace({ template, draft, className, playing = true, ...edit }: FaceProps & { className?: string; /** false: hold on the names, like a video that hasn't started */ playing?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const [run, setRun] = useState(0)
  const { activeField } = edit
  const hold = !playing ? moments[0] : activeField ? momentOf[activeField as EditTarget] : undefined

  useEffect(() => {
    if (!ref.current) return
    if (hold !== undefined) {
      scrub(ref.current, hold)
      return () => setRun((r) => r + 1)
    }
    const next = setTimeout(() => setRun((r) => r + 1), reduced ? 4000 : reelSeconds * 1000)
    if (reduced) scrub(ref.current, moments[run % moments.length])
    return () => clearTimeout(next)
  }, [hold, reduced, run])

  return (
    <div ref={ref} className={cn('@container relative aspect-[9/16] overflow-hidden bg-[var(--reel-shade)] text-ink', className)} style={reelShade(template, draft)}>
      <Film key={run} template={template} draft={draft} {...edit} />
      <Watermark />
    </div>
  )
}

/** For files/: the same film, moved to an exact second from outside. */
export function ReelFrame({ template, draft }: FaceProps) {
  return (
    <div className="@container relative size-full overflow-hidden bg-[var(--reel-shade)] text-ink" style={reelShade(template, draft)}>
      <Film template={template} draft={draft} />
    </div>
  )
}

/** Artwork that is light all over. Dark words on its own paper look right there; on night skies and photos, light words on the design's dark. */
const lightArt = new Set(['sampaguita', 'monogram', 'banderitas', 'rings', 'roses', 'pina', 'balloons', 'nursery', 'sunset'])

function reelShade(template: FaceProps['template'], draft: FaceProps['draft']) {
  const { theme } = paletteOf(template, draft)
  const hero = draft.photos.hero
  const light = !hero?.src && lightArt.has(hero?.art ?? template.cover)
  return {
    '--reel-shade': light ? theme.paper : `color-mix(in oklab, ${theme.ink} 88%, black)`,
    '--reel-words': light ? theme.ink : 'oklch(0.975 0.012 85)',
    '--reel-leaf': light ? 'var(--leaf)' : 'oklch(0.76 0.12 155)',
    '--reel-red': light ? theme.primary : 'oklch(0.72 0.15 35)',
    '--reel-kicker': light ? 'var(--primary)' : 'color-mix(in oklab, var(--foil) 70%, white)',
  } as React.CSSProperties
}
