'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { ArrowRight, CalendarPlus, Check, Heart, Lock, Minus, PartyPopper, Plus, Sparkles } from 'lucide-react'
import type { InvitationConfig } from '@/lib/invitations'
import { downloadIcs, googleCalendarUrl, occasionWords } from '@/lib/invitations'
import { cn } from '@/lib/utils'
import { ConfettiBurst, Eyebrow, Rise, serifDisplay } from './motion'

// RSVP (B2 §12, FR-54–56), redesigned 2026-12-01 (founder): the guest's NAME comes first (so the
// family always knows who replied), then three joyful reply cards that react when tapped
// (confetti · sparkles · floating hearts), then party size, an optional note with one-tap
// suggestions, and consent. Kept on this device so the reply can be changed (FR-55). Mock only.

type Reply = 'yes' | 'maybe' | 'no'
/** `party` is everyone, kids included. */
type Saved = { reply: Reply; name: string; party: number; kids?: number; message: string }

const replies: { value: Reply; label: string; sub: string; icon: typeof PartyPopper }[] = [
  { value: 'yes', label: 'count me in!', sub: 'I’ll be there with bells on', icon: PartyPopper },
  { value: 'maybe', label: 'I’ll try my best', sub: 'pencilled in, fingers crossed', icon: Sparkles },
  { value: 'no', label: 'sending love', sub: 'can’t make it, but I’m cheering', icon: Heart },
]

const thanks: Record<Reply, { title: React.ReactNode; body: string }> = {
  yes: { title: <>salamat! <em className="text-foil">see you there.</em></>, body: 'Your seat is saved. Add it to your calendar so you don’t miss it.' },
  maybe: { title: <>salamat! <em className="text-foil">hope you can come.</em></>, body: 'We’ve noted you as a maybe. You can change your reply anytime before the deadline.' },
  no: { title: <>salamat for <em className="text-foil">the love.</em></>, body: 'We’ll miss you. Thank you for letting us know.' },
}

const suggestions: Record<InvitationConfig['occasion'], string[]> = {
  debut: ['happy 18th!', 'can’t wait to dance!', 'so proud of you'],
  wedding: ['congratulations!', 'can’t wait!', 'best wishes to you both'],
  christening: ['God bless the little one!', 'can’t wait!', 'congratulations!'],
  birthday: ['happy birthday!', 'can’t wait to party!', 'see you there!'],
  parties: ['can’t wait!', 'see you there!', 'count me in for the food!'],
}

/** For guests who can't come: never "can't wait to dance!". */
const loveNotes: Record<InvitationConfig['occasion'], string[]> = {
  debut: ['happy 18th!', 'so proud of you', 'sending a big hug'],
  wedding: ['congratulations!', 'best wishes to you both', 'sending all our love'],
  christening: ['God bless the little one!', 'congratulations!', 'sending a big hug'],
  birthday: ['happy birthday!', 'have the best day!', 'sending a big hug'],
  parties: ['have fun!', 'next time for sure!', 'save me some food!'],
}

const storageKey = (slug: string) => `starlit:rsvp:${slug}`

/** Little hearts / sparkles that float up from a card (transform + opacity only). */
function Floaters({ kind, run }: { kind: Reply; run: number }) {
  if (!run || kind === 'yes') return null
  const Icon = kind === 'no' ? Heart : Sparkles
  return (
    <span key={run} aria-hidden="true" className="pointer-events-none absolute inset-0">
      {[-26, -8, 10, 28, 0].map((dx, i) => (
        <Icon
          key={i}
          className={cn('animate-drift absolute left-1/2 top-1/2 size-4', kind === 'no' ? 'fill-primary text-primary' : 'text-foil')}
          style={{ '--dx': `${dx * 2}px`, '--dy': `${-40 - (i % 3) * 18}px`, animationDelay: `${i * 70}ms` } as React.CSSProperties}
        />
      ))}
    </span>
  )
}

function Stepper({ label, one, value, set, min, max }: { label: string; one: string; value: number; set: (n: number) => void; min: number; max: number }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="font-serif text-lg">{label}</span>
      <div className="flex items-center gap-1 rounded-full border border-ink/20 bg-card p-1">
        <button type="button" onClick={() => set(Math.max(min, value - 1))} disabled={value <= min} className="inline-flex size-11 items-center justify-center rounded-full hover:bg-muted disabled:opacity-30">
          <Minus className="size-4" aria-hidden="true" />
          <span className="sr-only">One {one} fewer</span>
        </button>
        <output key={value} aria-label={label} aria-live="polite" className="animate-pop w-8 text-center font-serif text-2xl tabular-nums">
          {value}
        </output>
        <button type="button" onClick={() => set(Math.min(max, value + 1))} disabled={value >= max} className="inline-flex size-11 items-center justify-center rounded-full hover:bg-muted disabled:opacity-30">
          <Plus className="size-4" aria-hidden="true" />
          <span className="sr-only">One {one} more</span>
        </button>
      </div>
    </div>
  )
}

