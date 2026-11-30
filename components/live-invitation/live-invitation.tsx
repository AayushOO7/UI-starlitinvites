'use client'

import { useCallback, useEffect, useState } from 'react'
import Image from 'next/image'
import { MapPin, Volume2, VolumeX } from 'lucide-react'
import type { InvitationConfig, InvitationState, SectionType } from '@/lib/invitations'
import { mapsUrls, stateFromDates, visibleSections } from '@/lib/invitations'
import { cn } from '@/lib/utils'
import { FooterCredit, PasswordGate, PreviewRibbon, StateSwitcher } from './chrome'
import { Eyebrow, serifDisplay, useReducedMotion } from './motion'
import { Opener } from './opener'
import { Particles } from './particles'
import { Rsvp } from './rsvp'
import { ScratchReveal } from './scratch-reveal'
import { Closing, Countdown, DebutLists, DressCode, Faq, Gallery, Gifts, Hero, Message, Schedule, Venue } from './sections'
import { useMusic } from './use-music'

// The guest-facing Live Invitation (B2). Everything comes from one config object:
// opener → reveal → sections in config order, particles and music. Mobile is the priority; on
// desktop it sits in a ~430 px column on a blurred backdrop with a details card beside it.
//
// Flow: [password gate] → opener (tap starts music) → page. The dev switcher (not in production)
// and ?preview=1 change the page state.

type Phase = 'gate' | 'opener' | 'page'

const unlockKey = (slug: string) => `starlit:unlocked:${slug}`

