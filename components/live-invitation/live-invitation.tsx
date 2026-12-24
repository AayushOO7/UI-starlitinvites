'use client'

import { NameText } from '@/components/look'
import { useCallback, useEffect, useState } from 'react'
import Image from 'next/image'
import { MapPin, RotateCcw, Volume2, VolumeX } from 'lucide-react'
import { Ornament } from '@/components/look'
import type { InvitationConfig, InvitationState, SectionType } from '@/lib/invitations'
import { mapsUrls, stateFromDates, themeStyle, visibleSections } from '@/lib/invitations'
import { cn } from '@/lib/utils'
import { FooterCredit, PasswordGate, PreviewRibbon, StateSwitcher } from './chrome'
import { Eyebrow, serifDisplay, useReducedMotion } from './motion'
import { Opener } from './opener'
import { DoorsOpener, LetterOpener } from './openers'
import { Particles } from './particles'
import { Rsvp } from './rsvp'
import { ScratchReveal } from './scratch-reveal'
import {
  Closing,
  Countdown,
  DebutLists,
  DressCode,
  Entourage,
  Faq,
  Gallery,
  Gifts,
  Notes,
  Hero,
  Message,
  SaveTheDate,
  Schedule,
  Venue,
} from './sections'
import { useMusic } from './use-music'

// The guest-facing Live Invitation (B2). Everything comes from one config object: the template's
// colours, opener (envelope | letter | doors), reveal, sections in config order, particles, music.
// Mobile first; on desktop it sits in a ~430 px column on a blurred backdrop with a details card.
//
// Flow: [password gate] → opener (tap starts music) → page. The dev switcher (not in production)
// and ?preview=1 change the page state.

type Phase = 'gate' | 'opener' | 'page'

const unlockKey = (slug: string) => `starlit:unlocked:${slug}`

// Plain sections (paper background) get a ✦ divider between them.
const plain: SectionType[] = ['reveal', 'countdown', 'calendar', 'gallery', 'debutLists', 'entourage', 'venue', 'notes', 'gifts', 'faq', 'rsvp']