export function Rsvp({ config, mode, sample }: { config: InvitationConfig; mode: 'open' | 'closed' | 'preview'; sample?: boolean }) {
  const id = useId()
  const [saved, setSaved] = useState<Saved | null>(null)
  const [editing, setEditing] = useState(true)
  const [reply, setReply] = useState<Reply | null>(null)
  const [name, setName] = useState('')
  const [adults, setAdults] = useState(1)
  const [kids, setKids] = useState(0)
  const [message, setMessage] = useState('')
  const [consent, setConsent] = useState(false)
  const [trap, setTrap] = useState('')
  const [errors, setErrors] = useState<string[]>([])
  const [burst, setBurst] = useState(0)
  const [cardBurst, setCardBurst] = useState(0)
  const max = config.rsvp.maxPartySize
  const askKids = !config.rsvp.adultsOnly
  const { hosts } = occasionWords[config.occasion]
  const doneRef = useRef<HTMLDivElement>(null)
  const disabled = mode !== 'open'
  // "Tita Cora Reyes" → "Tita Cora": keep the honorific with the name, the Filipino way.
  const words = name.trim().split(/\s+/)
  const honorific = /^(tita|tito|lola|lolo|ninang|ninong|kuya|ate|manang|manong|mr\.?|mrs\.?|ms\.?|dr\.?|sir|ma'?am)$/i.test(words[0] ?? '')
  const first = honorific && words[1] ? `${words[0]} ${words[1]}` : words[0]
  const nameReady = name.trim().length >= 2

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey(config.slug))
      if (raw) {
        const s = JSON.parse(raw) as Saved
        setSaved(s)
        setEditing(false)
        setReply(s.reply)
        setName(s.name)
        const k = Math.min(s.kids ?? 0, s.party)
        setKids(k)
        setAdults(k ? s.party - k : Math.max(1, s.party)) // a "no" is saved as 0; changing it to a yes starts at 1
        setMessage(s.message)
      }
    } catch {
      // private mode or blocked storage: the form still works, it just isn't remembered
    }
  }, [config.slug])

  const choose = (r: Reply) => {
    if (disabled) return
    if (!nameReady) {
      setErrors(['name'])
      document.getElementById(`${id}-name`)?.focus()
      return
    }
    setReply(r)
    // "Lola Cora & Lolo Ramon" are two people: start the count there (they can still change it)
    if (!reply && !saved && /\S\s*(&|\band\b|\bat\b)\s*\S/i.test(name)) setAdults(Math.min(max - kids, 2))
    setCardBurst((b) => b + 1)
    navigator.vibrate?.(8)
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (disabled) return
    if (trap) return // honeypot: bots fill every field
    const problems: string[] = []
    if (!nameReady) problems.push('name')
    if (!reply) problems.push('reply')
    if (!consent) problems.push('consent')
    setErrors(problems)
    if (problems.length) return
    const s: Saved = { reply: reply!, name: name.trim(), party: reply === 'no' ? 0 : adults + (askKids ? kids : 0), kids: reply === 'no' || !askKids ? 0 : kids, message: message.trim() }
    try {
      localStorage.setItem(storageKey(config.slug), JSON.stringify(s))
    } catch {}
    setSaved(s)
    setEditing(false)
    setBurst((b) => b + 1)
    navigator.vibrate?.(15)
  }

  const showDone = Boolean(saved && !editing && mode !== 'preview')
  useEffect(() => {
    window.dispatchEvent(new CustomEvent('starlit:replied', { detail: showDone }))
  }, [showDone])

  // The form folds away when the reply is sent: bring the thank-you into view, or it looks as if nothing happened.
  useEffect(() => {
    if (!burst) return
    const el = doneRef.current
    el?.focus({ preventScroll: true })
    el?.scrollIntoView({ block: 'center', behavior: 'instant' })
  }, [burst])

  return (
    <section id="rsvp" aria-labelledby={`${id}-title`} className="relative scroll-mt-16 px-6 py-12">
      <Rise className="text-center">
        <Eyebrow className="justify-center">RSVP</Eyebrow>
        <h2 id={`${id}-title`} className="mt-3 font-serif text-4xl leading-[1.02] tracking-tight" style={serifDisplay}>
          save you <em className="text-primary">a seat?</em>
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {mode === 'closed' ? `RSVP closed on ${config.rsvp.deadlineLabel}` : `kindly reply by ${config.rsvp.deadlineLabel}`}
        </p>
      </Rise>

      <div className="relative mt-7">
        <ConfettiBurst burst={burst} className="top-10" />

        {mode === 'closed' && !showDone && (
          <div className="rounded-[1.25rem] border border-ink/15 bg-card p-6 text-center">
            <Lock className="mx-auto size-6 text-primary" aria-hidden="true" />
            <p className="mt-3 font-serif text-2xl leading-tight">RSVP is closed.</p>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              The guest list is final. If you still need to reach {hosts}, please contact {config.rsvp.hostContact} directly.
            </p>
          </div>
        )}

        {showDone && saved && (
          <div ref={doneRef} tabIndex={-1} className="animate-rise rounded-[1.25rem] bg-ink p-6 text-center text-paper outline-none" aria-live="polite">
            <p className="font-serif text-3xl leading-tight" style={serifDisplay}>
              {thanks[saved.reply].title}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-paper/75">{thanks[saved.reply].body}</p>
            <p className="mt-3 text-sm text-paper/60">
              replied as <span className="font-semibold text-paper">{saved.name}</span>
              {saved.reply !== 'no' && ` · party of ${saved.party}${saved.kids ? `, ${saved.kids} ${saved.kids === 1 ? 'kid' : 'kids'}` : ''}`}
            </p>
            {saved.reply !== 'no' && (
              <div className="mt-5 grid grid-cols-2 gap-2">
                <a
                  href={googleCalendarUrl(config)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-full bg-paper px-3 text-sm font-semibold text-ink shadow-[0_3px_0_0_var(--foil)]"
                >
                  <CalendarPlus className="size-4" aria-hidden="true" />
                  Google
                </a>
                <button
                  type="button"
                  onClick={() => downloadIcs(config)}
                  className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-full border border-paper/30 px-3 text-sm font-semibold hover:bg-paper/10"
                >
                  <CalendarPlus className="size-4" aria-hidden="true" />
                  Apple
                </button>
              </div>
            )}
            {mode === 'open' && (
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="mt-4 inline-flex min-h-11 items-center px-2 text-sm underline decoration-foil decoration-2 underline-offset-[6px]"
              >
                change my reply
              </button>
            )}
          </div>
        )}

        {mode !== 'closed' && !showDone && (
          <form onSubmit={submit} noValidate className="flex flex-col gap-5">
            {mode === 'preview' && (
              <p className="rounded-2xl bg-kraft px-4 py-3 text-center text-sm">{sample ? 'This is a sample. On yours, guests reply here and you see it in your guest list.' : 'This is a preview. RSVP turns on once the order is confirmed.'}</p>
            )}

            {/* 1 · who's replying */}
            <fieldset disabled={disabled} className="rounded-[1.25rem] bg-card p-4 ring-1 ring-ink/10">
              <legend className="sr-only">Your name</legend>
              <label htmlFor={`${id}-name`} className="text-[0.8125rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                first, who’s replying?
              </label>
              <input
                id={`${id}-name`}
                value={name}
                onChange={(e) => {
                  setName(e.target.value)
                  if (errors.includes('name')) setErrors((x) => x.filter((k) => k !== 'name'))
                }}
                autoComplete="name"
                maxLength={60}
                aria-invalid={errors.includes('name')}
                placeholder="your full name"
                className={cn(
                  'mt-2 min-h-13 w-full rounded-xl border-2 bg-paper px-4 font-serif text-xl outline-none transition-colors placeholder:font-sans placeholder:text-base focus:border-ink',
                  errors.includes('name') ? 'border-primary' : 'border-ink/15',
                )}
              />
              <p className={cn('mt-2 min-h-5 text-sm', errors.includes('name') ? 'text-primary' : 'text-muted-foreground')} aria-live="polite">
                {errors.includes('name') ? (
                  'Type your name first, so we know who replied.'
                ) : nameReady ? (
                  <span className="animate-rise inline-block">
                    hi, <span className="font-semibold text-ink">{first}</span> ✦ will you join us?
                  </span>
                ) : (
                  'e.g. Tita Cora & Tito Ben'
                )}
              </p>
            </fieldset>

            {/* 2 · the reply */}
            <fieldset disabled={disabled} className="flex flex-col gap-2.5">
              <legend className="sr-only">Your reply</legend>
              {replies.map((r) => {
                const selected = reply === r.value
                return (
                  <label
                    key={r.value}
                    className={cn(
                      'relative flex min-h-[4.5rem] cursor-pointer items-center gap-4 rounded-[1.25rem] border-2 bg-card px-4 py-3 transition-[transform,border-color,background-color] duration-200 active:scale-[0.98] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring motion-reduce:transition-none',
                      selected ? 'scale-[1.02] border-primary bg-primary/[0.06] shadow-[0_10px_24px_-14px_oklch(0.23_0.028_20/0.5)]' : 'border-ink/10 hover:border-ink/35',
                      !nameReady && 'opacity-60',
                      disabled && 'cursor-not-allowed',
                    )}
                  >
                    <input type="radio" name={`${id}-reply`} value={r.value} checked={selected} onChange={() => choose(r.value)} className="sr-only" />
                    <span
                      className={cn(
                        'relative flex size-12 shrink-0 items-center justify-center rounded-full transition-colors',
                        selected ? 'bg-primary text-primary-foreground' : 'bg-kraft text-ink',
                      )}
                    >
                      <r.icon className={cn('size-5', selected && 'animate-pop')} aria-hidden="true" />
                      {selected && <Floaters kind={r.value} run={cardBurst} />}
                      {selected && r.value === 'yes' && <ConfettiBurst burst={cardBurst} className="scale-50" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-serif text-xl leading-tight">{r.label}</span>
                      <span className="block text-sm text-muted-foreground">{r.sub}</span>
                    </span>
                    {selected && (
                      <span className="animate-pop flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                        <Check className="size-3.5" aria-hidden="true" />
                      </span>
                    )}
                  </label>
                )
              })}
              {errors.includes('reply') && !reply && <p className="text-center text-sm text-primary">Pick a reply.</p>}
            </fieldset>

            {/* 3 · the details */}
            {reply && (
              <fieldset disabled={disabled} className="animate-rise flex flex-col gap-4">
                <legend className="sr-only">Your details</legend>
                {reply !== 'no' && (
                  <div className="flex flex-col gap-3" role="group" aria-labelledby={`${id}-party`}>
                    <p className="text-sm font-semibold" id={`${id}-party`}>
                      how many in your party?
                      <span className="block text-[0.8125rem] font-normal text-muted-foreground">
                        including you, up to {max}
                        {askKids && ' in all'}
                      </span>
                    </p>
                    <Stepper label={askKids ? 'grown-ups' : 'guests'} one={askKids ? 'grown-up' : 'guest'} value={adults} set={setAdults} min={kids > 0 ? 0 : 1} max={max - kids} />
                    {askKids && <Stepper label="kids" one="kid" value={kids} set={setKids} min={adults > 0 ? 0 : 1} max={max - adults} />}
                  </div>
                )}

                <div className="flex flex-col gap-1.5">
                  <label htmlFor={`${id}-msg`} className="text-sm font-semibold">
                    a note for {config.celebrant.firstName} <span className="font-normal text-muted-foreground">(optional)</span>
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {(reply === 'no' ? loveNotes[config.occasion] : suggestions[config.occasion]).map((sg) => (
                      <button
                        key={sg}
                        type="button"
                        onClick={() => setMessage((m) => (m ? `${m} ${sg}` : sg))}
                        className="inline-flex min-h-11 items-center rounded-full border border-ink/15 bg-card px-3.5 text-sm font-semibold transition-transform hover:border-ink/40 active:scale-95"
                      >
                        + {sg}
                      </button>
                    ))}
                  </div>
                  <textarea
                    id={`${id}-msg`}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    rows={3}
                    maxLength={280}
                    className="rounded-xl border border-ink/20 bg-card px-4 py-3 text-base outline-none focus:border-ink"
                  />
                </div>

                {/* honeypot (FR-54): hidden from people, bots fill it in */}
                <input
                  type="text"
                  name="company"
                  tabIndex={-1}
                  autoComplete="off"
                  value={trap}
                  onChange={(e) => setTrap(e.target.value)}
                  aria-hidden="true"
                  className="absolute -left-[9999px] size-px opacity-0"
                />

                <label className="flex items-start gap-3 text-sm leading-relaxed">
                  <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[var(--primary)]" />
                  <span className={cn(errors.includes('consent') && !consent && 'text-primary')}>
                    I’m OK with {hosts} seeing my reply and note. They’re only used for this event.
                  </span>
                </label>
              </fieldset>
            )}

            <button
              type="submit"
              disabled={disabled}
              className="group inline-flex min-h-13 items-center justify-center gap-2 rounded-full bg-primary px-6 font-semibold text-primary-foreground shadow-[0_3px_0_0_var(--ink)] transition-transform hover:-translate-y-0.5 active:scale-[0.98] disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50"
            >
              send my reply
              <ArrowRight className="size-5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </button>
          </form>
        )}
      </div>
    </section>
  )
}