export function LiveInvitation({ config }: { config: InvitationConfig }) {
  const reduced = useReducedMotion()
  const [state, setState] = useState<InvitationState>('live')
  const [phase, setPhase] = useState<Phase>(config.password.enabled ? 'gate' : 'opener')
  const [started, setStarted] = useState(false)
  const [run, setRun] = useState(0) // bumps to replay the opener and reset the RSVP
  const music = useMusic(config.web.music)

  // State from the dates or ?preview=1, and a remembered password (client only).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    setState(params.get('preview') === '1' ? 'preview' : stateFromDates(config, new Date()))
    if (config.password.enabled) {
      try {
        if (localStorage.getItem(unlockKey(config.slug)) === '1') setPhase('opener')
      } catch {}
    }
  }, [config])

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

  const replay = () => {
    try {
      localStorage.removeItem(`starlit:rsvp:${config.slug}`)
    } catch {}
    setRun((r) => r + 1)
    setPhase(state === 'password' || config.password.enabled ? 'gate' : 'opener')
    window.scrollTo(0, 0)
  }

  const unlock = () => {
    try {
      localStorage.setItem(unlockKey(config.slug), '1')
    } catch {}
    setPhase('opener')
  }

  const startOpening = useCallback(() => {
    setStarted(true)
    music.start()
  }, [music])
  const finishOpening = useCallback(() => {
    setStarted(true)
    setPhase('page')
  }, [])

  const afterEvent = state === 'afterEvent'
  const rsvpMode = state === 'preview' ? 'preview' : state === 'rsvpClosed' || afterEvent ? 'closed' : 'open'
  const onPage = phase === 'page'

  if (phase === 'gate') {
    return (
      <>
        <PasswordGate config={config} onUnlock={unlock} />
        <StateSwitcher state={state} onChange={changeState} onReplay={replay} />
      </>
    )
  }

  const section = (type: SectionType) => {
    switch (type) {
      case 'reveal':
        return config.web.reveal === 'scratch' ? (
          <ScratchReveal
            key={`reveal-${run}`}
            name={config.celebrant.name}
            line={afterEvent ? config.celebrant.pastLine : config.celebrant.line}
            reduced={reduced}
          />
        ) : null
      case 'hero':
        return <Hero key="hero" config={config} loaded={started} play={onPage} afterEvent={afterEvent} />
      case 'countdown':
        return <Countdown key="countdown" config={config} />
      case 'message':
        return <Message key="message" config={config} afterEvent={afterEvent} />
      case 'gallery':
        return <Gallery key="gallery" config={config} />
      case 'debutLists':
        return <DebutLists key="lists" config={config} />
      case 'schedule':
        return <Schedule key="schedule" config={config} />
      case 'venue':
        return <Venue key="venue" config={config} />
      case 'dressCode':
        return <DressCode key="dress" config={config} />
      case 'gifts':
        return <Gifts key="gifts" config={config} />
      case 'faq':
        return <Faq key="faq" config={config} />
      case 'rsvp':
        return <Rsvp key={`rsvp-${run}`} config={config} mode={rsvpMode} />
      case 'closing':
        return <Closing key="closing" config={config} afterEvent={afterEvent} />
    }
  }

  return (
    <div className="relative min-h-dvh">
      {/* desktop backdrop: the hero photo, tiny and blurred, under a paper wash */}
      <div aria-hidden="true" className="fixed inset-0 -z-10 hidden overflow-hidden lg:block">
        <Image src={config.photos.backdrop} alt="" fill sizes="100vw" className="scale-110 object-cover opacity-50 blur-xl" />
        <div className="absolute inset-0 bg-paper/55" />
      </div>

      <div className="lg:grid lg:grid-cols-[1fr_430px_1fr] lg:gap-12">
        <div className="hidden lg:block" />
        <main
          className={cn(
            'relative mx-auto min-h-dvh w-full max-w-[430px] overflow-x-clip bg-paper lg:shadow-[0_0_60px_-10px_oklch(0.23_0.028_20/0.35)]',
          )}
        >
          {visibleSections(config, state).map((s) => section(s.type))}
          <FooterCredit config={config} />
        </main>
        <aside className="hidden lg:block">
          <DetailsCard config={config} afterEvent={afterEvent} rsvpOpen={rsvpMode === 'open'} />
        </aside>
      </div>

      {/* the column's fixed layer: particles, preview ribbon, mute button */}
      <div className="pointer-events-none fixed inset-y-0 left-1/2 z-40 w-full max-w-[430px] -translate-x-1/2">
        {onPage && <Particles style={config.web.particles} />}
        {state === 'preview' && <PreviewRibbon />}
        {onPage && music.enabled && (
          <button
            type="button"
            onClick={music.toggle}
            aria-pressed={music.playing}
            className="pointer-events-auto absolute bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 inline-flex size-12 items-center justify-center rounded-full bg-ink/85 text-paper shadow-lg backdrop-blur-sm transition-transform active:scale-95"
          >
            {music.playing ? <Volume2 className="size-5" aria-hidden="true" /> : <VolumeX className="size-5" aria-hidden="true" />}
            <span className="sr-only">{music.playing ? 'Mute the music' : 'Play the music'}</span>
          </button>
        )}
      </div>

      {phase === 'opener' && (
        <Opener
          key={`opener-${run}`}
          config={config}
          reduced={reduced}
          afterEvent={afterEvent}
          onStart={startOpening}
          onDone={finishOpening}
        />
      )}

      <StateSwitcher state={state} onChange={changeState} onReplay={replay} />
    </div>
  )
}

/** Desktop only: the essentials beside the phone column. */
function DetailsCard({ config, afterEvent, rsvpOpen }: { config: InvitationConfig; afterEvent: boolean; rsvpOpen: boolean }) {
  const { celebrant, event, rsvp } = config
  return (
    <div className="sticky top-10 mt-10 w-80 rounded-[1.75rem] border border-ink/10 bg-card/90 p-7 shadow-[0_20px_40px_-20px_oklch(0.23_0.028_20/0.4)] backdrop-blur-sm">
      <Eyebrow>{afterEvent ? 'thank you for coming' : 'you’re invited'}</Eyebrow>
      <p className="mt-3 font-serif text-4xl italic leading-none" style={serifDisplay}>
        {celebrant.title}
      </p>
      <dl className="mt-6 flex flex-col gap-4 text-sm">
        <div>
          <dt className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">when</dt>
          <dd className="mt-1">
            {event.dateLabel}
            <br />
            {event.timeLabel} onwards
          </dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">where</dt>
          <dd className="mt-1">
            <span className="font-serif text-lg italic">{event.venue.name}</span>
            <br />
            <span className="text-muted-foreground">{event.venue.address}</span>
          </dd>
        </div>
        {!afterEvent && (
          <div>
            <dt className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">RSVP</dt>
            <dd className="mt-1">{rsvpOpen ? `by ${rsvp.deadlineLabel}` : 'closed'}</dd>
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
            href={mapsUrls(config).google}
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