export function LiveInvitation({
  config,
  forceState,
  sample,
}: {
  config: InvitationConfig
  /** e.g. 'preview' from the editor */
  forceState?: InvitationState
  /** Our own example in the quick look: opens by itself without sound, no ribbon, links leave the frame. */
  sample?: boolean
}) {
  const reduced = useReducedMotion()
  const [state, setState] = useState<InvitationState>(forceState ?? 'live')
  const [phase, setPhase] = useState<Phase>(config.password.enabled ? 'gate' : 'opener')
  const [started, setStarted] = useState(false)
  const [run, setRun] = useState(0) // bumps to replay the opener and reset the RSVP
  const [replied, setReplied] = useState(false)
  const [rsvpInView, setRsvpInView] = useState(false)
  const music = useMusic(config.web.music)

  // State from the dates or ?preview=1, and a remembered password (client only).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (forceState) setState(forceState)
    else setState(params.get('preview') === '1' ? 'preview' : stateFromDates(config, new Date()))
    if (config.password.enabled) {
      try {
        if (localStorage.getItem(unlockKey(config.slug)) === '1') setPhase('opener')
      } catch {}
    }
  }, [config, forceState])

  // Once they have replied, stop asking.
  useEffect(() => {
    const on = (e: Event) => setReplied((e as CustomEvent<boolean>).detail)
    window.addEventListener('starlit:replied', on)
    return () => window.removeEventListener('starlit:replied', on)
  }, [])

  // Hide the sticky reply button while the RSVP section is on screen.
  useEffect(() => {
    if (phase !== 'page') return
    const el = document.getElementById('rsvp')
    if (!el) return
    const io = new IntersectionObserver(([e]) => setRsvpInView(e.isIntersecting), { threshold: 0.15 })
    io.observe(el)
    return () => io.disconnect()
  }, [phase, run, state])

  const changeState = (next: InvitationState) => {
    setState(next)
    if (next === 'password') {
      try {
        localStorage.removeItem(unlockKey(config.slug))
      } catch {}
      setPhase('gate')
    } else if (phase === 'gate') {
      setPhase('opener')
    }
  }

  /** Dev: replay everything and clear the saved RSVP. */
  const replay = () => {
    try {
      localStorage.removeItem(`starlit:rsvp:${config.slug}`)
    } catch {}
    setRun((r) => r + 1)
    setPhase(state === 'password' || config.password.enabled ? 'gate' : 'opener')
    window.scrollTo(0, 0)
  }

  /** Guests: watch the opening again. */
  const replayOpening = () => {
    window.scrollTo(0, 0)
    setRun((r) => r + 1)
    setPhase('opener')
  }

  const unlock = () => {
    try {
      localStorage.setItem(unlockKey(config.slug), '1')
    } catch {}
    setPhase('opener')
  }

  // Browsers refuse sound without a tap, so a sample that opens by itself waits for the speaker button.
  const silent = Boolean(sample) && run === 0
  const startOpening = useCallback(() => {
    setStarted(true)
    if (!silent) music.start()
  }, [music, silent])
  const finishOpening = useCallback(() => {
    setStarted(true)
    setPhase('page')
  }, [])

  const afterEvent = state === 'afterEvent'
  const rsvpMode = state === 'preview' ? 'preview' : state === 'rsvpClosed' || afterEvent ? 'closed' : 'open'
  const onPage = phase === 'page'
  // Behind a sealed envelope nothing can be reached by keyboard or read aloud (no spoilers).
  const sealed = phase === 'opener'
  const vars = themeStyle(config.theme)

  if (phase === 'gate') {
    return (
      <div style={vars}>
        <PasswordGate config={config} onUnlock={unlock} />
        <StateSwitcher state={state} onChange={changeState} onReplay={replay} />
      </div>
    )
  }

  const section = (type: SectionType) => {
    switch (type) {
      case 'reveal':
        return config.web.reveal === 'scratch' ? (
          <ScratchReveal key={`reveal-${run}`} config={config} reduced={reduced} />
        ) : null
      case 'hero':
        return <Hero config={config} loaded={started} play={onPage} afterEvent={afterEvent} dateSecret={dateSecret} />
      case 'countdown':
        return <Countdown config={config} />
      case 'calendar':
        return <SaveTheDate config={config} />
      case 'message':
        return <Message config={config} afterEvent={afterEvent} />
      case 'gallery':
        return <Gallery config={config} />
      case 'debutLists':
        return <DebutLists config={config} />
      case 'entourage':
        return <Entourage config={config} />
      case 'schedule':
        return <Schedule config={config} />
      case 'venue':
        return <Venue config={config} />
      case 'dressCode':
        return <DressCode config={config} />
      case 'notes':
        return <Notes config={config} />
      case 'gifts':
        return <Gifts config={config} />
      case 'faq':
        return <Faq config={config} />
      case 'rsvp':
        return <Rsvp key={`rsvp-${run}`} config={config} mode={rsvpMode} sample={sample} />
      case 'closing':
        return <Closing config={config} afterEvent={afterEvent} />
    }
  }

  const sections = visibleSections(config, state)
  // When the scratch reveal is on the page, the hero keeps the date a secret (no repeating it).
  const dateSecret = !afterEvent && config.web.reveal === 'scratch' && sections.some((s) => s.type === 'reveal')
  const openerProps = { config, reduced, afterEvent, dateSecret, auto: silent, onStart: startOpening, onDone: finishOpening }

  return (
    <div className="relative min-h-dvh text-ink" style={vars}>
      {/* desktop backdrop: the hero photo, tiny and blurred, under a paper wash */}
      <div aria-hidden="true" className="fixed inset-0 -z-10 hidden overflow-hidden bg-paper lg:block">
        {config.photos.backdrop && (<Image src={config.photos.backdrop} alt="" fill sizes="100vw" className="scale-110 object-cover opacity-50 blur-xl" />)}
        <div className="absolute inset-0 bg-paper/55" />
      </div>

      <div inert={sealed} className="lg:grid lg:grid-cols-[1fr_430px_1fr] lg:gap-12">
        <div className="hidden lg:block" />
        <main className="relative mx-auto min-h-dvh w-full max-w-[430px] bg-paper lg:shadow-[0_0_60px_-10px_oklch(0.23_0.028_20/0.35)]">
          <span id="top-of-invite" className="absolute top-0" />
          {/* slim top bar: monogram, replay, mute */}
          <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-foil/25 bg-paper/85 px-4 backdrop-blur-md">
            <a href="#top-of-invite" className="inline-flex min-h-11 min-w-11 items-center font-script text-3xl leading-none text-ink" aria-label="Back to the top">
              {config.celebrant.initial}
            </a>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={replayOpening}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-[0.8125rem] font-semibold text-muted-foreground hover:text-ink"
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                replay opening
              </button>
              {music.enabled && (
                <button
                  type="button"
                  onClick={music.toggle}
                  aria-pressed={music.playing}
                  className="inline-flex size-11 items-center justify-center rounded-full border border-foil/40 text-ink transition-transform active:scale-95"
                >
                  {music.playing ? <Volume2 className="size-[1.1rem]" aria-hidden="true" /> : <VolumeX className="size-[1.1rem]" aria-hidden="true" />}
                  <span className="sr-only">{music.playing ? 'Mute the music' : 'Play the music'}</span>
                </button>
              )}
            </div>
          </div>

          <div className="overflow-x-clip">
            {sections.map((s, i) => {
              const prev = sections[i - 1]
              const divide = prev && plain.includes(prev.type) && plain.includes(s.type)
              return (
                <div key={`${s.type}-${i}`}>
                  {divide && <Ornament kind={config.web.look?.ornament} className="pt-2" />}
                  {section(s.type)}
                </div>
              )
            })}
            <FooterCredit config={config} framed={sample} />
          </div>
        </main>
        <aside className="hidden lg:block">
          <DetailsCard config={config} afterEvent={afterEvent} rsvpMode={rsvpMode} dateSecret={dateSecret} />
        </aside>
      </div>

      {/* the column's fixed layer: particles, preview ribbon, sticky reply button */}
      <div inert={sealed} className="pointer-events-none fixed inset-y-0 left-1/2 z-40 w-full max-w-[430px] -translate-x-1/2">
        {onPage && <Particles style={config.web.particles} />}
        {state === 'preview' && !sample && <PreviewRibbon />}
        {onPage && rsvpMode === 'open' && !replied && (
          <a
            href="#rsvp"
            tabIndex={rsvpInView ? -1 : 0}
            className={cn(
              'pointer-events-auto absolute inset-x-6 bottom-[max(1rem,env(safe-area-inset-bottom))] inline-flex min-h-13 items-center justify-center rounded-full bg-[linear-gradient(100deg,oklch(0.8_0.085_84),var(--foil)_45%,oklch(0.62_0.1_68))] px-6 text-sm font-semibold tracking-wide text-[oklch(0.25_0.04_60)] shadow-[0_10px_24px_-10px_oklch(0.23_0.028_20/0.6)] transition-[opacity,transform] duration-300',
              rsvpInView && 'pointer-events-none translate-y-4 opacity-0',
            )}
          >
            reply to the invitation
          </a>
        )}
      </div>

      {phase === 'opener' &&
        (config.web.opener === 'letter' ? (
          <LetterOpener key={`opener-${run}`} {...openerProps} />
        ) : config.web.opener === 'doors' ? (
          <DoorsOpener key={`opener-${run}`} {...openerProps} />
        ) : (
          <Opener key={`opener-${run}`} {...openerProps} />
        ))}

      {!sample && <StateSwitcher state={state} onChange={changeState} onReplay={replay} />}
    </div>
  )
}

