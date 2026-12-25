'use client'

import { ShapedPhoto } from '@/components/editor/photo-frame'
import { Art } from '@/components/art'
import { Ornament } from '@/components/look'
import { dateLabel, hostNames, initialsOf, secondStop, timeRange } from '@/lib/templates'
import { cn } from '@/lib/utils'
import { Editable, FileName, Hosts, LinkMark, useFileMode, Watermark, type FaceProps } from './shared'

/** The design's main picture, filling its parent: the customer's photo (with their zoom and position) or our artwork. */
export function Backdrop({ template, draft, className }: FaceProps & { className?: string }) {
  const hero = draft.photos.hero
  return (
    <div className={cn('absolute inset-0 overflow-hidden', className)}>
      {hero?.src ? (
        // eslint-disable-next-line @next/next/no-img-element -- device photos are data URLs
        <img src={hero.src} alt="" className="absolute inset-0 size-full object-cover" style={{ transform: `scale(${hero.zoom}) translate(${hero.x}%, ${hero.y}%)` }} />
      ) : (
        <Art kind={hero?.art ?? template.cover} initial={initialsOf(draft.fields.name)} />
      )}
    </div>
  )
}

/** Many words (two places, two sets of parents, long names): everything gets a little smaller so it fits calmly. */
function fullness(template: FaceProps['template'], draft: FaceProps['draft']) {
  const second = secondStop(template, draft)
  const long = [draft.fields.name.length > 16, draft.fields.venue.length > 34, (second?.venue.length ?? 0) > 34].filter(Boolean).length
  // a name this long needs the space on its own: it would take three lines at full size
  return Math.max(draft.fields.name.length > 21 ? 3 : 0, (second ? 2 : 0) + hostNames(draft).length + long)
}

/** Smaller lettering for a card with a lot on it. */
const isFull = (template: FaceProps['template'], draft: FaceProps['draft']) => fullness(template, draft) >= 3

/**
 * The image, for the feed (4:5) and for stories (9:16): the design's picture edge to edge, with the
 * invitation card in front, like the cover in our gallery. The card grows with the words. Stories
 * keep the top and bottom clear, where Instagram and Facebook put their buttons.
 */
export function ImageFace({ template, draft, story, className, ...edit }: FaceProps & { story?: boolean; className?: string }) {
  const f = draft.fields
  const second = secondStop(template, draft)
  const hosts = hostNames(draft)
  const full = isFull(template, draft)
  const common = { template, draft, ...edit }
  return (
    <div className={cn('@container relative overflow-hidden bg-paper text-center text-ink', story ? 'aspect-[9/16]' : 'aspect-[4/5]', className)}>
      <Editable field="photos" label="the main photo" {...edit} className="absolute inset-0 block size-full rounded-none px-0">
        <Backdrop {...common} />
      </Editable>
      <div className={cn('absolute inset-x-[8.5%] rounded-[2.4cqw] bg-card shadow-[0_18px_40px_-18px_rgba(0,0,0,0.6)]', story ? 'bottom-[15%]' : 'bottom-[5.5%]')}>
        <span className="pointer-events-none absolute inset-[1.6cqw] rounded-[1.4cqw] border border-foil/70" />
        <div className={cn('relative flex flex-col items-center px-[5cqw]', full ? 'py-[5cqw]' : 'py-[6.5cqw]')}>
          <p className="text-[2.5cqw] font-semibold uppercase leading-tight tracking-[0.26em] text-primary">{template.occasion === 'wedding' && hosts.length ? 'you’re invited' : template.wording.kicker}</p>
          <Editable field="name" label="the name" {...edit} className="mt-[1.4cqw]">
            <FileName {...common} script={full ? 11 : 13.5} other={full ? 7.5 : 9} />
          </Editable>
          <Editable field="line" label="the line" {...edit}>
            <span className="block text-balance font-serif text-[4.2cqw] leading-tight">{f.line}</span>
          </Editable>
          <Hosts {...common} className="mt-[1.2cqw] text-[2.6cqw] leading-tight" nameClass="text-[3.2cqw] leading-tight" />
          <span className={cn('h-px w-[16%] bg-foil/80', full ? 'my-[1.8cqw]' : 'my-[2.6cqw]')} />
          <Editable field="date" label="the date" {...edit}>
            <span className="block text-balance text-[2.9cqw] font-semibold uppercase leading-tight tracking-[0.16em]">{dateLabel(f.date)}</span>
          </Editable>
          <Editable field="venue" label="the venue" {...edit} className="mt-[0.6cqw]">
            <span className="block text-balance font-serif text-[3.8cqw] italic leading-tight">{[timeRange(f), f.venue].filter(Boolean).join(' · ')}</span>
          </Editable>
          {second && (
            <Editable field="secondVenue" label="the second place" {...edit} className="mt-[1.2cqw]">
              <span className="block text-[2.6cqw] text-muted-foreground">then {second.label}</span>
              <span className="block text-balance font-serif text-[3.8cqw] italic leading-tight">{[second.time, second.venue].filter(Boolean).join(' · ')}</span>
            </Editable>
          )}
        </div>
      </div>
      <LinkMark
        className={cn('absolute right-[4%] w-[15.5%]', story ? 'top-[14.5%]' : 'top-[3.2%]')}
        creditClass={cn('absolute left-1/2 -translate-x-1/2 rounded-full bg-card/90 px-[2cqw] py-[0.6cqw]', story ? 'bottom-[11%]' : 'bottom-[1.2%]')}
      />
      <Watermark />
    </div>
  )
}

