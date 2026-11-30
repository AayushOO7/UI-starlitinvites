'use client'

import { useEffect, useId, useState } from 'react'
import { ArrowRight, CalendarPlus, Lock, Minus, Plus } from 'lucide-react'
import type { InvitationConfig } from '@/lib/invitations'
import { googleCalendarUrl, icsFile } from '@/lib/invitations'
import { cn } from '@/lib/utils'
import { ConfettiBurst, Eyebrow, Rise, serifDisplay } from './motion'

// RSVP (B2 §12, FR-54–56). One-tap reply pills, then name, party size, message and consent.
// The reply is kept on this device so the guest can change it later (FR-55). Mock only: nothing
// is sent anywhere yet. `mode` covers RSVP closed (FR-56) and the preview (RSVP disabled).

type Reply = 'yes' | 'maybe' | 'no'
type Saved = { reply: Reply; name: string; party: number; message: string }

const replies: { value: Reply; label: string }[] = [
  { value: 'yes', label: 'yes, I’ll be there' },
  { value: 'maybe', label: 'maybe' },
  { value: 'no', label: 'can’t make it' },
]

const thanks: Record<Reply, { title: React.ReactNode; body: string }> = {
  yes: { title: <>salamat! <em className="text-foil">see you there.</em></>, body: 'Your seat is saved. Save the date so you don’t miss the grand entrance.' },
  maybe: { title: <>salamat! <em className="text-foil">hope you can come.</em></>, body: 'We’ve noted you as a maybe. You can change your reply anytime before the deadline.' },
  no: { title: <>salamat for <em className="text-foil">telling us.</em></>, body: 'We’ll miss you on the dance floor. Thank you for letting the family know.' },
}

const storageKey = (slug: string) => `starlit:rsvp:${slug}`