/** Desktop only: the essentials beside the phone column. */
function DetailsCard({
  config,
  afterEvent,
  rsvpMode,
  dateSecret,
}: {
  config: InvitationConfig
  afterEvent: boolean
  rsvpMode: 'open' | 'closed' | 'preview'
  /** Keep the date hidden until the guest scratches the heart (no spoilers). */
  dateSecret: boolean
}) {
  const [revealed, setRevealed] = useState(false)
  useEffect(() => {
    const on = () => setRevealed(true)
    window.addEventListener('starlit:date-revealed', on)
    return () => window.removeEventListener('starlit:date-revealed', on)
  }, [])
  const hideDate = dateSecret && !revealed
  const rsvpOpen = rsvpMode === 'open'
  const { celebrant, event, rsvp } = config
  return (
    <div className="sticky top-10 mt-10 w-80 rounded-[1.75rem] border border-ink/10 bg-card/90 p-7 shadow-[0_20px_40px_-20px_oklch(0.23_0.028_20/0.4)] backdrop-blur-sm">
      <Eyebrow>{afterEvent ? 'thank you for coming' : 'you’re invited'}</Eyebrow>
      <p className="mt-3 text-balance text-5xl leading-[0.95]"><NameText name={celebrant.title} style={config.web.look?.name} /></p>
      <dl className="mt-6 flex flex-col gap-4 text-sm">
        <div>
          <dt className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">when</dt>
          <dd className="mt-1">
            {hideDate ? <span className="italic text-muted-foreground">scratch the heart to see ✦</span> : event.dateLabel}
            <br />
            {event.timeLabel} {event.endLabel ? `– ${event.endLabel}` : 'onwards'}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">where</dt>
          <dd className="mt-1">
            <span className="font-serif text-lg italic" style={serifDisplay}>
              {event.venue.name}
            </span>
            {event.venue.address && event.venue.address !== event.venue.name && (
              <>
                <br />
                <span className="text-muted-foreground">{event.venue.address}</span>
              </>
            )}
            {event.second && (
              <span className="mt-2 block">
                then {event.second.label}, {event.second.timeLabel}
                <span className="block font-serif text-lg italic" style={serifDisplay}>
                  {event.second.venue.name}
                </span>
              </span>
            )}
          </dd>
        </div>
        {!afterEvent && (
          <div>
            <dt className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">RSVP</dt>
            <dd className="mt-1">
              {rsvpMode === 'open' ? `by ${rsvp.deadlineLabel}` : rsvpMode === 'preview' ? 'opens once your order is confirmed' : 'closed'}
            </dd>
          </div>
        )}
      </dl>
      {!afterEvent && (
        <div className="mt-6 flex flex-col gap-2">
          {rsvpOpen && (
            <a
              href="#rsvp"
              className="inline-flex min-h-12 items-center justify-center rounded-full bg-primary px-5 font-semibold text-primary-foreground shadow-[0_3px_0_0_var(--ink)] transition-transform hover:-translate-y-0.5"
            >
              RSVP now
            </a>
          )}
          <a
            href={mapsUrls(event.venue).google}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border-2 border-ink px-5 font-semibold transition-colors hover:bg-ink hover:text-paper"
          >
            <MapPin className="size-4" aria-hidden="true" />
            open in Google Maps
          </a>
        </div>
      )}
    </div>
  )
}