/** The 5×7 print. With `bleed` (the real PDF) it sits on a page with extra paper and cutting marks. */
export function PrintFace({ template, draft, className, ...edit }: FaceProps & { className?: string }) {
  const { bleed, link } = useFileMode()
  const f = draft.fields
  const second = secondStop(template, draft)
  const hosts = hostNames(draft)
  const full = isFull(template, draft)
  const packed = fullness(template, draft) >= 6 // every line in use and long: the photo makes room
  const common = { template, draft, ...edit }
  const trim = (
    <div className={cn('@container relative aspect-[5/7] bg-card text-center text-ink', bleed ? 'w-full' : className)}>
      <span className="pointer-events-none absolute inset-[5cqw] border border-foil/80" />
      <span className="pointer-events-none absolute inset-[6.2cqw] border border-foil/40" />
      <div className="absolute inset-[7cqw] flex flex-col items-center justify-center px-[5cqw]">
        <Editable field="photos" label="the main photo" {...edit} className={cn('px-0', packed ? 'w-[14%]' : full ? 'w-[21%]' : 'w-[33%]')}>
          <ShapedPhoto shape="arch" photo={draft.photos.hero} initial={initialsOf(f.name)} className="w-full" />
        </Editable>
        <p className={cn('text-[2.4cqw] font-semibold uppercase leading-tight tracking-[0.28em] text-primary', full ? 'mt-[2.5cqw]' : 'mt-[4cqw]')}>
          {template.occasion === 'wedding' && hosts.length ? 'you’re invited' : template.wording.kicker}
        </p>
        <Editable field="name" label="the name" {...edit} className="mt-[1.8cqw]">
          <FileName {...common} script={packed ? 9 : full ? 11 : 13.5} other={packed ? 8 : 9} />
        </Editable>
        <Editable field="line" label="the line" {...edit}>
          <span className="block text-balance font-serif text-[4.4cqw] leading-tight">{f.line}</span>
        </Editable>
        <Hosts {...common} className={cn('text-[2.6cqw] leading-tight', full ? 'mt-[1.4cqw]' : 'mt-[2.2cqw]')} nameClass="text-[3.6cqw] leading-tight" />
        <Ornament kind={template.look.ornament} className={full ? 'my-[1.6cqw]' : 'my-[3cqw]'} />
        <Editable field="date" label="the date" {...edit}>
          <span className="block text-balance text-[2.8cqw] font-semibold uppercase leading-tight tracking-[0.18em]">{dateLabel(f.date)}</span>
        </Editable>
        <Editable field="time" label="the time and venue" {...edit} className="mt-[0.8cqw]">
          <span className="block text-balance font-serif text-[3.8cqw] italic leading-tight">{[timeRange(f), f.venue].filter(Boolean).join(' · ')}</span>
        </Editable>
        {second && (
          <Editable field="secondVenue" label="the second place" {...edit} className="mt-[1.2cqw]">
            <span className="block text-[2.6cqw] text-muted-foreground">then {second.label}</span>
            <span className="block text-balance font-serif text-[3.8cqw] italic leading-tight">{[second.time, second.venue].filter(Boolean).join(' · ')}</span>
          </Editable>
        )}
        {link === null ? (
          <LinkMark creditClass="mt-[4cqw] text-muted-foreground" />
        ) : (
          <>
            <LinkMark className={cn('p-[0.8cqw] shadow-none', packed ? 'mt-[1.4cqw] w-[16cqw]' : full ? 'mt-[2cqw] w-[17cqw]' : 'mt-[4cqw] w-[18cqw]')} />
            <p className="mt-[0.8cqw] text-[2.1cqw] leading-tight text-muted-foreground">scan for the map{draft.schedule.some((x) => x.title.trim()) ? ', the program' : ''} and to RSVP</p>
          </>
        )}
      </div>
      <Watermark />
    </div>
  )
  if (!bleed) return trim
  // A 6 × 8 in page: the 5 × 7 card in the middle, its paper colour running 1/8 in past the cut
  // (so no white line shows if the knife slips), and cutting marks outside that.
  return (
    <div className="relative h-[8in] w-[6in] bg-white">
      <div className="absolute inset-[0.375in] bg-card" />
      <div className="absolute inset-[0.5in]">{trim}</div>
      {(['left', 'right'] as const).map((x) =>
        (['top', 'bottom'] as const).map((y) => (
          <span key={x + y}>
            <span className="absolute h-px w-[0.2in] bg-black" style={{ [x]: '0.1in', [y]: '0.5in' }} />
            <span className="absolute h-[0.2in] w-px bg-black" style={{ [y]: '0.1in', [x]: '0.5in' }} />
          </span>
        )),
      )}
    </div>
  )
}