export function Rsvp({ config, mode }: { config: InvitationConfig; mode: 'open' | 'closed' | 'preview' }) {
  const id = useId()
  const [saved, setSaved] = useState<Saved | null>(null)
  const [editing, setEditing] = useState(true)
  const [reply, setReply] = useState<Reply | null>(null)
  const [name, setName] = useState('')
  const [party, setParty] = useState(1)
  const [message, setMessage] = useState('')
  const [consent, setConsent] = useState(false)
  const [trap, setTrap] = useState('')
  const [errors, setErrors] = useState<string[]>([])
  const [burst, setBurst] = useState(0)
  const max = config.rsvp.maxPartySize
  const disabled = mode !== 'open'

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey(config.slug))
      if (raw) {
        const s = JSON.parse(raw) as Saved
        setSaved(s)
        setEditing(false)
        setReply(s.reply)
        setName(s.name)
        setParty(s.party)
        setMessage(s.message)
      }
    } catch {
      // private mode or blocked storage: the form still works, it just isn't remembered
    }
  }, [config.slug])

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (disabled) return
    if (trap) return // honeypot: bots fill every field
    const problems: string[] = []
    if (!reply) problems.push('reply')
    if (!name.trim()) problems.push('name')
    if (!consent) problems.push('consent')
    setErrors(problems)
    if (problems.length) return
    const s: Saved = { reply: reply!, name: name.trim(), party: reply === 'no' ? 0 : party, message: message.trim() }
    try {
      localStorage.setItem(storageKey(config.slug), JSON.stringify(s))
    } catch {}
    setSaved(s)
    setEditing(false)
    setBurst((b) => b + 1)
    navigator.vibrate?.(15)
  }

  const downloadIcs = () => {
    const url = URL.createObjectURL(new Blob([icsFile(config)], { type: 'text/calendar' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `${config.slug}.ics`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  // The preview never shows a saved reply: its RSVP is always the switched-off form.
  const showDone = saved && !editing && mode !== 'preview'

  return (
    <section id="rsvp" aria-labelledby={`${id}-title`} className="relative scroll-mt-4 px-6 py-12">
      <Rise className="text-center">
        <Eyebrow className="justify-center">RSVP</Eyebrow>
        <h2 id={`${id}-title`} className="mt-3 font-serif text-4xl leading-[1.02] tracking-tight" style={serifDisplay}>
          will you <em className="text-primary">be there?</em>
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {mode === 'closed' ? `RSVP closed on ${config.rsvp.deadlineLabel}` : `please reply by ${config.rsvp.deadlineLabel}`}
        </p>
      </Rise>

      <div className="relative mt-7">
        <ConfettiBurst burst={burst} className="top-10" />

        {mode === 'closed' && !showDone && (
          <div className="rounded-[1.25rem] border border-ink/15 bg-card p-6 text-center">
            <Lock className="mx-auto size-6 text-primary" aria-hidden="true" />
            <p className="mt-3 font-serif text-2xl leading-tight">RSVP is closed.</p>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              The guest list is final. If you still need to reach the family, please contact {config.rsvp.hostContact}{' '}
              directly.
            </p>
          </div>
        )}

        {showDone && saved && (
          <div className="animate-rise rounded-[1.25rem] bg-ink p-6 text-center text-paper" aria-live="polite">
            <p className="font-serif text-3xl leading-tight" style={serifDisplay}>
              {thanks[saved.reply].title}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-paper/75">{thanks[saved.reply].body}</p>
            <p className="mt-3 text-sm text-paper/60">
              {saved.name}
              {saved.reply !== 'no' && ` · party of ${saved.party}`}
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
                  onClick={downloadIcs}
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
              <p className="rounded-2xl bg-kraft px-4 py-3 text-center text-sm">
                This is a preview. RSVP turns on once the order is confirmed.
              </p>
            )}

            <fieldset disabled={disabled} className="flex flex-col gap-2">
              <legend className="sr-only">Your reply</legend>
              {replies.map((r) => (
                <label
                  key={r.value}
                  className={cn(
                    'flex min-h-13 cursor-pointer items-center justify-center rounded-full border-2 px-4 font-semibold transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring',
                    reply === r.value
                      ? 'border-primary bg-primary text-primary-foreground shadow-[0_3px_0_0_var(--ink)]'
                      : 'border-ink/20 bg-card hover:border-ink/50',
                    errors.includes('reply') && !reply && 'border-primary/60',
                    disabled && 'cursor-not-allowed opacity-60',
                  )}
                >
                  <input
                    type="radio"
                    name="reply"
                    value={r.value}
                    checked={reply === r.value}
                    onChange={() => setReply(r.value)}
                    className="sr-only"
                  />
                  {r.label}
                </label>
              ))}
              {errors.includes('reply') && !reply && <p className="text-center text-sm text-primary">Pick a reply first.</p>}
            </fieldset>

            {reply && (
              <fieldset disabled={disabled} className="animate-rise flex flex-col gap-4">
                <legend className="sr-only">Your details</legend>
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold">your name</span>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    autoComplete="name"
                    maxLength={60}
                    aria-invalid={errors.includes('name') && !name.trim()}
                    placeholder="e.g. Tita Cora Reyes"
                    className={cn(
                      'min-h-12 rounded-xl border bg-card px-4 text-base outline-none focus:border-ink',
                      errors.includes('name') && !name.trim() ? 'border-primary' : 'border-ink/20',
                    )}
                  />
                  {errors.includes('name') && !name.trim() && <span className="text-sm text-primary">We need a name for the guest list.</span>}
                </label>

                {reply !== 'no' && (
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-sm font-semibold" id={`${id}-party`}>
                      how many are coming?
                      <span className="block text-xs font-normal text-muted-foreground">including you, up to {max}</span>
                    </span>
                    <div className="flex items-center gap-1 rounded-full border border-ink/20 bg-card p-1" role="group" aria-labelledby={`${id}-party`}>
                      <button
                        type="button"
                        onClick={() => setParty((p) => Math.max(1, p - 1))}
                        disabled={party <= 1}
                        className="inline-flex size-11 items-center justify-center rounded-full hover:bg-muted disabled:opacity-30"
                      >
                        <Minus className="size-4" aria-hidden="true" />
                        <span className="sr-only">One fewer</span>
                      </button>
                      <output aria-live="polite" className="w-8 text-center font-serif text-2xl tabular-nums">
                        {party}
                      </output>
                      <button
                        type="button"
                        onClick={() => setParty((p) => Math.min(max, p + 1))}
                        disabled={party >= max}
                        className="inline-flex size-11 items-center justify-center rounded-full hover:bg-muted disabled:opacity-30"
                      >
                        <Plus className="size-4" aria-hidden="true" />
                        <span className="sr-only">One more</span>
                      </button>
                    </div>
                  </div>
                )}

                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold">
                    a message for {config.celebrant.firstName} <span className="font-normal text-muted-foreground">(optional)</span>
                  </span>
                  <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    rows={3}
                    maxLength={280}
                    className="rounded-xl border border-ink/20 bg-card px-4 py-3 text-base outline-none focus:border-ink"
                  />
                </label>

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
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="mt-0.5 size-5 shrink-0 accent-[var(--primary)]"
                  />
                  <span className={cn(errors.includes('consent') && !consent && 'text-primary')}>
                    I’m OK with the family seeing my reply and message. They’re only used for this event.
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
